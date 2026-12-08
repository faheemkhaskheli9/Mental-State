package com.mentalstate.journal;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Intent;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.provider.Settings;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.view.WindowManager;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/index.html";
    private WebView web;
    private JournalDatabase db;
    private final AppGate gate = new AppGate();
    private boolean unlocked, authenticating, resumed, pendingSuccess;
    private long attempt;
    private CancellationSignal cancellation;
    private TextView lockStatus;
    private static final int DEVICE_CREDENTIAL = 42;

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

    private void showLock(String message) {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(24 * getResources().getDisplayMetrics().density);
        panel.setPadding(pad,pad,pad,pad);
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
        setContentView(panel);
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
        web.addJavascriptInterface(new JournalBridge(db, gate, token), "JournalNative");
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        Button lock = new Button(this);
        lock.setText("Lock journal");
        lock.setOnClickListener(v -> lockJournal());
        layout.addView(lock);
        layout.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(layout);
        web.loadUrl(START);
    }

    private void disposeWeb() {
        if (web != null) {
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
