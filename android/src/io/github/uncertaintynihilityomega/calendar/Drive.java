package io.github.uncertaintynihilityomega.calendar;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/**
 * Google Drive through the Google account that is already on the phone. The phone hands out a key that works for an hour;
 * the app never sees a password and stores no key. The only right asked for is the app's own hidden folder.
 */
final class Drive {
    private static final String TYPE = "com.google", SCOPE = "oauth2:https://www.googleapis.com/auth/drive.appdata";

    interface Done { void run(String error); }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("drive", 0); }
    static boolean connected(Context c) { return prefs(c).contains("account"); }
    private static Account account(Context c) { String n = prefs(c).getString("account", null); return n == null ? null : new Account(n, TYPE); }

    /** Google shows its own page and asks; then the account is remembered. */
    static void allow(Activity a, String name, Done done) {
        AccountManager.get(a).getAuthToken(new Account(name, TYPE), SCOPE, null, a, f -> {
            try {
                Bundle b = f.getResult();
                if (b.getString(AccountManager.KEY_AUTHTOKEN) == null) { done.run("Google did not give access"); return; }
                prefs(a).edit().putString("account", name).apply(); done.run(null);
            } catch (android.accounts.OperationCanceledException e) { done.run("The sign-in was cancelled");
            } catch (Exception e) { done.run("Google did not allow it yet. Check the Android step in docs/google-drive-setup.md (" + e.getMessage() + ")"); }
        }, null);
    }

    static void forget(Context c) {
        Account a = account(c); prefs(c).edit().clear().apply(); if (a == null) return;
        try {
            AccountManager m = AccountManager.get(c); String t = m.blockingGetAuthToken(a, SCOPE, false); if (t == null) return; m.invalidateAuthToken(TYPE, t);
            HttpURLConnection h = (HttpURLConnection) new URL("https://oauth2.googleapis.com/revoke").openConnection(); h.setConnectTimeout(8000); h.setReadTimeout(8000);
            h.setRequestMethod("POST"); h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
            try (OutputStream o = h.getOutputStream()) { o.write(("token=" + URLEncoder.encode(t, "UTF-8")).getBytes(StandardCharsets.UTF_8)); } h.getResponseCode(); h.disconnect();
        } catch (Exception ignored) { } // no connection: the app has forgotten the account anyway
    }

    /** Passes one request on. Only the file calls of Drive are possible. */
    static JSONObject call(Context c, JSONObject q) throws Exception {
        String method = q.getString("method"), path = q.getString("path");
        if (!method.matches("GET|POST|PATCH|DELETE") || !path.matches("/(upload/)?drive/v3/files(/[\\w-]+)?(\\?[\\w=&,();:.%-]*)?")) return answer(400, "");
        Account a = account(c); if (a == null) return answer(401, ""); AccountManager m = AccountManager.get(c);
        for (int i = 0; i < 2; i++) {
            String token; try { token = m.blockingGetAuthToken(a, SCOPE, true); } catch (IOException e) { return answer(0, ""); } catch (android.accounts.AuthenticatorException | android.accounts.OperationCanceledException e) { return answer(401, ""); }
            if (token == null) return answer(401, "");
            try {
                HttpURLConnection h = (HttpURLConnection) new URL("https://www.googleapis.com" + path).openConnection();
                h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setInstanceFollowRedirects(false); h.setUseCaches(false);
                h.setRequestMethod(method.equals("PATCH") ? "POST" : method); if (method.equals("PATCH")) h.setRequestProperty("X-HTTP-Method-Override", "PATCH"); // Java cannot send PATCH itself
                h.setRequestProperty("Authorization", "Bearer " + token);
                if (q.has("type")) h.setRequestProperty("Content-Type", q.getString("type"));
                if (q.has("body")) { byte[] b = q.getString("body").getBytes(StandardCharsets.UTF_8); h.setDoOutput(true); h.setFixedLengthStreamingMode(b.length); try (OutputStream o = h.getOutputStream()) { o.write(b); } }
                int code = h.getResponseCode(); if (code == 401 && i == 0) { m.invalidateAuthToken(TYPE, token); h.disconnect(); continue; }
                InputStream in = code < 400 ? h.getInputStream() : h.getErrorStream(); String text = in == null ? "" : new String(Notes.all(in), StandardCharsets.UTF_8); h.disconnect(); return answer(code, text);
            } catch (IOException e) { return answer(0, ""); }
        }
        return answer(401, "");
    }

    private static JSONObject answer(int status, String body) throws Exception { return new JSONObject().put("status", status).put("body", body); }
}
