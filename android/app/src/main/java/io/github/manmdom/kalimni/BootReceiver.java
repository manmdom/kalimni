package io.github.manmdom.kalimni;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** A reboot clears every alarm, so the daily reminder is re-armed from its stored settings. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent == null ? "" : String.valueOf(intent.getAction());
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            ReminderReceiver.rescheduleFromPrefs(ctx);
        }
    }
}
