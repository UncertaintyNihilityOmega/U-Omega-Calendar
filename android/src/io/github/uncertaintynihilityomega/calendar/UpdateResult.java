package io.github.uncertaintynihilityomega.calendar;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.util.Log;

/** What Android says about an update. If it wants to ask the user, that waits until the calendar is open. */
public final class UpdateResult extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE); if (s == PackageInstaller.STATUS_SUCCESS) return;
        if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT); Update.prefs(c).edit().putBoolean("ask", true).apply();
            if (ask != null && MainActivity.visible) c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return;
        }
        Log.w("UOCalendar", "update: " + s + " " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        if (s != PackageInstaller.STATUS_FAILURE_ABORTED) Update.prefs(c).edit().putString("problem", "Android did not accept the update").apply();
    }
}
