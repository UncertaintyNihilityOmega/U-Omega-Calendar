package io.github.uncertaintynihilityomega.calendar;

import android.accounts.AccountManager;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Point;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** The calendar page in a window of its own. The page comes from inside the app; no other page can ever be opened here. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net"; // reserved by Google for pages inside apps
    private static final int ACCOUNT = 1, PICTURE = 2;
    private final ExecutorService work = Executors.newCachedThreadPool();
    private WebView web; private int waiting;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state); web = new WebView(this); web.setBackgroundColor(0xff050b22); web.setOverScrollMode(WebView.OVER_SCROLL_NEVER); setContentView(web);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return !ours(q.getUrl()); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) { return page(q.getUrl()); }
        });
        web.addJavascriptInterface(new Bridge(), "UOApp"); web.loadUrl("https://" + HOST + "/index.html");
    }

    private static boolean ours(Uri u) { return "https".equals(u.getScheme()) && HOST.equals(u.getHost()); }

    private WebResourceResponse page(Uri u) {
        Map<String, String> head = new HashMap<>(); head.put("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-src 'none'; object-src 'none'"); head.put("X-Content-Type-Options", "nosniff");
        if ("blob".equals(u.getScheme()) || "data".equals(u.getScheme())) return null;
        try {
            String p = u.getPath(); if (!ours(u) || p == null || p.contains("..")) throw new IOException();
            String t = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".png") ? "image/png" : p.endsWith(".webp") ? "image/webp" : p.endsWith(".ttf") ? "font/ttf" : "application/octet-stream";
            return new WebResourceResponse(t, t.startsWith("text") ? "utf-8" : null, 200, "OK", head, getAssets().open("app" + p));
        } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", head, new ByteArrayInputStream(new byte[0])); }
    }

    /** What the page may ask for. */
    private final class Bridge {
        @JavascriptInterface public String read(String name) throws IOException { return Notes.read(MainActivity.this, name); }
        @JavascriptInterface public String write(String name, String text) { try { Notes.write(MainActivity.this, name, text); return ""; } catch (IOException e) { return String.valueOf(e.getMessage()); } }
        @JavascriptInterface public String years() { return Notes.years(MainActivity.this); }
        @JavascriptInterface public void backup(int year) { try { Notes.backup(MainActivity.this, year); } catch (IOException e) { android.util.Log.w("UOCalendar", e); } }
        @JavascriptInterface public String screen() { Point p = new Point(); getWindowManager().getDefaultDisplay().getRealSize(p); int w = Math.min(p.x, p.y), h = Math.max(p.x, p.y); if (w > 1440) { h = h * 1440 / w; w = 1440; } return "[" + w + "," + h + "]"; }
        @JavascriptInterface public void ask(int id, String what, String json) { work.execute(() -> { try { handle(id, what, new JSONObject(json)); } catch (Exception e) { answer(id, false, JSONObject.quote(e.getMessage() == null ? "That did not work" : e.getMessage())); } }); }
    }

    private void answer(int id, boolean good, String value) { runOnUiThread(() -> web.evaluateJavascript("UO_answer(" + id + "," + good + "," + value + ")", null)); }

    private void handle(int id, String what, JSONObject a) throws Exception {
        switch (what) {
            case "drive.status": answer(id, true, new JSONObject().put("ready", true).put("connected", Drive.connected(this)).toString()); break;
            case "drive.connect": runOnUiThread(() -> { waiting = id; startActivityForResult(AccountManager.newChooseAccountIntent(null, null, new String[] {"com.google"}, null, null, null, null), ACCOUNT); }); break;
            case "drive.disconnect": Drive.forget(this); answer(id, true, "true"); break;
            case "drive.call": answer(id, true, Drive.call(this, a).toString()); break;
            case "wifi.status": answer(id, true, new JSONObject().put("ready", true).put("connected", Wifi.connected(this)).toString()); break;
            case "wifi.connect": Wifi.connect(this, a.getString("code")); answer(id, true, "true"); break;
            case "wifi.disconnect": Wifi.forget(this); answer(id, true, "true"); break;
            case "wifi.call": answer(id, true, Wifi.call(this, a).toString()); break;
            case "lock.on": runOnUiThread(() -> lockOn(id)); break;
            case "lock.picture": Lock.save(this, a.getInt("year"), Base64.decode(a.getString("picture"), Base64.DEFAULT), a.getJSONObject("days").toString()); answer(id, true, "true"); break;
            case "lock.show": Lock.choose(this, a.optInt("fixed"), a.optInt("first"), a.optBoolean("ring", true)); answer(id, true, String.valueOf(Lock.show(this))); break;
            case "lock.off": Lock.turnOff(this); answer(id, true, "true"); break;
            default: throw new IOException("unknown request");
        }
    }

    private void lockOn(int id) {
        if (!Lock.hasOwnPicture(this)) { lockReady(id, null); return; }
        new AlertDialog.Builder(this).setTitle("Your present lock-screen picture").setMessage("Android does not let an app copy it. Choose the same picture once, and it comes back when you turn this off.")
            .setPositiveButton("Choose it", (d, w) -> { waiting = id; startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), PICTURE); })
            .setNeutralButton("Go on without", (d, w) -> lockReady(id, null)).setNegativeButton("Cancel", (d, w) -> answer(id, true, "false")).setOnCancelListener(d -> answer(id, true, "false")).show();
    }

    private void lockReady(int id, Uri picture) { work.execute(() -> { try { Lock.turnOn(this, picture); answer(id, true, "true"); } catch (Exception e) { answer(id, false, JSONObject.quote("The picture could not be kept")); } }); }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        int id = waiting; if (id == 0) return; waiting = 0; boolean good = result == RESULT_OK && data != null;
        if (request == PICTURE) { if (good && data.getData() != null) lockReady(id, data.getData()); else answer(id, true, "false"); }
        if (request == ACCOUNT) { String name = good ? data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME) : null; if (name == null) answer(id, false, JSONObject.quote("No account was chosen")); else Drive.allow(this, name, e -> answer(id, e == null, e == null ? "true" : JSONObject.quote(e))); }
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); if (Lock.outOfDate(this)) work.execute(() -> { try { Lock.newDay(this); } catch (Exception e) { android.util.Log.w("UOCalendar", e); } }); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); work.shutdown(); super.onDestroy(); }
    @Override public void onBackPressed() { web.evaluateJavascript("!!(window.UO_back&&UO_back())", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
}
