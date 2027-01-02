package com.mentalstate.journal;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import android.os.Bundle;
import android.net.Uri;
import android.graphics.Insets;
import android.webkit.*;
import android.view.WindowManager;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class MainActivity extends Activity implements JournalBridge.Backups {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/index.html";
    private WebView web;
    private JournalDatabase db;
    private final AppGate gate = new AppGate();
    private boolean unlocked, authenticating, resumed, pendingSuccess, practising;
    private long attempt;
    private CancellationSignal cancellation;
    private TextView lockStatus;
    private static final int DEVICE_CREDENTIAL = 42, SAVE_BACKUP = 43, OPEN_BACKUP = 44;
    // Encrypted backup text only: waiting to be written, and read but not yet taken by the page.
    private String saving, savingDay, opened = "";

    private static final long SCREEN_ON_MS = 120_000;
    private final Runnable restScreen = () -> { if (web != null) web.setKeepScreenOn(false); };

    private static boolean trusted(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
            && uri.getPort() == -1 && uri.getUserInfo() == null
            && uri.getQuery() == null && uri.getEncodedPath() != null
            && uri.getEncodedPath().matches("/assets/[a-zA-Z0-9_-]+\\.(html|mjs)");
    }

    private static WebResourceResponse denied() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",
            Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        db = new JournalDatabase(this);
        showLock("Authenticate to open your local journal.");
    }

    private KeyguardManager keyguard() { return getSystemService(KeyguardManager.class); }

    /** Android 15 draws the app behind the system bars and keyboard, so keep the content clear of them. */
    private void showContent(View content, int pad) {
        content.setPadding(pad,pad,pad,pad);
        if (Build.VERSION.SDK_INT >= 35) content.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(pad + bars.left, pad + bars.top, pad + bars.right, pad + bars.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(content);
    }

    private void showLock(String message) {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(24 * getResources().getDisplayMetrics().density);
        TextView title = new TextView(this);
        title.setText("Mental State — Locked");
        title.setTextSize(24);
        panel.addView(title);
        lockStatus = new TextView(this);
        lockStatus.setText(message);
        panel.addView(lockStatus);
        Button unlock = new Button(this);
        unlock.setText("Unlock with device security");
        unlock.setOnClickListener(v -> authenticate());
        panel.addView(unlock);
        Button settings = new Button(this);
        settings.setText("Device security settings");
        settings.setOnClickListener(v -> {
            if (!authenticating) startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));
        });
        panel.addView(settings);
        // In a small split-screen window or with large text, the buttons may not fit.
        ScrollView scroll = new ScrollView(this);
        scroll.addView(panel);
        // Scrolling to a focused button ignores the ScrollView's own padding, so the padding goes around it.
        FrameLayout frame = new FrameLayout(this);
        frame.addView(scroll);
        showContent(frame, pad);
    }

    private void authenticate() {
        if (authenticating || unlocked || !resumed) return;
        if (!keyguard().isDeviceSecure()) {
            lockStatus.setText("Set a device PIN, pattern or password in Android settings first. No journal data is accessible until then.");
            return;
        }
        authenticating = true;
        pendingSuccess = false;
        final long current = ++attempt;
        if (Build.VERSION.SDK_INT >= 30) {
            cancellation = new CancellationSignal();
            try {
                BiometricPrompt prompt = new BiometricPrompt.Builder(this)
                    .setTitle("Unlock Mental State")
                    .setSubtitle("Use strong biometrics or your device screen lock")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG |
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build();
                prompt.authenticate(cancellation, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        if (current != attempt || !authenticating) return;
                        authenticationSucceeded();
                    }
                    @Override public void onAuthenticationError(int code, CharSequence error) {
                        if (current != attempt || !authenticating) return;
                        authenticating = false;
                        cancellation = null;
                        lockStatus.setText("Not unlocked. Try again using your device security.");
                    }
                });
            } catch (RuntimeException e) {
                authenticating = false;
                cancellation = null;
                lockStatus.setText("Authentication unavailable. Check Android security settings.");
            }
        } else {
            Intent intent = keyguard().createConfirmDeviceCredentialIntent("Unlock Mental State", "Confirm your device screen lock");
            if (intent == null) {
                authenticating = false;
                lockStatus.setText("Device authentication unavailable.");
                return;
            }
            startActivityForResult(intent, DEVICE_CREDENTIAL);
        }
    }

    private void authenticationSucceeded() {
        authenticating = false;
        cancellation = null;
        if (!resumed) { pendingSuccess = true; return; }
        openJournal();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (request == SAVE_BACKUP || request == OPEN_BACKUP) {
            Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            if (request == SAVE_BACKUP) finishSave(uri); else finishOpen(uri);
            return;
        }
        if (request != DEVICE_CREDENTIAL || !authenticating) return;
        if (result == RESULT_OK) authenticationSucceeded();
        else { authenticating = false; lockStatus.setText("Not unlocked. Try again."); }
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (pendingSuccess) { pendingSuccess = false; openJournal(); }
        if (unlocked && web != null) web.setVisibility(View.VISIBLE);
    }

    @Override protected void onPause() {
        resumed = false;
        if (web != null) web.setVisibility(View.INVISIBLE);
        super.onPause();
    }

    @Override protected void onStop() {
        // Lock once the app leaves the foreground. Authentication UI itself may
        // stop this activity, so do not interrupt an in-progress OS prompt.
        if (unlocked) lockJournal();
        super.onStop();
    }

    private void lockJournal() {
        gate.lock();
        unlocked = false;
        disposeWeb();
        showLock("Journal locked. Authenticate to continue.");
    }

    private void openJournal() {
        if (!resumed || unlocked || !keyguard().isDeviceSecure()) return;
        long token = gate.unlock();
        unlocked = true;
        web = new WebView(this);
        web.setBackgroundColor(0xFF080F1E); // The page's own background, also shown behind the system bars.
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setBlockNetworkLoads(true);
        CookieManager.getInstance().setAcceptCookie(false);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                // Main document never navigates to another origin or arbitrary local file.
                return !START.equals(req.getUrl().toString());
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Unhandled, a page crash or low memory would close the whole app.
                if (view == web) {
                    lockJournal();
                    lockStatus.setText("The journal page stopped working. Saved entries are safe. Authenticate to reopen it.");
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if (!trusted(uri) || !"GET".equals(req.getMethod())) return denied();
                WebResourceResponse response = loader.shouldInterceptRequest(uri);
                if (response == null) return denied();
                // Older Android MIME maps do not recognize ES modules.
                if (uri.getPath().endsWith(".mjs")) response.setMimeType("text/javascript");
                return response;
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new JournalBridge(db, gate, token, this), "JournalNative");
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        Button lock = new Button(this);
        lock.setText("Lock journal");
        lock.setOnClickListener(v -> lockJournal());
        layout.addView(lock);
        layout.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        showContent(layout, 0);
        web.loadUrl(START);
    }

    @Override public void practice(boolean open) {
        runOnUiThread(() -> {
            practising = open && web != null;
            keepScreenOn();
        });
    }

    @Override public void onUserInteraction() {
        super.onUserInteraction();
        if (practising) keepScreenOn();
    }

    /**
     * By default, folding a phone shows Android's lock screen, which would lock the journal and end the session,
     * unless the app keeps the screen on. Do that while a question is open, until nothing is touched for a while.
     */
    private void keepScreenOn() {
        if (web == null) return;
        web.removeCallbacks(restScreen);
        web.setKeepScreenOn(practising);
        if (practising) web.postDelayed(restScreen, SCREEN_ON_MS);
    }

    // JournalBridge.Backups: called on a WebView thread while the gate is held.
    @Override public void save(String text, String day) {
        runOnUiThread(() -> {
            saving = text;
            savingDay = day;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .putExtra(Intent.EXTRA_TITLE, "mental-state-encrypted-backup.json");
            if (!showFiles(intent.setType("application/json"), SAVE_BACKUP)) saving = savingDay = null;
        });
    }
    @Override public void open() {
        // Some file providers do not label .json files, so allow every type and check the content.
        runOnUiThread(() -> showFiles(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), OPEN_BACKUP));
    }
    @Override public String take() { String text = opened; opened = ""; return text; }
    @Override public String lastDay() { return BackupFiles.lastDay(this); }
    @Override public void markDay(String day) { BackupFiles.markDay(this, day); }

    private boolean showFiles(Intent intent, int request) {
        if (!resumed || !unlocked) return false;
        try { startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE), request); }
        catch (ActivityNotFoundException e) {
            Toast.makeText(this, "This device has no file screen. Copy the encrypted text instead.", Toast.LENGTH_LONG).show();
            return false;
        }
        // Lock now: a file screen that only partly covers the app would not stop it.
        lockJournal();
        return true;
    }

    private void finishSave(Uri uri) {
        String text = saving, day = savingDay;
        saving = savingDay = null;
        if (uri == null) { report("Backup not saved. Authenticate to continue."); return; }
        Context app = getApplicationContext();
        report("Saving backup…");
        new Thread(() -> {
            String message = "Backup saved. Authenticate to continue.";
            try {
                // Android may have closed the app while the file screen was open.
                if (text == null) {
                    BackupFiles.discardIfEmpty(app.getContentResolver(), uri);
                    message = "Backup not saved because Android closed the app. Unlock and create it again.";
                } else {
                    BackupFiles.write(app.getContentResolver(), uri, text);
                    BackupFiles.markDay(app, day);
                }
            } catch (Exception | OutOfMemoryError e) {
                BackupFiles.discardIfEmpty(app.getContentResolver(), uri);
                message = "Backup could not be saved. Do not rely on that file. Unlock and try again.";
            }
            String outcome = message;
            runOnUiThread(() -> report(outcome));
        }).start();
    }

    private void finishOpen(Uri uri) {
        if (uri == null) { report("No backup file opened. Authenticate to continue."); return; }
        Context app = getApplicationContext();
        report("Reading backup file…");
        new Thread(() -> {
            String text = null;
            try { text = BackupFiles.read(app.getContentResolver(), uri); }
            catch (Exception | OutOfMemoryError e) { /* Reported below without details. */ }
            String read = text == null ? "" : text;
            runOnUiThread(() -> {
                synchronized (gate) { opened = read; }
                if (read.isEmpty()) report("That backup file could not be read.");
                else if (unlocked) report("Backup file ready. Lock and unlock the journal to load it.");
                else report("Backup file ready. Authenticate to load it.");
            });
        }).start();
    }

    /** Shows a file outcome, which may arrive after the journal was unlocked again. */
    private void report(String message) {
        if (isDestroyed()) return;
        if (unlocked) Toast.makeText(this, message, Toast.LENGTH_LONG).show();
        else lockStatus.setText(message);
    }

    private void disposeWeb() {
        practising = false;
        if (web != null) {
            web.removeCallbacks(restScreen);
            web.removeJavascriptInterface("JournalNative");
            web.stopLoading();
            if (web.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup)web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
    }

    @Override protected void onDestroy() {
        ++attempt;
        gate.lock();
        if (cancellation != null) cancellation.cancel();
        disposeWeb();
        if (db != null) db.close();
        super.onDestroy();
    }
}
