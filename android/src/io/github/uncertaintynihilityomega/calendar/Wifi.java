package io.github.uncertaintynihilityomega.calendar;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;

/**
 * Home Wi-Fi sync: talks to the calendar on the user's own PC, see wifi.mjs. The code typed once finds the PC (only the
 * right one can answer) and encrypts every question and answer. The code itself is not kept, only the key made from it.
 */
final class Wifi {
    private static final int PORT = 47290, LIMIT = 30_000_000;
    private static final String LOST = "Your PC was not found. Open the calendar on the PC, and connect both to the same Wi-Fi",
        BLOCKED = "Your phone blocks this app from the Wi-Fi. Allow it in the phone's settings (on TECNO: Phone Master, Network Management)";
    private static volatile boolean blocked; // the phone refused every single call: a rule of the phone, not a missing PC

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("wifi", 0); }
    static boolean connected(Context c) { return prefs(c).contains("key"); }
    static void forget(Context c) { prefs(c).edit().clear().apply(); }

    private static byte[] mac(byte[] key, byte[]... parts) throws Exception { Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(key, "HmacSHA256")); for (byte[] p : parts) m.update(p); return m.doFinal(); }
    private static byte[] utf(String s) { return s.getBytes(StandardCharsets.UTF_8); }

    static void connect(Context c, String code) throws Exception {
        byte[] key = MessageDigest.getInstance("SHA-256").digest(utf("uomega-wifi|1|" + code)); InetAddress pc = find(c, key);
        if (pc == null) throw new IOException(blocked ? BLOCKED : LOST + ". Then check the code");
        prefs(c).edit().putString("key", Base64.encodeToString(key, Base64.NO_WRAP)).putString("host", pc.getHostAddress()).apply();
    }

    /** The home networks the phone is in; null stands for "any", which is right when the phone itself makes the Wi-Fi. */
    private static List<Network> networks(Context c) {
        List<Network> l = new ArrayList<>(); ConnectivityManager m = c.getSystemService(ConnectivityManager.class);
        for (Network n : m.getAllNetworks()) { NetworkCapabilities k = m.getNetworkCapabilities(n); if (k != null && !k.hasTransport(NetworkCapabilities.TRANSPORT_VPN) && (k.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || k.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) l.add(n); }
        l.add(null); return l;
    }

    /**
     * Asks "where is my PC?" and waits for the one answer that proves the same code. First one call to everyone; many
     * routers drop that, so after a second the 254 nearest home addresses are asked one by one.
     */
    private static InetAddress find(Context c, byte[] key) throws Exception {
        byte[] k = mac(key, utf("find")), nonce = new byte[16]; new SecureRandom().nextBytes(nonce);
        byte[] ask = ByteBuffer.allocate(51).put(utf("UO?")).put(nonce).put(mac(k, utf("ask"), nonce)).array(); List<InetAddress> to = new ArrayList<>(), each = new ArrayList<>(); to.add(InetAddress.getByName("255.255.255.255"));
        for (NetworkInterface i : Collections.list(NetworkInterface.getNetworkInterfaces())) if (i.isUp() && !i.isLoopback() && !i.isPointToPoint()) for (InterfaceAddress a : i.getInterfaceAddresses()) if (a.getBroadcast() != null && a.getAddress().isSiteLocalAddress()) {
            to.add(a.getBroadcast()); byte[] own = a.getAddress().getAddress(); for (int x = 1; x < 255; x++) if (x != (own[3] & 255)) each.add(InetAddress.getByAddress(new byte[] {own[0], own[1], own[2], (byte) x}));
        }
        List<DatagramSocket> sockets = new ArrayList<>();
        try {
            for (Network n : networks(c)) { DatagramSocket s = new DatagramSocket(); sockets.add(s); s.setBroadcast(true); s.setSoTimeout(60); if (n != null) try { n.bindSocket(s); } catch (IOException ignored) { } }
            boolean sent = false, refused = false; blocked = false; long start = System.currentTimeMillis(), next = 0; byte[] buf = new byte[64];
            while (System.currentTimeMillis() - start < 4500) {
                if (System.currentTimeMillis() - start >= next) { next += 1000; if (next == 2000 || next == 4000) to.addAll(each); else to.removeAll(each); for (DatagramSocket s : sockets) for (InetAddress a : to) try { s.send(new DatagramPacket(ask, ask.length, a, PORT)); sent = true; } catch (IOException e) { refused |= String.valueOf(e.getMessage()).contains("EPERM"); } } // not every network lets us
                for (DatagramSocket s : sockets) try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length); s.receive(p); if (p.getLength() != 37 || buf[0] != 'U' || buf[1] != 'O' || buf[2] != '!') continue;
                    if (MessageDigest.isEqual(Arrays.copyOfRange(buf, 3, 35), mac(k, utf("here"), nonce, Arrays.copyOfRange(buf, 35, 37)))) return p.getAddress();
                } catch (SocketTimeoutException ignored) { } catch (IOException ignored) { }
            }
            blocked = refused && !sent;
        } finally { for (DatagramSocket s : sockets) s.close(); }
        return null;
    }

    private static byte[] crypt(int mode, byte[] key, byte[] iv, String about, byte[] hello, byte[] data) throws Exception { Cipher x = Cipher.getInstance("AES/GCM/NoPadding"); x.init(mode, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv)); x.updateAAD(utf(about)); x.updateAAD(hello); return x.doFinal(data); }

    /** One question, one answer. */
    private static JSONObject talk(Network n, String host, byte[] key, String question) throws Exception {
        try (Socket s = new Socket()) {
            if (n != null) n.bindSocket(s); s.connect(new InetSocketAddress(host, PORT), 2500); s.setSoTimeout(20000); DataInputStream in = new DataInputStream(s.getInputStream());
            byte[] hello = new byte[16], iv = new byte[12], k = mac(key, utf("seal")); in.readFully(hello); new SecureRandom().nextBytes(iv); byte[] d = crypt(Cipher.ENCRYPT_MODE, k, iv, "uomega-wifi|1|ask|", hello, utf(question));
            ByteArrayOutputStream o = new ByteArrayOutputStream(); o.write(ByteBuffer.allocate(4).putInt(12 + d.length).array()); o.write(iv); o.write(d); s.getOutputStream().write(o.toByteArray()); s.getOutputStream().flush();
            int size = in.readInt(); if (size < 28 || size > LIMIT) throw new IOException("wrong size"); byte[] a = new byte[size]; in.readFully(a);
            return new JSONObject(new String(crypt(Cipher.DECRYPT_MODE, k, Arrays.copyOf(a, 12), "uomega-wifi|1|answer|", hello, Arrays.copyOfRange(a, 12, size)), StandardCharsets.UTF_8));
        }
    }

    static JSONObject call(Context c, JSONObject q) throws Exception {
        String stored = prefs(c).getString("key", null); if (stored == null) return new JSONObject().put("status", 401).put("body", ""); byte[] key = Base64.decode(stored, Base64.NO_WRAP); String host = prefs(c).getString("host", ""), text = q.toString();
        for (int round = 0; round < 2; round++) {
            for (Network n : networks(c)) try { return talk(n, host, key, text); } catch (Exception ignored) { } // the PC may have another address today
            if (round == 0) { InetAddress pc = find(c, key); if (pc == null) break; host = pc.getHostAddress(); prefs(c).edit().putString("host", host).apply(); }
        }
        return new JSONObject().put("status", 0).put("body", blocked ? BLOCKED : LOST);
    }
}
