package io.github.manmdom.kalimni;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Process;
import android.util.Log;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * 2.0.6: no native launch screen at all. The theme splash covers the first frame and Android
 * removes it by itself, so nothing of ours can stay on screen. Every JS error, console message
 * and failed request is written to logcat under KALIMNI / KALIMNI-JS, and the audio is only
 * unpacked when a sound is actually played, never during boot.
 */
public class MainActivity extends BridgeActivity {
    private static final String TAG = "KALIMNI";
    private static final String TAG_JS = "KALIMNI-JS";

    private long startedAt = 0;

    private volatile boolean coreDone = false;
    private volatile boolean audioDone = false;
    private volatile boolean audioStarted = false;
    private volatile int coreFiles = 0, coreTotal = 0, audioFiles = 0, audioTotal = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        startedAt = System.currentTimeMillis();

        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web == null) {
            Log.e(TAG, "bridge webview is null right after onCreate");
            return;
        }

        // targetSdk 36 turns predictive back on, and the system then never calls
        // onBackPressed(): the androidx dispatcher is the only path that still runs.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                kalimniBack();
            }
        });
        Log.i(TAG, "back: dispatcher callback registered");

        applyInsets(web);

        WebSettings s = web.getSettings();
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        float scale = getResources().getConfiguration().fontScale;
        s.setTextZoom(Math.round(100 * (scale > 0 ? scale : 1f)));
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // A lesson plays several clips in a row: the second play() no longer sits inside the tap
        // that started it, so the WebView blocks it unless the gesture requirement is off. The
        // page only plays audio in response to a tap.
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setBackgroundColor(0xFFF7F8FC);
        // no-cache for every response, but the cache is wiped only once per install: clearing it
        // on every launch meant synchronous disk work on the main thread once the cache existed,
        // which is exactly the "first run opens, every later run hangs" pattern we chased
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        File cleared = new File(getFilesDir(), ".cache-cleared");
        if (!cleared.exists()) {
            long c0 = System.currentTimeMillis();
            try {
                web.clearCache(true);
                web.clearHistory();
                cleared.createNewFile();
                Log.i(TAG, "cache cleared once in " + (System.currentTimeMillis() - c0) + "ms");
            } catch (Throwable t) {
                Log.e(TAG, "cache clear failed", t);
            }
        } else {
            Log.i(TAG, "cache clear skipped (already done on this install)");
        }

        web.addJavascriptInterface(new Object() {
            // The profile lives in the WebView's localStorage, which is the one store an app
            // update (or a WebView storage reset) can empty. Keep a copy in filesDir, which an
            // update never touches, and let the page restore from it on boot.
            @JavascriptInterface
            public String loadProfile() {
                try {
                    File f = new File(getFilesDir(), "profile.json");
                    if (!f.exists() || f.length() == 0) {
                        Log.i(TAG, "profile backup: none");
                        return "";
                    }
                    byte[] b = new byte[(int) f.length()];
                    try (InputStream in = new java.io.FileInputStream(f)) {
                        int off = 0, n;
                        while (off < b.length && (n = in.read(b, off, b.length - off)) > 0) off += n;
                    }
                    Log.i(TAG, "profile backup: restored " + b.length + " bytes");
                    return new String(b, "UTF-8");
                } catch (Throwable t) {
                    Log.e(TAG, "profile backup read failed", t);
                    return "";
                }
            }

            @JavascriptInterface
            public void saveProfile(String json) {
                if (json == null || json.length() < 2) return;
                try {
                    File tmp = new File(getFilesDir(), "profile.tmp");
                    try (FileOutputStream out = new FileOutputStream(tmp)) {
                        out.write(json.getBytes("UTF-8"));
                    }
                    File f = new File(getFilesDir(), "profile.json");
                    if (f.exists()) f.delete();
                    tmp.renameTo(f);
                } catch (Throwable t) {
                    Log.e(TAG, "profile backup write failed", t);
                }
            }

            // Links out of the app: an ACTION_VIEW intent from here is deterministic, where
            // window.open(..., "_system") depends on multi-window support being on.
            // Export/certificate: write into the public Downloads folder and report the truth,
            // so the page never shows a success toast for a file that was not written.
            @JavascriptInterface
            public boolean saveFile(String name, String content, String mime, boolean base64) {
                try {
                    if (name == null || name.trim().isEmpty() || content == null) return false;
                    byte[] bytes = base64
                        ? android.util.Base64.decode(content, android.util.Base64.DEFAULT)
                        : content.getBytes("UTF-8");
                    String type = (mime == null || mime.isEmpty()) ? "application/octet-stream" : mime;
                    if (android.os.Build.VERSION.SDK_INT >= 29) {
                        android.content.ContentValues cv = new android.content.ContentValues();
                        cv.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
                        cv.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, type);
                        cv.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_DOWNLOADS);
                        cv.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1);
                        android.net.Uri uri = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                        if (uri == null) { Log.e(TAG, "saveFile: insert returned null"); return false; }
                        try (java.io.OutputStream os = getContentResolver().openOutputStream(uri)) {
                            if (os == null) { Log.e(TAG, "saveFile: no output stream"); return false; }
                            os.write(bytes);
                            os.flush();
                        }
                        cv.clear();
                        cv.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0);
                        getContentResolver().update(uri, cv, null, null);
                        Log.i(TAG, "saved to Downloads: " + name + " " + bytes.length + " bytes");
                        return true;
                    }
                    java.io.File dir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS);
                    if (!dir.exists() && !dir.mkdirs()) { Log.e(TAG, "saveFile: no downloads dir"); return false; }
                    java.io.File f = new java.io.File(dir, name);
                    try (java.io.FileOutputStream out = new java.io.FileOutputStream(f)) { out.write(bytes); }
                    Log.i(TAG, "saved to Downloads (legacy): " + f.getAbsolutePath() + " " + bytes.length + " bytes");
                    return true;
                } catch (Throwable t) {
                    Log.e(TAG, "saveFile failed: " + name, t);
                    return false;
                }
            }

            @JavascriptInterface
            public void openExternal(String url) {
                try {
                    final String u = url == null ? "" : url.trim();
                    boolean ok = u.startsWith("http://") || u.startsWith("https://")
                        || u.startsWith("mailto:") || u.startsWith("tel:") || u.startsWith("sms:");
                    if (!ok) {
                        Log.i(TAG, "external url refused: " + u);
                        return;
                    }
                    Log.i(TAG, "external url sent out: " + u);
                    runOnUiThread(() -> {
                        try {
                            Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(u));
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(i);
                        } catch (Throwable t) {
                            Log.e(TAG, "external url failed: " + u, t);
                        }
                    });
                } catch (Throwable t) {
                    Log.e(TAG, "external url failed", t);
                }
            }

            @JavascriptInterface
            public void openOldApp() {
                runOnUiThread(() -> {
                    try {
                        Intent i = getPackageManager().getLaunchIntentForPackage("io.github.manmdom.twa");
                        if (i != null) {
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(i);
                        } else {
                            android.widget.Toast.makeText(MainActivity.this, "النسخة القديمة مش مثبّتة على الجهاز", android.widget.Toast.LENGTH_LONG).show();
                        }
                    } catch (Throwable t) {
                        Log.e(TAG, "openOldApp failed", t);
                    }
                });
            }

            @JavascriptInterface
            public boolean mediaReady() {
                File dir = new File(getFilesDir(), "media");
                return new File(dir, ".core-done").exists() || new File(dir, ".done").exists();
            }

            @JavascriptInterface
            public String mediaBase() {
                return "file://" + new File(getFilesDir(), "media").getAbsolutePath() + "/";
            }

            @JavascriptInterface
            public String mediaState() {
                int pct = audioTotal > 0 ? Math.round(100f * audioFiles / audioTotal) : (audioDone ? 100 : 0);
                if (pct > 100) pct = 100;
                return "{\"core\":" + coreDone + ",\"audio\":" + audioDone + ",\"started\":" + audioStarted
                        + ",\"pct\":" + pct + ",\"files\":" + audioFiles + "}";
            }

            @JavascriptInterface
            public void log(String msg) {
                Log.i(TAG, "js: " + msg);
            }

            // the app asks for the audio the first time a sound is played, not at boot
            @JavascriptInterface
            public void ensureAudio() {
                startAudioUnpack();
            }

            // The page reports that the learner is here (app opened, lesson finished). The smart
            // reminder counts from this: one notification if they stay away three days.
            @JavascriptInterface
            public void setActivity() {
                try {
                    ReminderReceiver.setActivity(MainActivity.this);
                } catch (Throwable t) {
                    Log.e(TAG, "setActivity failed", t);
                }
            }

            // the daily reminder: hour/minute in local time, enabled false cancels it
            @JavascriptInterface
            public void setReminder(final int hour, final int minute, final boolean enabled) {
                runOnUiThread(() -> {
                    try {
                        ReminderReceiver.schedule(MainActivity.this, hour, minute, enabled);
                        if (enabled && android.os.Build.VERSION.SDK_INT >= 33
                                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                                != PackageManager.PERMISSION_GRANTED) {
                            ActivityCompat.requestPermissions(MainActivity.this,
                                    new String[]{Manifest.permission.POST_NOTIFICATIONS}, 42);
                        }
                        Log.i(TAG, "setReminder " + hour + ":" + minute + " on=" + enabled);
                    } catch (Throwable t) {
                        Log.e(TAG, "setReminder failed", t);
                    }
                });
            }

            // the page tells us its theme so the status and navigation bar icons stay readable
            @JavascriptInterface
            public void setDark(final boolean dark) {
                runOnUiThread(() -> {
                    try {
                        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(
                                getWindow(), getWindow().getDecorView());
                        c.setAppearanceLightStatusBars(!dark);
                        c.setAppearanceLightNavigationBars(!dark);
                        int bg = dark ? 0xFF171926 : 0xFFF7F8FC;
                        getWindow().setBackgroundDrawable(new ColorDrawable(bg));
                        WebView w = getBridge() != null ? getBridge().getWebView() : null;
                        if (w != null) w.setBackgroundColor(bg);
                        Log.i(TAG, "setDark " + dark);
                    } catch (Throwable t) {
                        Log.e(TAG, "setDark failed", t);
                    }
                });
            }

            @JavascriptInterface
            public void uiReady() {
                Log.i(TAG, "ui ready at " + (System.currentTimeMillis() - startedAt) + "ms");
            }
        }, "KalimniNative");

        try {
            ReminderReceiver.rescheduleFromPrefs(this);
        } catch (Throwable t) {
            Log.e(TAG, "reminder re-arm failed", t);
        }
        readManifest();
        startPdfUnpack();

        // console messages and page errors land in logcat under KALIMNI-JS
        try {
            web.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
                @Override
                public boolean onConsoleMessage(ConsoleMessage cm) {
                    try {
                        Log.i(TAG_JS, cm.message() + " @" + cm.sourceId() + ":" + cm.lineNumber());
                    } catch (Throwable ignored) {}
                    return super.onConsoleMessage(cm);
                }
            });
        } catch (Throwable t) {
            Log.e(TAG, "chrome client failed", t);
        }

        web.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                long t0 = System.currentTimeMillis();
                WebResourceResponse r = super.shouldInterceptRequest(view, request);
                long dt = System.currentTimeMillis() - t0;
                Log.i(TAG, "req " + dt + "ms status=" + (r != null ? r.getStatusCode() : -1) + " " + request.getUrl());
                if (r == null || r.getData() == null) return r;
                try {
                    java.util.HashMap<String, String> h = new java.util.HashMap<>();
                    if (r.getResponseHeaders() != null) h.putAll(r.getResponseHeaders());
                    h.put("Cache-Control", "no-store, no-cache, must-revalidate");
                    h.put("Pragma", "no-cache");
                    return new WebResourceResponse(r.getMimeType(), r.getEncoding(), r.getStatusCode(),
                            r.getReasonPhrase() == null ? "OK" : r.getReasonPhrase(), h, r.getData());
                } catch (Throwable t) {
                    return r;
                }
            }

            // anything that is not the bundled app leaves the webview instead of replacing it
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                try {
                    String u = request.getUrl().toString();
                    String host = android.net.Uri.parse(u).getHost();
                    boolean local = "localhost".equals(host) || "127.0.0.1".equals(host);
                    if (!local) {
                        Log.i(TAG, "external url sent out: " + u);
                        try {
                            Intent i = new Intent(Intent.ACTION_VIEW, request.getUrl());
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(i);
                        } catch (Throwable t) {
                            Log.e(TAG, "cannot open external url", t);
                        }
                        return true;
                    }
                } catch (Throwable ignored) {}
                return super.shouldOverrideUrlLoading(view, request);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                try {
                    Log.e(TAG, "page error " + (error != null ? error.getErrorCode() + " " + error.getDescription() : "?")
                            + " " + (request != null ? request.getUrl() : ""));
                } catch (Throwable ignored) {}
                super.onReceivedError(view, request, error);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                Log.e(TAG, "render process gone, crashed=" + (detail != null && detail.didCrash()));
                return super.onRenderProcessGone(view, detail);
            }
        });

        Log.i(TAG, "boot " + (System.currentTimeMillis() - startedAt) + "ms webview ready");
    }

    // Back closes what the web layer has open (PDF overlay, modal, menu, then the tab),
    // and only leaves the app when the page itself has nothing left to close.
    private void kalimniBack() {
        final WebView w = getBridge() != null ? getBridge().getWebView() : null;
        Log.i(TAG, "back: pressed webview=" + (w != null) + " canGoBack=" + (w != null && w.canGoBack()));
        if (w == null) {
            Log.i(TAG, "back: leaving the app (no webview)");
            finish();
            return;
        }
        try {
            w.evaluateJavascript(
                "(function(){try{return window.__kalimniBack?window.__kalimniBack():0}catch(e){return 0}})()",
                value -> {
                    boolean handled = value != null && (value.contains("true") || value.contains("1"));
                    Log.i(TAG, "back: web handled=" + handled + " raw=" + value);
                    if (handled) return;
                    if (w.canGoBack()) {
                        Log.i(TAG, "back: history step");
                        w.goBack();
                        return;
                    }
                    Log.i(TAG, "back: leaving the app");
                    finish();
                });
        } catch (Throwable t) {
            Log.e(TAG, "back: evaluate failed " + t);
            if (w.canGoBack()) { w.goBack(); } else { finish(); }
        }
    }

    /**
     * targetSdk 36 forces edge-to-edge on Android 15+: the WebView is drawn behind the status
     * and navigation bars. Give the page that room back as padding on the WebView and consume the
     * insets, so the CSS safe-area values stay 0 and nothing is padded twice.
     */
    private void applyInsets(WebView web) {
        try {
            WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            getWindow().setBackgroundDrawable(new ColorDrawable(0xFFF7F8FC));
        } catch (Throwable t) {
            Log.e(TAG, "edge-to-edge failed", t);
        }
        try {
            final View target = web;
            ViewCompat.setOnApplyWindowInsetsListener(target, (v, insets) -> {
                Insets bars = insets.getInsets(
                        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(target);
            Log.i(TAG, "insets: edge-to-edge with padding, bars transparent");
        } catch (Throwable t) {
            Log.e(TAG, "insets listener failed", t);
        }
    }

    private void readManifest() {
        try (InputStream in = getAssets().open("public/media-manifest.json")) {
            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[1024];
            int n;
            while ((n = in.read(b)) > 0) bos.write(b, 0, n);
            org.json.JSONObject j = new org.json.JSONObject(bos.toString("UTF-8"));
            coreTotal = j.optInt("pdf", 0);
            audioTotal = j.optInt("audio", 0);
            Log.i(TAG, "manifest: pdf=" + coreTotal + " audio=" + audioTotal);
        } catch (Throwable t) {
            Log.e(TAG, "manifest read failed", t);
        }
    }

    // PDFs: small (18 MB) and only needed when a PDF is opened, so this runs off the boot path
    private void startPdfUnpack() {
        new Thread(() -> {
            Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND);
            File dir = new File(getFilesDir(), "media");
            File legacy = new File(dir, ".done");
            File mark = new File(dir, ".core-done");
            if (legacy.exists() || mark.exists()) {
                coreDone = true;
                coreFiles = coreTotal;
                Log.i(TAG, "pdfs already unpacked");
                return;
            }
            long t0 = System.currentTimeMillis();
            int n = unpack("media-pdf.zip", dir, true);
            coreDone = true;
            coreFiles = n;
            if (coreTotal <= 0) coreTotal = n;
            try { mark.createNewFile(); } catch (Throwable ignored) {}
            Log.i(TAG, "pdf unpacked: " + n + " files in " + (System.currentTimeMillis() - t0) + "ms");
        }, "kalimni-pdf").start();
    }

    private void startAudioUnpack() {
        if (audioStarted || audioDone) return;
        synchronized (this) {
            if (audioStarted || audioDone) return;
            audioStarted = true;
        }
        new Thread(() -> {
            Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND);
            File dir = new File(getFilesDir(), "media");
            File legacy = new File(dir, ".done");
            File mark = new File(dir, ".audio-done");
            if (legacy.exists() || mark.exists()) {
                audioDone = true;
                audioFiles = audioTotal;
                Log.i(TAG, "audio already unpacked");
                return;
            }
            long t0 = System.currentTimeMillis();
            Log.i(TAG, "audio unpack starting at " + (t0 - startedAt) + "ms");
            int n = unpack("media-audio.zip", dir, false);
            audioDone = true;
            audioFiles = n;
            if (audioTotal <= 0) audioTotal = n;
            try { mark.createNewFile(); } catch (Throwable ignored) {}
            Log.i(TAG, "audio unpacked: " + n + " files in " + (System.currentTimeMillis() - t0) + "ms");
        }, "kalimni-audio").start();
    }

    private int unpack(String asset, File dir, boolean isCore) {
        int files = 0;
        try (ZipInputStream zin = new ZipInputStream(getAssets().open(asset))) {
            ZipEntry e;
            byte[] buf = new byte[1 << 16];
            while ((e = zin.getNextEntry()) != null) {
                File out = new File(dir, e.getName());
                if (e.isDirectory()) { out.mkdirs(); continue; }
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                try (FileOutputStream fos = new FileOutputStream(out)) {
                    int n;
                    while ((n = zin.read(buf)) > 0) fos.write(buf, 0, n);
                }
                files++;
                if (isCore) coreFiles = files; else audioFiles = files;
            }
        } catch (Throwable t) {
            Log.e(TAG, "unpack " + asset + " failed", t);
        }
        return files;
    }
}
