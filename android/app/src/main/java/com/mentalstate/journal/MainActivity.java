package com.mentalstate.journal;

import android.app.Activity;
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
        web.addJavascriptInterface(new JournalBridge(db), "JournalNative");
        setContentView(web);
        web.loadUrl(START);
    }

    @Override protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("JournalNative");
            web.stopLoading();
            web.destroy();
        }
        if (db != null) db.close();
        super.onDestroy();
    }
}
