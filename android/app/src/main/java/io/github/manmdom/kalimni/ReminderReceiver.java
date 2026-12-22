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
 * Two reminders, both plain AlarmManager + notifications: no plugin, no push, no server.
 *
 *  - the daily reminder the learner picks in onboarding: off unless a time was chosen (there is
 *    no default hour any more), re-armed after a reboot;
 *  - the smart reminder: the page reports activity, we store the last active moment and arm one
 *    alarm three days later. If the learner is still away, one notification fires for that
 *    absence, then nothing until the app is opened again. Local time, so a day means their day.
 */
public class ReminderReceiver extends BroadcastReceiver {
    static final String TAG = "KALIMNI";
    static final String PREFS = "kalimni_reminder";
    static final String CHANNEL = "kalimni-daily";
    private static final int NOTIFICATION_ID = 2001;
    private static final int REQUEST_CODE = 2002;
    private static final int SMART_NOTIFICATION_ID = 2003;
    private static final int SMART_REQUEST_CODE = 2004;
    private static final long SMART_GAP_DAYS = 3L;
    private static final String SMART_ACTION = "io.github.manmdom.kalimni.SMART";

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
        // no default hour: a reminder only exists if the learner picked a time
        if (p.getBoolean("on", false) && p.contains("hour")) {
            schedule(ctx, p.getInt("hour", 0), p.getInt("minute", 0), true);
        }
        long last = p.getLong("lastActive", 0L);
        if (last > 0L && p.getLong("notifiedFor", 0L) != last) {
            armSmart(ctx, last);
        }
    }

    /** The page reports activity (app opened, lesson finished). Resets the absence clock. */
    static void setActivity(Context ctx) {
        try {
            long now = System.currentTimeMillis();
            prefs(ctx).edit()
                    .putLong("lastActive", now)
                    .putLong("notifiedFor", 0L)
                    .apply();
            armSmart(ctx, now);
            Log.i(TAG, "activity recorded, smart reminder armed");
        } catch (Throwable t) {
            Log.e(TAG, "setActivity failed", t);
        }
    }

    /** One alarm, three days after the last activity, at 18:00 local on that day. */
    private static void armSmart(Context ctx, long lastActive) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = smartIntent(ctx);
            am.cancel(pi);
            Calendar c = Calendar.getInstance();
            c.setTimeInMillis(lastActive);
            c.add(Calendar.DAY_OF_YEAR, (int) SMART_GAP_DAYS);
            c.set(Calendar.HOUR_OF_DAY, 18);
            c.set(Calendar.MINUTE, 0);
            c.set(Calendar.SECOND, 0);
            c.set(Calendar.MILLISECOND, 0);
            if (c.getTimeInMillis() <= System.currentTimeMillis()) return; // already due, wait for the next open
            am.set(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pi);
            Log.i(TAG, "smart reminder armed for " + c.getTime());
        } catch (Throwable t) {
            Log.e(TAG, "smart arm failed", t);
        }
    }

    private static PendingIntent smartIntent(Context ctx) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        i.setAction(SMART_ACTION);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, SMART_REQUEST_CODE, i, flags);
    }

    /** Days since the last activity, in the learner's own calendar. */
    static long daysAway(long lastActive) {
        if (lastActive <= 0L) return 0L;
        Calendar a = Calendar.getInstance();
        a.setTimeInMillis(lastActive);
        a.set(Calendar.HOUR_OF_DAY, 0);
        a.set(Calendar.MINUTE, 0);
        a.set(Calendar.SECOND, 0);
        a.set(Calendar.MILLISECOND, 0);
        Calendar b = Calendar.getInstance();
        b.set(Calendar.HOUR_OF_DAY, 0);
        b.set(Calendar.MINUTE, 0);
        b.set(Calendar.SECOND, 0);
        b.set(Calendar.MILLISECOND, 0);
        return Math.round((b.getTimeInMillis() - a.getTimeInMillis()) / 86400000d);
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
        String action = intent == null ? "" : String.valueOf(intent.getAction());
        try {
            if (SMART_ACTION.equals(action)) {
                smartNow(ctx);
            } else {
                notifyNow(ctx);
            }
        } catch (Throwable t) {
            Log.e(TAG, "reminder notify failed", t);
        }
    }

    /**
     * One notification per absence: if the learner is still away three days on, say so once and
     * stay quiet until the app is opened again (which resets lastActive and notifiedFor).
     */
    static void smartNow(Context ctx) {
        SharedPreferences p = prefs(ctx);
        long last = p.getLong("lastActive", 0L);
        if (last <= 0L) return;
        long days = daysAway(last);
        if (days < SMART_GAP_DAYS) {
            Log.i(TAG, "smart reminder skipped, away " + days + "d");
            return;
        }
        if (p.getLong("notifiedFor", 0L) == last) {
            Log.i(TAG, "smart reminder already sent for this absence");
            return;
        }
        p.edit().putLong("notifiedFor", last).apply();
        show(ctx, SMART_NOTIFICATION_ID, "kalimni-streak", "الستريك",
                "حافظ على الستريك 🔥", "3 أيام وانت بعيد، درس واحد يكفي ترجّعه.");
    }

    static void notifyNow(Context ctx) {
        show(ctx, NOTIFICATION_ID, CHANNEL, "تذكير يومي", "كَلِّمْني", "درس اليوم يستنّاك — 10 دقائق تكفي.");
    }

    private static void show(Context ctx, int id, String channelId, String channelName,
                             String title, String text) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(channelId, channelName,
                    NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(text);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent tap = PendingIntent.getActivity(ctx, REQUEST_CODE, open, flags);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, channelId)
                .setSmallIcon(ctx.getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(text)
                .setAutoCancel(true)
                .setContentIntent(tap);
        try {
            NotificationManagerCompat.from(ctx).notify(id, b.build());
            Log.i(TAG, "reminder shown");
        } catch (SecurityException e) {
            Log.e(TAG, "reminder: notification permission missing", e);
        }
    }
}
