package com.testify.app;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Enforce light theme on native container so splash screen remains permanently white regardless of system night mode
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
        SplashScreen.installSplashScreen(this);
        registerPlugin(NativeSecurityPlugin.class);
        super.onCreate(savedInstanceState);

        // Auto-grant Camera & Microphone permission requests from the WebView for proctoring
        if (this.getBridge() != null && this.getBridge().getWebView() != null) {
            WebView webView = this.getBridge().getWebView();
            // Discard touch events if screen is covered by an unauthorized floating overlay window (anti-tapjacking)
            webView.setFilterTouchesWhenObscured(true);

            webView.setWebChromeClient(new WebChromeClient() {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> {
                        request.grant(request.getResources());
                    });
                }
            });
        }
    }

    @Override
    public void onMultiWindowModeChanged(boolean isInMultiWindowMode, Configuration newConfig) {
        super.onMultiWindowModeChanged(isInMultiWindowMode, newConfig);
        if (isInMultiWindowMode) {
            NativeSecurityPlugin.notifyMultiWindowViolation();
        }
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        if (isInPictureInPictureMode) {
            NativeSecurityPlugin.notifyMultiWindowViolation();
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (NativeSecurityPlugin.isKioskActive()) {
            int keyCode = event.getKeyCode();
            if (keyCode == KeyEvent.KEYCODE_VOLUME_UP ||
                keyCode == KeyEvent.KEYCODE_VOLUME_DOWN ||
                keyCode == KeyEvent.KEYCODE_VOLUME_MUTE) {
                return true; // Trap and consume volume buttons during locked examination
            }
        }
        return super.dispatchKeyEvent(event);
    }
}
