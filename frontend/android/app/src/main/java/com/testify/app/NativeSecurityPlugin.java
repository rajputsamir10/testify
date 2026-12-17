package com.testify.app;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "NativeSecurity")
public class NativeSecurityPlugin extends Plugin {

    private static NativeSecurityPlugin instance;
    private static volatile boolean isKioskActive = false;
    private final Handler watchdogHandler = new Handler(Looper.getMainLooper());
    private Runnable watchdogRunnable;

    @Override
    public void load() {
        super.load();
        instance = this;
    }

    public static boolean isKioskActive() {
        return isKioskActive;
    }

    public static void notifyMultiWindowViolation() {
        if (instance != null) {
            JSObject data = new JSObject();
            data.put("reason", "multi_window_split_screen");
            instance.notifyListeners("multiWindowDetected", data);
        }
    }

    @PluginMethod
    public void setScreenSecure(PluginCall call) {
        boolean enable = call.getBoolean("enable", true);
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is null");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                if (enable) {
                    activity.getWindow().addFlags(
                        WindowManager.LayoutParams.FLAG_SECURE |
                        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                    );
                } else {
                    activity.getWindow().clearFlags(
                        WindowManager.LayoutParams.FLAG_SECURE |
                        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                    );
                }
                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("secure", enable);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Failed to set screen security: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void startKiosk(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is null");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                // 1. Enable Hardware Screen Protection (Blocks screenshots, recording, casting, and keeps screen on)
                activity.getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SECURE |
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                );

                // 2. Initiate LockTask mode
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    activity.startLockTask();
                    isKioskActive = true;
                    startWatchdog();
                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    call.resolve(ret);
                } else {
                    call.reject("LockTask not supported on this Android version");
                }
            } catch (Exception e) {
                call.reject("Failed to start LockTask mode: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void stopKiosk(PluginCall call) {
        isKioskActive = false;
        stopWatchdog();
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is null");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                // Remove Screen Protection flags upon exam completion
                activity.getWindow().clearFlags(
                    WindowManager.LayoutParams.FLAG_SECURE |
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                );

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    ActivityManager am = (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        if (am != null && am.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE) {
                            activity.stopLockTask();
                        }
                    } else {
                        activity.stopLockTask();
                    }
                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    call.resolve(ret);
                } else {
                    JSObject ret = new JSObject();
                    ret.put("success", false);
                    call.resolve(ret);
                }
            } catch (Exception e) {
                call.reject("Failed to stop LockTask mode: " + e.getMessage());
            }
        });
    }

    private void startWatchdog() {
        stopWatchdog();
        watchdogRunnable = new Runnable() {
            @Override
            public void run() {
                if (!isKioskActive) return;
                Activity activity = getActivity();
                if (activity != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    ActivityManager am = (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
                    if (am != null && am.getLockTaskModeState() == ActivityManager.LOCK_TASK_MODE_NONE) {
                        isKioskActive = false;
                        JSObject data = new JSObject();
                        data.put("unpinned", true);
                        notifyListeners("kioskUnpinned", data);
                        return;
                    }
                }
                watchdogHandler.postDelayed(this, 800);
            }
        };
        watchdogHandler.postDelayed(watchdogRunnable, 1000);
    }

    private void stopWatchdog() {
        if (watchdogRunnable != null) {
            watchdogHandler.removeCallbacks(watchdogRunnable);
            watchdogRunnable = null;
        }
    }

    @PluginMethod
    public void checkIntegrity(PluginCall call) {
        boolean isEmulator = checkIsEmulator();
        boolean isRooted = checkIsRooted();
        boolean isAdbEnabled = checkIsAdbEnabled();
        boolean isVpnActive = checkIsVpnActive();
        boolean isProxyActive = checkIsProxyActive();
        boolean isVirtualSpace = checkIsDualAppOrVirtualSpace();

        boolean isSecure = !isEmulator && !isRooted && !isAdbEnabled && !isVpnActive && !isProxyActive && !isVirtualSpace;

        String reason = "";
        if (isEmulator) {
            reason = "Running inside an Android Emulator or PC VM is strictly prohibited.";
        } else if (isRooted) {
            reason = "Running on a Rooted Android device is strictly prohibited.";
        } else if (isAdbEnabled) {
            reason = "USB Debugging is enabled. Please disable USB Debugging in phone Settings before taking the exam.";
        } else if (isVpnActive) {
            reason = "Active VPN detected. Please disconnect your VPN before taking the exam.";
        } else if (isProxyActive) {
            reason = "Active network proxy detected. Please disable manual proxies in Wi-Fi settings.";
        } else if (isVirtualSpace) {
            reason = "Running inside a cloned app or dual-space container is strictly prohibited.";
        }

        JSObject ret = new JSObject();
        ret.put("isSecure", isSecure);
        ret.put("isEmulator", isEmulator);
        ret.put("isRooted", isRooted);
        ret.put("isAdbEnabled", isAdbEnabled);
        ret.put("isVpnActive", isVpnActive);
        ret.put("isProxyActive", isProxyActive);
        ret.put("isVirtualSpace", isVirtualSpace);
        ret.put("reason", reason);
        call.resolve(ret);
    }

    private boolean checkIsVpnActive() {
        try {
            Context context = getContext();
            if (context == null) return false;
            ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network activeNetwork = cm.getActiveNetwork();
                if (activeNetwork != null) {
                    NetworkCapabilities caps = cm.getNetworkCapabilities(activeNetwork);
                    if (caps != null) {
                        return caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN);
                    }
                }
            } else {
                NetworkInfo activeNetworkInfo = cm.getActiveNetworkInfo();
                if (activeNetworkInfo != null && activeNetworkInfo.getType() == ConnectivityManager.TYPE_VPN) {
                    return true;
                }
            }
            return false;
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean checkIsProxyActive() {
        try {
            String proxyHost = System.getProperty("http.proxyHost");
            String proxyPort = System.getProperty("http.proxyPort");
            return (proxyHost != null && !proxyHost.trim().isEmpty()) ||
                   (proxyPort != null && !proxyPort.trim().isEmpty());
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean checkIsDualAppOrVirtualSpace() {
        try {
            Context context = getContext();
            if (context == null) return false;
            String path = context.getFilesDir().getAbsolutePath();
            if (path.contains("/999/") || path.contains("parallel") || path.contains("virtual") || path.contains("dual")) {
                return true;
            }
        } catch (Exception ignored) {}
        return false;
    }

    private boolean checkIsAdbEnabled() {
        try {
            Context context = getContext();
            if (context == null) return false;
            return Settings.Global.getInt(context.getContentResolver(), Settings.Global.ADB_ENABLED, 0) == 1;
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean checkIsEmulator() {
        return (Build.BRAND.startsWith("generic") && Build.DEVICE.startsWith("generic"))
                || Build.FINGERPRINT.startsWith("generic")
                || Build.FINGERPRINT.startsWith("unknown")
                || Build.HARDWARE.contains("goldfish")
                || Build.HARDWARE.contains("ranchu")
                || Build.HARDWARE.contains("nox")
                || Build.HARDWARE.contains("vbox86p")
                || Build.MODEL.contains("google_sdk")
                || Build.MODEL.contains("Emulator")
                || Build.MODEL.contains("Android SDK built for x86")
                || Build.MANUFACTURER.contains("Genymotion")
                || Build.PRODUCT.contains("sdk_google")
                || Build.PRODUCT.contains("google_sdk")
                || Build.PRODUCT.contains("sdk")
                || Build.PRODUCT.contains("sdk_x86")
                || Build.PRODUCT.contains("sdk_gphone64_arm64")
                || Build.PRODUCT.contains("vbox86p")
                || Build.PRODUCT.contains("emulator")
                || Build.PRODUCT.contains("simulator")
                || Build.BOARD.toLowerCase().contains("nox")
                || Build.BOOTLOADER.toLowerCase().contains("nox");
    }

    private boolean checkIsRooted() {
        // 1. Check test-keys
        String buildTags = Build.TAGS;
        if (buildTags != null && buildTags.contains("test-keys")) {
            return true;
        }

        // 2. Check common root and su binary locations
        String[] paths = {
            "/system/app/Superuser.apk",
            "/sbin/su",
            "/system/bin/su",
            "/system/xbin/su",
            "/data/local/xbin/su",
            "/data/local/bin/su",
            "/system/sd/xbin/su",
            "/system/bin/failsafe/su",
            "/data/local/su",
            "/su/bin/su"
        };
        for (String path : paths) {
            try {
                if (new File(path).exists()) {
                    return true;
                }
            } catch (Exception ignored) {}
        }

        return false;
    }
}
