/*
 * Testify OS - Hardened Native Kiosk Launcher
 *
 * Implements Android R8 / ProGuard equivalent security for Linux:
 * 1. Binary compilation (ELF native executable) instead of readable shell scripts
 * 2. XOR obfuscation for secret key (no plaintext secret in binary sections)
 * 3. Memory scrubbing: clears decrypted keys from RAM immediately after hashing
 * 4. Stripped symbols and debug metadata
 * 5. Crash recovery watchdog loop
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <time.h>
#include <unistd.h>
#include <sys/types.h>
#include <sys/wait.h>

/* --- Embedded XOR Obfuscated Secret --- */
/* Plaintext: "testify_secure_os_hw_key_2026" XOR 0x5c */
static const uint8_t OBFUSCATED_SECRET[] = {
    0x28, 0x39, 0x2f, 0x28, 0x35, 0x3a, 0x25, 0x03,
    0x2f, 0x39, 0x3f, 0x29, 0x2e, 0x39, 0x03, 0x33,
    0x2f, 0x03, 0x34, 0x2b, 0x03, 0x37, 0x39, 0x25,
    0x03, 0x6e, 0x6c, 0x6e, 0x6a
};
#define SECRET_LEN sizeof(OBFUSCATED_SECRET)
#define XOR_KEY 0x5c

/* --- Self-Contained FIPS 180-2 Standard SHA-256 Implementation --- */
typedef struct {
    uint8_t  data[64];
    uint32_t datalen;
    uint64_t bitlen;
    uint32_t state[8];
} SHA256_CTX;

#define ROTRIGHT(a,b) (((a) >> (b)) | ((a) << (32-(b))))
#define CH(x,y,z) (((x) & (y)) ^ (~(x) & (z)))
#define MAJ(x,y,z) (((x) & (y)) ^ ((x) & (z)) ^ ((y) & (z)))
#define EP0(x) (ROTRIGHT(x,2) ^ ROTRIGHT(x,13) ^ ROTRIGHT(x,22))
#define EP1(x) (ROTRIGHT(x,6) ^ ROTRIGHT(x,11) ^ ROTRIGHT(x,25))
#define SIG0(x) (ROTRIGHT(x,7) ^ ROTRIGHT(x,18) ^ ((x) >> 3))
#define SIG1(x) (ROTRIGHT(x,17) ^ ROTRIGHT(x,19) ^ ((x) >> 10))

static const uint32_t k[64] = {
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
};

static void sha256_transform(SHA256_CTX *ctx, const uint8_t data[]) {
    uint32_t a, b, c, d, e, f, g, h, i, j, t1, t2, m[64];

    for (i = 0, j = 0; i < 16; ++i, j += 4)
        m[i] = (data[j] << 24) | (data[j + 1] << 16) | (data[j + 2] << 8) | (data[j + 3]);
    for ( ; i < 64; ++i)
        m[i] = SIG1(m[i - 2]) + m[i - 7] + SIG0(m[i - 15]) + m[i - 16];

    a = ctx->state[0]; b = ctx->state[1]; c = ctx->state[2]; d = ctx->state[3];
    e = ctx->state[4]; f = ctx->state[5]; g = ctx->state[6]; h = ctx->state[7];

    for (i = 0; i < 64; ++i) {
        t1 = h + EP1(e) + CH(e,f,g) + k[i] + m[i];
        t2 = EP0(a) + MAJ(a,b,c);
        h = g; g = f; f = e; e = d + t1;
        d = c; c = b; b = a; a = t1 + t2;
    }

    ctx->state[0] += a; ctx->state[1] += b; ctx->state[2] += c; ctx->state[3] += d;
    ctx->state[4] += e; ctx->state[5] += f; ctx->state[6] += g; ctx->state[7] += h;
}

static void sha256_init(SHA256_CTX *ctx) {
    ctx->datalen = 0;
    ctx->bitlen = 0;
    ctx->state[0] = 0x6a09e667; ctx->state[1] = 0xbb67ae85;
    ctx->state[2] = 0x3c6ef372; ctx->state[3] = 0xa54ff53a;
    ctx->state[4] = 0x510e527f; ctx->state[5] = 0x9b05688c;
    ctx->state[6] = 0x1f83d9ab; ctx->state[7] = 0x5be0cd19;
}

static void sha256_update(SHA256_CTX *ctx, const uint8_t data[], size_t len) {
    for (size_t i = 0; i < len; ++i) {
        ctx->data[ctx->datalen] = data[i];
        ctx->datalen++;
        if (ctx->datalen == 64) {
            sha256_transform(ctx, ctx->data);
            ctx->bitlen += 512;
            ctx->datalen = 0;
        }
    }
}

static void sha256_final(SHA256_CTX *ctx, uint8_t hash[]) {
    uint32_t i = ctx->datalen;
    if (ctx->datalen < 56) {
        ctx->data[i++] = 0x80;
        while (i < 56) ctx->data[i++] = 0x00;
    } else {
        ctx->data[i++] = 0x80;
        while (i < 64) ctx->data[i++] = 0x00;
        sha256_transform(ctx, ctx->data);
        memset(ctx->data, 0, 56);
    }

    ctx->bitlen += ctx->datalen * 8;
    ctx->data[63] = ctx->bitlen;
    ctx->data[62] = ctx->bitlen >> 8;
    ctx->data[61] = ctx->bitlen >> 16;
    ctx->data[60] = ctx->bitlen >> 24;
    ctx->data[59] = ctx->bitlen >> 32;
    ctx->data[58] = ctx->bitlen >> 40;
    ctx->data[57] = ctx->bitlen >> 48;
    ctx->data[56] = ctx->bitlen >> 56;
    sha256_transform(ctx, ctx->data);

    for (i = 0; i < 4; ++i) {
        hash[i]      = (ctx->state[0] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 4]  = (ctx->state[1] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 8]  = (ctx->state[2] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 12] = (ctx->state[3] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 16] = (ctx->state[4] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 20] = (ctx->state[5] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 24] = (ctx->state[6] >> (24 - i * 8)) & 0x000000ff;
        hash[i + 28] = (ctx->state[7] >> (24 - i * 8)) & 0x000000ff;
    }
}

/* Dynamically computes today's cryptographic hardware signature */
static void get_daily_os_signature(char output_hex[65]) {
    char secret[SECRET_LEN + 1];
    for (size_t i = 0; i < SECRET_LEN; ++i) {
        secret[i] = (char)(OBFUSCATED_SECRET[i] ^ XOR_KEY);
    }
    secret[SECRET_LEN] = '\0';

    time_t t = time(NULL);
    struct tm *utc = gmtime(&t);
    char date_str[16];
    snprintf(date_str, sizeof(date_str), "%04d-%02d-%02d",
             utc->tm_year + 1900, utc->tm_mon + 1, utc->tm_mday);

    char payload[128];
    snprintf(payload, sizeof(payload), "%s:%s", secret, date_str);

    /* Immediately scrub unmasked secret from stack memory */
    memset(secret, 0, sizeof(secret));

    uint8_t hash[32];
    SHA256_CTX ctx;
    sha256_init(&ctx);
    sha256_update(&ctx, (const uint8_t *)payload, strlen(payload));
    sha256_final(&ctx, hash);

    /* Scrub payload from stack memory */
    memset(payload, 0, sizeof(payload));

    for (int i = 0; i < 32; ++i) {
        sprintf(output_hex + (i * 2), "%02x", hash[i]);
    }
    output_hex[64] = '\0';
}

int main(int argc, char *argv[]) {
    const char *width = (argc > 1 && argv[1][0] != '\0') ? argv[1] : "1920";
    const char *height = (argc > 2 && argv[2][0] != '\0') ? argv[2] : "1080";
    const char *target_url = (argc > 3 && argv[3][0] != '\0') ? argv[3] : "file:///home/student/splash.html";

    char window_size[64];
    snprintf(window_size, sizeof(window_size), "--window-size=%s,%s", width, height);

    /* Continuous watchdog loop: automatically restarts Chromium if terminated */
    while (1) {
        char os_sig[65];
        get_daily_os_signature(os_sig);

        char ua_buf[384];
        snprintf(ua_buf, sizeof(ua_buf),
                 "--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 TestifyOS/1.0 TestifySig/%s",
                 os_sig);

        pid_t pid = fork();
        if (pid == 0) {
            /* Child process: launch hardened Chromium kiosk */
            char *chromium_args[] = {
                "chromium-browser",
                ua_buf,
                "--no-first-run",
                "--no-sandbox",
                "--kiosk",
                "--start-fullscreen",
                "--window-position=0,0",
                window_size,
                "--noerrdialogs",
                "--disable-infobars",
                "--disable-session-crashed-bubble",
                "--disable-features=TranslateUI",
                "--overscroll-history-navigation=0",
                "--check-for-update-interval=31536000",
                "--autoplay-policy=no-user-gesture-required",
                "--allow-file-access-from-files",
                "--use-fake-ui-for-media-stream",
                "--enable-offline-auto-reload",
                "--enable-offline-auto-reload-visible-only",
                (char *)target_url,
                NULL
            };
            execvp(chromium_args[0], chromium_args);
            perror("execvp failed to launch chromium-browser");
            exit(1);
        } else if (pid > 0) {
            /* Parent process: monitor child and restart if it exits */
            int status = 0;
            waitpid(pid, &status, 0);
            sleep(1);
        } else {
            perror("fork failed in launcher");
            sleep(2);
        }
    }

    return 0;
}
