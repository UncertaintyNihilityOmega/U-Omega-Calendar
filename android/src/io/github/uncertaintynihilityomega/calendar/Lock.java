package io.github.uncertaintynihilityomega.calendar;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.WallpaperManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BlurMaskFilter;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.Path;
import android.net.Uri;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Today's calendar on the lock screen. The page draws the year once; here only the mark for today is added,
 * so a new day needs no open app. The user's own picture comes back when the setting is turned off.
 */
final class Lock {
    private static final int SCREEN = WallpaperManager.FLAG_LOCK;

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("lock", 0); }
    private static File folder(Context c) { File f = new File(c.getFilesDir(), "lock"); f.mkdirs(); return f; }
    private static File old(Context c) { return new File(folder(c), "old-picture"); }
    static boolean on(Context c) { return prefs(c).getBoolean("on", false); }

    /** Is there a separate lock-screen picture? If not, taking ours away is enough to bring the old look back. */
    static boolean hasOwnPicture(Context c) { return WallpaperManager.getInstance(c).getWallpaperId(SCREEN) >= 0; }

    static void turnOn(Context c, Uri picture) throws IOException {
        old(c).delete();
        if (picture != null) try (InputStream in = c.getContentResolver().openInputStream(picture); FileOutputStream out = new FileOutputStream(old(c))) {
            if (in == null) throw new IOException("The picture could not be opened"); byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
        }
        prefs(c).edit().putBoolean("on", true).remove("id").remove("day").apply();
    }

    static void save(Context c, int year, byte[] picture, String days) throws IOException {
        try (FileOutputStream o = new FileOutputStream(new File(folder(c), year + ".jpg"))) { o.write(picture); }
        try (FileOutputStream o = new FileOutputStream(new File(folder(c), year + ".json"))) { o.write(days.getBytes(StandardCharsets.UTF_8)); }
    }

    /** Has the user chosen another lock-screen picture since? Then theirs stays, and the setting turns itself off. */
    private static boolean replaced(Context c) { int mine = prefs(c).getInt("id", -1); return mine >= 0 && WallpaperManager.getInstance(c).getWallpaperId(SCREEN) != mine; }

    /** Which year: always the fixed one, or (0) the current one, but not before the first. ring: the circle around this week. */
    static void choose(Context c, int fixed, int first, boolean ring) { prefs(c).edit().putBoolean("ring", ring).putInt("fixed", fixed).putInt("first", first).apply(); }

    /** @return false if the setting has turned itself off */
    static synchronized boolean show(Context c) throws Exception {
        if (!on(c)) return false;
        if (replaced(c)) { prefs(c).edit().clear().apply(); cancel(c); return false; }
        LocalDate today = LocalDate.now(); int fixed = prefs(c).getInt("fixed", 0), year = fixed > 0 ? fixed : Math.max(prefs(c).getInt("first", 0), today.getYear()); File jpg = new File(folder(c), year + ".jpg"), json = new File(folder(c), year + ".json"); nextDay(c);
        if (!jpg.exists() || !json.exists()) return true; // the app draws it the next time it is opened
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inMutable = true; o.inScaled = false; Bitmap b = BitmapFactory.decodeFile(jpg.getPath(), o); if (b == null) throw new IOException("The lock-screen picture is damaged");
        JSONObject d = new JSONObject(new String(Notes.all(new FileInputStream(json)), StandardCharsets.UTF_8)); mark(new Canvas(b), d.getJSONObject("days").optJSONArray(today.toString()), (float) d.getDouble("line"), prefs(c).getBoolean("ring", true));
        WallpaperManager w = WallpaperManager.getInstance(c); if (!w.isWallpaperSupported() || !w.isSetWallpaperAllowed()) throw new IOException("This phone does not let apps change the lock screen");
        w.setBitmap(b, null, true, SCREEN); b.recycle(); prefs(c).edit().putInt("id", w.getWallpaperId(SCREEN)).putString("day", today.toString()).apply(); return true;
    }

    /** a = middle and size of the week, then the line of the day. */
    private static void mark(Canvas canvas, JSONArray a, float line, boolean ring) throws Exception {
        if (a == null) return; float mm = line / 1.3f; Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        p.setColor(0xffffd75e); p.setStrokeWidth(.5f * mm); p.setPathEffect(new DashPathEffect(new float[] {.1f * mm, 1.3f * mm}, 0)); if (ring) canvas.drawCircle((float) a.getDouble(0), (float) a.getDouble(1), (float) a.getDouble(2), p); p.setPathEffect(null);
        Path s = new Path(); s.moveTo((float) a.getDouble(3), (float) a.getDouble(4)); for (int i = 5; i + 1 < a.length(); i += 2) s.lineTo((float) a.getDouble(i), (float) a.getDouble(i + 1));
        p.setColor(0xccffd75e); p.setStrokeWidth(2.6f * mm); p.setMaskFilter(new BlurMaskFilter(1.2f * mm, BlurMaskFilter.Blur.NORMAL)); canvas.drawPath(s, p); p.setMaskFilter(null);
        p.setColor(0xfffffdf2); p.setStrokeWidth(line); canvas.drawPath(s, p);
    }

    static synchronized void turnOff(Context c) throws IOException {
        boolean ours = on(c) && !replaced(c); cancel(c); WallpaperManager w = WallpaperManager.getInstance(c);
        if (ours) { if (old(c).exists()) try (InputStream in = new FileInputStream(old(c))) { w.setStream(in, null, true, SCREEN); } else w.clear(SCREEN); } // without a picture of its own, the lock screen shows the home screen's again
        prefs(c).edit().clear().apply(); old(c).delete();
    }

    static void newDay(Context c) throws Exception { if (on(c)) show(c); }
    static boolean outOfDate(Context c) { return on(c) && !LocalDate.now().toString().equals(prefs(c).getString("day", "")); }

    private static PendingIntent alarm(Context c) { return PendingIntent.getBroadcast(c, 0, new Intent(c, NewDay.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    private static void nextDay(Context c) { long t = LocalDate.now().plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli() + 20000; c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, alarm(c)); }
    private static void cancel(Context c) { c.getSystemService(AlarmManager.class).cancel(alarm(c)); }
}
