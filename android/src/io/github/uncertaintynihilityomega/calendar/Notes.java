package io.github.uncertaintynihilityomega.calendar;

import android.content.Context;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.Locale;

/** The notes as files in the app's private folder: one for each year, like on the PC. */
final class Notes {
    private static File folder(Context c) { File f = new File(c.getFilesDir(), "notes"); f.mkdirs(); return f; }

    private static File file(Context c, String name) throws IOException {
        if (!name.matches("(\\d{4}|settings|sync)\\.json")) throw new IOException("unknown file");
        return new File(folder(c), name);
    }

    static byte[] all(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0; ) out.write(b, 0, n);
            return out.toByteArray();
        }
    }

    static synchronized String read(Context c, String name) throws IOException {
        File f = file(c, name);
        if (!f.exists() && !new File(f.getPath() + ".bak").exists()) return "";
        return new String(new AtomicFile(f).readFully(), StandardCharsets.UTF_8);
    }

    /** The old file stays until the new one is complete, so a crash or an empty battery cannot leave half a file. */
    static synchronized void write(Context c, String name, String text) throws IOException {
        AtomicFile a = new AtomicFile(file(c, name)); FileOutputStream out = a.startWrite();
        try { out.write(text.getBytes(StandardCharsets.UTF_8)); a.finishWrite(out); } catch (IOException e) { a.failWrite(out); throw e; }
    }

    static String years(Context c) {
        StringBuilder s = new StringBuilder("["); String[] names = folder(c).list(); if (names == null) names = new String[0];
        for (String n : names) if (n.matches("\\d{4}\\.json")) s.append(s.length() > 1 ? "," : "").append(n, 0, 4);
        return s.append("]").toString();
    }

    /** A copy from before the sync changes something. The last 30 are kept. */
    static synchronized void backup(Context c, int year) throws IOException {
        File from = file(c, year + ".json"), dir = new File(folder(c), "backup"); if (!from.exists()) return; dir.mkdirs();
        String when = new SimpleDateFormat("yyyy-MM-dd-HH-mm-ss", Locale.ROOT).format(new Date());
        try (FileOutputStream out = new FileOutputStream(new File(dir, year + " " + when + ".json"))) { out.write(all(new FileInputStream(from))); }
        File[] old = dir.listFiles(); if (old == null) return;
        Arrays.sort(old, (a, b) -> a.getName().substring(5).compareTo(b.getName().substring(5)));
        for (int i = 0; i < old.length - 30; i++) old[i].delete();
    }
}
