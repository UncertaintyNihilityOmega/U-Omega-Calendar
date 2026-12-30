package io.github.uncertaintynihilityomega.calendar;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.json.JSONObject;

/**
 * Keeps the app up to date, only when the user has turned it on. It looks at the project's website, fetches a newer version
 * and installs it when the user leaves the app. Android itself refuses anything that is not signed with the same key.
 */
final class Update {
    private static final String BASE = "https://uncertaintynihilityomega.github.io/U-Omega-Calendar/download/";
    private static final long EVERY = 3 * 3600_000L; private static final int BIGGEST = 40_000_000, TRIES = 3;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("update", 0); }
    private static File file(Context c) { return new File(c.getCacheDir(), "update.apk"); }
    static boolean on(Context c) { return prefs(c).getBoolean("on", false); }
    static boolean allowed(Context c) { return c.getPackageManager().canRequestPackageInstalls(); }
    static long installed(Context c) { try { return Build.VERSION.SDK_INT >= 28 ? c.getPackageManager().getPackageInfo(c.getPackageName(), 0).getLongVersionCode() : c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (PackageManager.NameNotFoundException e) { return 0; } }
    private static boolean ready(Context c) { return prefs(c).getLong("ready", 0) > installed(c) && file(c).exists(); }

    static JSONObject state(Context c) throws Exception {
        long now = installed(c), before = prefs(c).getLong("seen", now); prefs(c).edit().putLong("seen", now).apply();
        return new JSONObject().put("on", on(c)).put("allowed", allowed(c)).put("version", now).put("ready", ready(c)).put("fresh", now > before).put("checked", prefs(c).getLong("checked", 0)).put("problem", prefs(c).getString("problem", ""));
    }

    private static InputStream open(String name) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(BASE + name).openConnection(); h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setUseCaches(false);
        if (h.getResponseCode() != 200) { int code = h.getResponseCode(); h.disconnect(); throw new IOException("The website answered " + code); } return h.getInputStream();
    }

    /** Looks for a newer version and fetches it. now: the user asked, so do not wait for the next turn. */
    static synchronized void check(Context c, boolean now) throws Exception {
        long t = System.currentTimeMillis(), last = prefs(c).getLong("checked", 0); if (!on(c) || (!now && t - last < EVERY && t >= last)) return;
        try {
            ByteArrayOutputStream text = new ByteArrayOutputStream(); try (InputStream in = open("version.json?" + t / 60000)) { byte[] b = new byte[4096]; for (int n; (n = in.read(b)) > 0 && text.size() < 10000; ) text.write(b, 0, n); }
            JSONObject v = new JSONObject(new String(text.toByteArray(), StandardCharsets.UTF_8)); long code = v.getLong("code");
            if (code > installed(c) && !(ready(c) && prefs(c).getLong("ready", 0) == code)) fetch(c, code, v.getString("sha256"));
            prefs(c).edit().putLong("checked", t).remove("problem").apply();
        } catch (Exception e) { prefs(c).edit().putString("problem", e instanceof java.net.UnknownHostException ? "No internet connection" : String.valueOf(e.getMessage())).apply(); throw e; }
    }

    private static void fetch(Context c, long code, String sum) throws Exception {
        File part = new File(c.getCacheDir(), "update.part"); MessageDigest d = MessageDigest.getInstance("SHA-256"); int size = 0;
        try (InputStream in = open("U-Omega-Calendar.apk?" + code); OutputStream out = new FileOutputStream(part)) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) { if ((size += n) > BIGGEST) throw new IOException("The update is too big"); d.update(b, 0, n); out.write(b, 0, n); } }
        StringBuilder hex = new StringBuilder(); for (byte b : d.digest()) hex.append(String.format("%02x", b));
        if (!hex.toString().equalsIgnoreCase(sum)) { part.delete(); throw new IOException("The download was not complete"); } // also when the website is just changing over
        if (!part.renameTo(file(c))) throw new IOException("The update could not be saved"); prefs(c).edit().putLong("ready", code).putInt("tries", 0).remove("ask").apply();
    }

    /** Gives the fetched version to Android. In the background only if Android can do it without a question. */
    static synchronized void install(Context c, boolean visible) throws Exception {
        if (!on(c) || !allowed(c) || !ready(c)) return; SharedPreferences p = prefs(c); int tries = p.getInt("tries", 0); if (tries >= TRIES || (!visible && (Build.VERSION.SDK_INT < 31 || p.getBoolean("ask", false)))) return;
        PackageInstaller i = c.getPackageManager().getPackageInstaller(); for (PackageInstaller.SessionInfo s : i.getMySessions()) try { i.abandonSession(s.getSessionId()); } catch (SecurityException ignored) { }
        PackageInstaller.SessionParams s = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); s.setAppPackageName(c.getPackageName()); s.setSize(file(c).length());
        if (Build.VERSION.SDK_INT >= 31) s.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = i.createSession(s); p.edit().putInt("tries", tries + 1).apply();
        try (PackageInstaller.Session q = i.openSession(id)) {
            try (InputStream in = new FileInputStream(file(c)); OutputStream out = q.openWrite("app", 0, file(c).length())) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n); q.fsync(out); }
            q.commit(PendingIntent.getBroadcast(c, 1, new Intent(c, UpdateResult.class), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender()); // Android writes its answer into it
        } catch (Exception e) { i.abandonSession(id); throw e; }
    }

    /** After an update, and when the user turns it off. */
    static void clean(Context c) { if (ready(c) && on(c)) return; file(c).delete(); prefs(c).edit().remove("ready").remove("ask").remove("tries").apply(); }
}
