#!/usr/bin/env python3
# Copyright (c) 2026 Sharkgrid. All rights reserved.
"""
Testify OS root-only Station Attestation & Ed25519 Signing Agent.
Runs as root on 127.0.0.1:47821 so the unprivileged Chromium kiosk user
cannot read the Ed25519 private key in /run/testify/station.key.
"""

import glob
import hashlib
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

KEY_PATH = "/etc/testify/station.key" if os.path.exists("/etc/testify/station.key") else "/run/testify/station.key"
PORT = 47821


def load_or_create_key() -> Ed25519PrivateKey:
    os.makedirs(os.path.dirname(KEY_PATH), mode=0o700, exist_ok=True)
    if os.path.exists(KEY_PATH):
        with open(KEY_PATH, "rb") as f:
            return Ed25519PrivateKey.from_private_bytes(f.read())
    priv = Ed25519PrivateKey.generate()
    raw = priv.private_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PrivateFormat.Raw,
        encryption_algorithm=serialization.NoEncryption(),
    )
    fd = os.open(KEY_PATH, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        os.write(fd, raw)
    finally:
        os.close(fd)
    return priv


def measure_os_attestation() -> tuple[str, dict]:
    squashfs_ro = False
    try:
        with open("/proc/mounts", "r", encoding="utf-8") as f:
            for line in f:
                if "squashfs" in line and " ro" in line:
                    squashfs_ro = True
                    break
    except Exception:
        pass

    secure_boot = False
    for sb_path in glob.glob("/sys/firmware/efi/efivars/SecureBoot-*"):
        try:
            with open(sb_path, "rb") as f:
                data = f.read()
                if len(data) >= 5 and data[-1] == 1:
                    secure_boot = True
        except Exception:
            pass

    tpm_present = os.path.exists("/sys/class/tpm/tpm0")

    lockdown = ""
    try:
        with open("/sys/kernel/security/lockdown", "r", encoding="utf-8") as f:
            content = f.read().strip()
            if "[" in content and "]" in content:
                lockdown = content.split("[", 1)[1].split("]", 1)[0]
    except Exception:
        pass

    cmdline = ""
    try:
        with open("/proc/cmdline", "r", encoding="utf-8") as f:
            cmdline = f.read().strip()
    except Exception:
        pass

    modloop_verify = "modloop_verify=no" not in cmdline

    hasher = hashlib.sha256()
    for target in (
        "/etc/os-release",
        "/usr/local/bin/testify-station-agent",
        "/home/student/launcher.sh",
    ):
        if os.path.isfile(target):
            try:
                with open(target, "rb") as f:
                    hasher.update(f.read())
            except Exception:
                pass

    for modloop in sorted(glob.glob("/media/*/boot/modloop*")):
        if os.path.isfile(modloop):
            try:
                with open(modloop, "rb") as f:
                    while chunk := f.read(1024 * 1024):
                        hasher.update(chunk)
            except Exception:
                pass

    os_digest = hasher.hexdigest()
    attestation = {
        "tpm_present": tpm_present,
        "secure_boot": secure_boot,
        "squashfs_ro": squashfs_ro,
        "lockdown": lockdown,
        "modloop_verify": modloop_verify,
    }
    return os_digest, attestation


PRIVATE_KEY = load_or_create_key()
PUBLIC_KEY_HEX = PRIVATE_KEY.public_key().public_bytes(
    encoding=serialization.Encoding.Raw,
    format=serialization.PublicFormat.Raw,
).hex()


class AgentHandler(BaseHTTPRequestHandler):
    def _cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors_headers()
        self.end_headers()

    def do_GET(self):
        if self.path != "/attest":
            self.send_response(404)
            self.end_headers()
            return
        os_digest, attestation = measure_os_attestation()
        payload = json.dumps({
            "public_key": PUBLIC_KEY_HEX,
            "os_digest": os_digest,
            "hardware_attestation": attestation,
        }).encode("utf-8")
        self.send_response(200)
        self._cors_headers()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        if self.path != "/sign":
            self.send_response(404)
            self.end_headers()
            return
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(min(length, 4096))
        try:
            body = json.loads(raw.decode("utf-8"))
        except Exception:
            self.send_response(400)
            self.end_headers()
            return

        station_id = str(body.get("station_id", "")).strip()
        ts = int(body.get("timestamp", 0))
        if not station_id or not ts:
            self.send_response(400)
            self.end_headers()
            return

        os_digest, _ = measure_os_attestation()
        msg = f"{station_id}:{ts}:{os_digest}".encode("utf-8")
        sig_hex = PRIVATE_KEY.sign(msg).hex()
        payload = json.dumps({
            "signature": sig_hex,
            "os_digest": os_digest,
        }).encode("utf-8")
        self.send_response(200)
        self._cors_headers()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", PORT), AgentHandler)
    server.serve_forever()
