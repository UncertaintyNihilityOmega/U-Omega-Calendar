package io.github.uncertaintynihilityomega.calendar;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/** Just after midnight, after a restart and when the clock changes: moves the mark for today. */
public final class NewDay extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) Update.clean(c);
        if (!Lock.on(c)) return; PendingResult r = goAsync(); Context app = c.getApplicationContext();
        new Thread(() -> { try { Lock.newDay(app); } catch (Exception e) { Log.w("UOCalendar", e); } finally { r.finish(); } }).start();
    }
}
