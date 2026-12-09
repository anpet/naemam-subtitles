package com.anpet.naemamsubtitles.overlaytest;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Display;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowMetrics;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public final class OverlayService extends Service {
    private static final String CHANNEL = "overlay_test";
    private static final String ACTION_STOP = "com.anpet.naemamsubtitles.overlaytest.STOP";
    private static final int NOTIFICATION_ID = 100;
    private static volatile boolean running;
    private static volatile String errorMessage;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Context windowContext;
    private WindowManager windowManager;
    private WindowManager.LayoutParams params;
    private LinearLayout panel;
    private TextView clock;
    private long startedAt;
    private final Rect safeArea = new Rect();
    private int panelHeight;
    private float xFraction = .5f;
    private float yFraction = .86f;

    public static boolean isRunning() { return running; }
    public static String lastError() { return errorMessage; }
    public static void reportError(String message) { errorMessage = message; }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!running || clock == null) return;
            if (!Settings.canDrawOverlays(OverlayService.this)) {
                fail(R.string.permission_revoked, null);
                return;
            }
            long seconds = (SystemClock.elapsedRealtime() - startedAt) / 1000;
            clock.setText(getString(R.string.overlay_timer, seconds / 60, seconds % 60));
            handler.postDelayed(this, 1000);
        }
    };

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!Settings.canDrawOverlays(this)) {
            fail(R.string.permission_revoked, null);
            return START_NOT_STICKY;
        }
        errorMessage = null;
        try {
            Notification notification = createNotification();
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIFICATION_ID, notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            if (panel == null) {
                createOverlay();
                startedAt = SystemClock.elapsedRealtime();
                running = true;
                handler.post(tick);
            }
        } catch (RuntimeException error) {
            fail(R.string.start_error, error);
        }
        // An interrupted test must be started explicitly by the user again.
        return START_NOT_STICKY;
    }

    private Notification createNotification() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(CHANNEL,
                getString(R.string.notification_channel), NotificationManager.IMPORTANCE_LOW);
        channel.setSound(null, null);
        channel.setShowBadge(false);
        manager.createNotificationChannel(channel);
        PendingIntent open = PendingIntent.getActivity(this, 0,
                new Intent(this, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 1,
                new Intent(this, OverlayService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(getString(R.string.notification_title))
                .setContentText(getString(R.string.notification_body))
                .setContentIntent(open)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setCategory(Notification.CATEGORY_SERVICE)
                .addAction(new Notification.Action.Builder(null,
                        getString(R.string.notification_stop), stop).build())
                .build();
    }

    private void createOverlay() {
        windowContext = this;
        if (Build.VERSION.SDK_INT >= 30) {
            DisplayManager displays = getSystemService(DisplayManager.class);
            Display display = displays.getDisplay(Display.DEFAULT_DISPLAY);
            if (display == null) throw new IllegalStateException("No default display");
            windowContext = createDisplayContext(display).createWindowContext(
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, null);
        }
        windowManager = (WindowManager) windowContext.getSystemService(WINDOW_SERVICE);
        panel = new LinearLayout(windowContext);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(14), dp(2), dp(8), dp(14));
        GradientDrawable background = new GradientDrawable();
        background.setColor(0xB31A241F);
        background.setCornerRadius(dp(14));
        panel.setBackground(background);
        panel.setElevation(dp(3));

        LinearLayout header = new LinearLayout(windowContext);
        header.setGravity(Gravity.CENTER_VERTICAL);
        clock = new TextView(windowContext);
        clock.setTextColor(0xFFDCE9DE);
        clock.setTextSize(12);
        clock.setText(getString(R.string.overlay_timer, 0, 0));
        clock.setMinHeight(dp(44));
        clock.setGravity(Gravity.CENTER_VERTICAL);
        header.addView(clock, new LinearLayout.LayoutParams(0, -2, 1f));
        Button close = new Button(windowContext);
        close.setText(R.string.close_symbol);
        close.setTextColor(Color.WHITE);
        close.setTextSize(22);
        close.setAllCaps(false);
        close.setPadding(0, 0, 0, 0);
        close.setMinimumWidth(0);
        close.setMinimumHeight(0);
        close.setMinWidth(0);
        close.setMinHeight(0);
        close.setBackgroundColor(Color.TRANSPARENT);
        close.setContentDescription(getString(R.string.close_description));
        close.setOnClickListener(v -> stopSelf());
        header.addView(close, new LinearLayout.LayoutParams(dp(48), dp(48)));
        panel.addView(header, new LinearLayout.LayoutParams(-1, -2));

        TextView caption = new TextView(windowContext);
        caption.setText(R.string.overlay_caption);
        caption.setTextColor(Color.WHITE);
        caption.setTextSize(24);
        caption.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        caption.setGravity(Gravity.CENTER);
        caption.setShadowLayer(dp(2), 0, dp(1), Color.BLACK);
        caption.setPadding(dp(4), dp(2), dp(10), dp(2));
        panel.addView(caption, new LinearLayout.LayoutParams(-1, -2));
        clock.setOnTouchListener(new DragListener());
        caption.setOnTouchListener(new DragListener());

        params = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT);
        // Absolute coordinates keep dragging consistent with raw touch coordinates.
        params.gravity = Gravity.TOP | Gravity.LEFT;
        if (Build.VERSION.SDK_INT >= 28) {
            params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER;
        }
        measureAndPosition();
        windowManager.addView(panel, params);
    }

    private void measureAndPosition() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowMetrics metrics = windowManager.getCurrentWindowMetrics();
            Rect bounds = metrics.getBounds();
            Insets insets = metrics.getWindowInsets().getInsetsIgnoringVisibility(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            safeArea.set(insets.left, insets.top,
                    bounds.width() - insets.right, bounds.height() - insets.bottom);
        } else {
            DisplayMetrics metrics = new DisplayMetrics();
            windowManager.getDefaultDisplay().getMetrics(metrics);
            safeArea.set(0, dp(24), metrics.widthPixels, metrics.heightPixels - dp(24));
        }
        safeArea.inset(dp(10), dp(10));
        params.width = Math.max(1, Math.min(dp(720), safeArea.width()));
        panel.measure(View.MeasureSpec.makeMeasureSpec(params.width, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        panelHeight = panel.getMeasuredHeight();
        params.x = safeArea.left + Math.round(xFraction * Math.max(0, safeArea.width() - params.width));
        params.y = safeArea.top + Math.round(yFraction * Math.max(0, safeArea.height() - panelHeight));
    }

    private void updatePosition(int x, int y) {
        int rangeX = Math.max(0, safeArea.width() - params.width);
        int rangeY = Math.max(0, safeArea.height() - panelHeight);
        params.x = Math.max(safeArea.left, Math.min(x, safeArea.left + rangeX));
        params.y = Math.max(safeArea.top, Math.min(y, safeArea.top + rangeY));
        if (rangeX > 0) xFraction = (float) (params.x - safeArea.left) / rangeX;
        if (rangeY > 0) yFraction = (float) (params.y - safeArea.top) / rangeY;
        try {
            windowManager.updateViewLayout(panel, params);
        } catch (RuntimeException error) {
            fail(R.string.start_error, error);
        }
    }

    private final class DragListener implements View.OnTouchListener {
        private float touchX, touchY;
        private int initialX, initialY;
        private boolean moved;

        @Override public boolean onTouch(View view, MotionEvent event) {
            if (!running || params == null) return false;
            switch (event.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    touchX = event.getRawX(); touchY = event.getRawY();
                    initialX = params.x; initialY = params.y; moved = false;
                    return true;
                case MotionEvent.ACTION_MOVE:
                    float dx = event.getRawX() - touchX;
                    float dy = event.getRawY() - touchY;
                    int threshold = ViewConfiguration.get(windowContext).getScaledTouchSlop();
                    moved |= Math.abs(dx) > threshold || Math.abs(dy) > threshold;
                    if (moved) updatePosition(initialX + Math.round(dx), initialY + Math.round(dy));
                    return true;
                case MotionEvent.ACTION_UP:
                    if (!moved) view.performClick();
                    return true;
                case MotionEvent.ACTION_CANCEL:
                    return true;
                default:
                    return false;
            }
        }
    }

    @Override public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        if (!running || panel == null) return;
        handler.post(() -> {
            if (!running || panel == null) return;
            try {
                measureAndPosition();
                windowManager.updateViewLayout(panel, params);
            } catch (RuntimeException error) {
                fail(R.string.start_error, error);
            }
        });
    }

    private void fail(int message, RuntimeException error) {
        errorMessage = getString(message);
        if (error != null) Log.e("NaemamOverlayTest", "Overlay failed", error);
        stopSelf();
    }

    @Override public void onDestroy() {
        running = false;
        handler.removeCallbacksAndMessages(null);
        if (panel != null && windowManager != null) {
            try { windowManager.removeViewImmediate(panel); }
            catch (IllegalArgumentException ignored) { /* View was already detached. */ }
        }
        panel = null;
        clock = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
