package com.mentalstate.journal;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;

final class JournalBridge {
    private final JournalDatabase db;
    JournalBridge(JournalDatabase db) { this.db = db; }

    private String success(JSONObject state) {
        return "{\"ok\":true,\"state\":" + state.toString() + "}";
    }
    private String failure() {
        // No exception details or private records are logged or returned.
        return "{\"ok\":false,\"error\":\"Local database operation failed. Refresh before retrying.\"}";
    }

    @JavascriptInterface public String load() {
        try { return success(db.load()); } catch (Exception e) { return failure(); }
    }

    @JavascriptInterface public String replace(String raw, String revision) {
        try { return success(db.replace(raw, Long.parseLong(revision))); } catch (Exception e) { return failure(); }
    }
}
