package io.github.manmdom.kalimni;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.Calendar;

/**
 * The daily reminder. A plain AlarmManager repeat plus a notification: no plugin, no push, no
 * server. The time and the on/off switch live in SharedPreferences so the alarm can be re-armed
 * after a reboot without the WebView.
 */
public class ReminderReceiver extends BroadcastReceiver {
    static final String TAG = "KALIMNI";
    static final String PREFS = "kalimni_reminder";
    static final String CHANNEL = "kalimni-daily";
    private static final int NOTIFICATION_ID = 2001;
    private static final int REQUEST_CODE = 2002;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Arm or cancel the daily reminder. Safe to call on every boot and on every change. */
    static void schedule(Context ctx, int hour, int minute, boolean enabled) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = pendingIntent(ctx);
            am.cancel(pi);
            prefs(ctx).edit()
                    .putBoolean("on", enabled)
                    .putInt("hour", hour)
                    .putInt("minute", minute)
                    .apply();
            if (!enabled) {
                Log.i(TAG, "reminder cancelled");
                return;
            }
            Calendar next = Calendar.getInstance();
            next.set(Calendar.HOUR_OF_DAY, hour);
            next.set(Calendar.MINUTE, minute);
            next.set(Calendar.SECOND, 0);
            next.set(Calendar.MILLISECOND, 0);
            if (next.getTimeInMillis() <= System.currentTimeMillis()) {
                next.add(Calendar.DAY_OF_YEAR, 1);
            }
            long interval = AlarmManager.INTERVAL_DAY;
            am.setInexactRepeating(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), interval, pi);
            Log.i(TAG, "reminder armed for " + hour + ":" + minute);
        } catch (Throwable t) {
            Log.e(TAG, "reminder schedule failed", t);
        }
    }

    /** Re-arm whatever was stored. Called on boot, because a reboot drops every alarm. */
    static void rescheduleFromPrefs(Context ctx) {
        SharedPreferences p = prefs(ctx);
        if (p.getBoolean("on", false)) {
            schedule(ctx, p.getInt("hour", 20), p.getInt("minute", 0), true);
        }
    }

    private static PendingIntent pendingIntent(Context ctx) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        i.setAction("io.github.manmdom.kalimni.REMIND");
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, REQUEST_CODE, i, flags);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            notifyNow(ctx);
        } catch (Throwable t) {
            Log.e(TAG, "reminder notify failed", t);
        }
    }

    static void notifyNow(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "تذكير يومي",
                    NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("تذكير بدرس اليوم");
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent tap = PendingIntent.getActivity(ctx, REQUEST_CODE, open, flags);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(ctx.getApplicationInfo().icon)
                .setContentTitle("كَلِّمْني")
                .setContentText("درس اليوم يستنّاك — 10 دقائق تكفي.")
                .setAutoCancel(true)
                .setContentIntent(tap);
        try {
            NotificationManagerCompat.from(ctx).notify(NOTIFICATION_ID, b.build());
            Log.i(TAG, "reminder shown");
        } catch (SecurityException e) {
            Log.e(TAG, "reminder: notification permission missing", e);
        }
    }
}
