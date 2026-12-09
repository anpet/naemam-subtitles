package com.anpet.naemamsubtitles.overlaytest;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public final class MainActivity extends Activity {
    private static final int NOTIFICATION_REQUEST = 41;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView status;
    private Button permissionButton;
    private Button startButton;
    private Button stopButton;
    private boolean notificationAsked;
    private final Runnable updateStatus = new Runnable() {
        @Override public void run() {
            refreshStatus();
            handler.postDelayed(this, 700);
        }
    };

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        notificationAsked = savedInstanceState != null
                && savedInstanceState.getBoolean("notificationAsked", false);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(Color.rgb(245, 244, 240));
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(24), dp(24), dp(24), dp(24));
        scroll.addView(content, new ScrollView.LayoutParams(-1, -2));
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            int left, top, right, bottom;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout());
                left = safe.left; top = safe.top; right = safe.right; bottom = safe.bottom;
            } else {
                left = insets.getSystemWindowInsetLeft();
                top = insets.getSystemWindowInsetTop();
                right = insets.getSystemWindowInsetRight();
                bottom = insets.getSystemWindowInsetBottom();
            }
            view.setPadding(left, top, right, bottom);
            return insets;
        });

        addText(content, R.string.eyebrow, 12, 0xFF52715C, true, 0);
        addText(content, R.string.title, 30, 0xFF1B2D23, true, 12);
        addText(content, R.string.intro, 16, 0xFF536057, false, 14);

        status = addText(content, R.string.status_permission, 14, 0xFF31573E, false, 22);
        status.setPadding(dp(16), dp(14), dp(16), dp(14));
        status.setBackground(background(0xFFE4EBDF, 14));
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);

        permissionButton = addButton(content, R.string.permission_button, false, 18);
        permissionButton.setOnClickListener(v -> openOverlaySettings());
        startButton = addButton(content, R.string.start_button, true, 8);
        startButton.setOnClickListener(v -> requestStart());
        stopButton = addButton(content, R.string.stop_button, false, 8);
        stopButton.setOnClickListener(v -> {
            stopService(new Intent(this, OverlayService.class));
            handler.postDelayed(this::refreshStatus, 100);
        });

        addText(content, R.string.instructions, 14, 0xFF536057, false, 22);
        addText(content, R.string.scope, 13, 0xFF6F786F, false, 20);
        addText(content, R.string.notification_hint, 12, 0xFF6F786F, false, 10);
        addText(content, R.string.privacy, 12, 0xFF6F786F, false, 8);
        setContentView(scroll);
        scroll.requestApplyInsets();
    }

    @Override protected void onResume() {
        super.onResume();
        handler.removeCallbacks(updateStatus);
        handler.post(updateStatus);
    }

    @Override protected void onPause() {
        handler.removeCallbacksAndMessages(null);
        super.onPause();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putBoolean("notificationAsked", notificationAsked);
        super.onSaveInstanceState(state);
    }

    private void refreshStatus() {
        if (status == null) return;
        boolean allowed = Settings.canDrawOverlays(this);
        boolean running = OverlayService.isRunning();
        permissionButton.setText(allowed ? R.string.permission_done : R.string.permission_button);
        permissionButton.setEnabled(!allowed);
        startButton.setEnabled(allowed && !running);
        stopButton.setVisibility(running ? View.VISIBLE : View.GONE);
        int message = !allowed ? R.string.status_permission
                : running ? R.string.status_running : R.string.status_ready;
        String error = OverlayService.lastError();
        String next = error == null ? getString(message) : error;
        if (!next.contentEquals(status.getText())) status.setText(next);
    }

    private void openOverlaySettings() {
        try {
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName())));
        } catch (ActivityNotFoundException error) {
            status.setText(R.string.settings_error);
        }
    }

    private void requestStart() {
        if (!Settings.canDrawOverlays(this)) {
            openOverlaySettings();
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && !notificationAsked
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            notificationAsked = true;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_REQUEST);
            return;
        }
        beginOverlay();
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                                      int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NOTIFICATION_REQUEST) {
            // Notifications are optional for foreground-service execution. The overlay
            // and the activity retain their own close buttons when notification access is denied.
            beginOverlay();
        }
    }

    private void beginOverlay() {
        try {
            if (!Settings.canDrawOverlays(this)) {
                refreshStatus();
                return;
            }
            // User initiated from this visible Activity, not a background receiver.
            startForegroundService(new Intent(this, OverlayService.class));
            handler.postDelayed(this::refreshStatus, 150);
        } catch (RuntimeException error) {
            OverlayService.reportError(getString(R.string.start_error));
            refreshStatus();
        }
    }

    private TextView addText(LinearLayout parent, int text, int size, int color,
                             boolean bold, int topMargin) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setLineSpacing(dp(3), 1f);
        if (bold) view.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = dp(topMargin);
        parent.addView(view, params);
        return view;
    }

    private Button addButton(LinearLayout parent, int text, boolean primary, int topMargin) {
        Button button = new Button(this);
        button.setText(text);
        button.setAllCaps(false);
        button.setTextSize(15);
        button.setTextColor(primary ? Color.WHITE : 0xFF31573E);
        button.setBackgroundTintList(android.content.res.ColorStateList.valueOf(
                primary ? 0xFF32684E : 0xFFE4EBDF));
        button.setMinHeight(dp(54));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = dp(topMargin);
        parent.addView(button, params);
        return button;
    }

    private GradientDrawable background(int color, int radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(dp(radius));
        return shape;
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
