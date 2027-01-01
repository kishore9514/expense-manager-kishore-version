package com.trackerit.expenses;

import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getBridge().getWebView().addJavascriptInterface(new WidgetQueue.Bridge(this), "WidgetQueue");
        getBridge().getWebView().addJavascriptInterface(new Reminders.Bridge(this), "Reminders");
        getBridge().getWebView().addJavascriptInterface(new Sms.Bridge(this), "SmsReader");
        getBridge().getWebView().addJavascriptInterface(new PhoneInfo(), "PhoneInfo");
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 11);
        }
    }

    // The phone's name and model number, for the "by" tag. The web view's user agent no longer gives the model.
    public class PhoneInfo {
        @android.webkit.JavascriptInterface
        public String model() {
            String name = null;
            if (Build.VERSION.SDK_INT >= 25) {
                name = android.provider.Settings.Global.getString(getContentResolver(), "device_name");
            }
            String id = Build.MODEL;
            if (name == null || name.trim().isEmpty() || name.equals(id)) return id;
            return name.trim() + " (" + id + ")";
        }
    }

    // Redraw the page when the window gets focus back, for example after the face unlock prompt closes.
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && getBridge() != null) {
            final android.view.View page = getBridge().getWebView();
            page.postDelayed(() -> {
                page.requestLayout();
                page.invalidate();
            }, 100);
        }
    }

    // Tell the page the SMS permission answer, so it can show the reader or a "not allowed" note.
    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == Sms.REQUEST_CODE) {
            getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('smsPermission'))", null);
        }
    }

    // Back button: close the open panel in the page first. Leave the app only when nothing is open.
    @Override
    public void onBackPressed() {
        getBridge().getWebView().evaluateJavascript(
                "window.handleBack ? window.handleBack() : false",
                value -> {
                    if (!"true".equals(value)) {
                        MainActivity.super.onBackPressed();
                    }
                });
    }
}