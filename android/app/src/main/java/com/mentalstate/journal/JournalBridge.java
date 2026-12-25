package com.mentalstate.journal;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;

final class JournalBridge {
    private final JournalDatabase db;
    private final AppGate gate;
    private final long token;
    JournalBridge(JournalDatabase db, AppGate gate, long token) { this.db = db; this.gate = gate; this.token = token; }

    private String success(JSONObject state) {
        return "{\"ok\":true,\"state\":" + state.toString() + "}";
    }
    private String failure() {
        // No exception details or private records are logged or returned.
        return "{\"ok\":false,\"error\":\"Local database operation failed. Refresh before retrying.\"}";
    }

    @JavascriptInterface public String load() {
        synchronized (gate) {
            if (!gate.permits(token)) return failure();
            try { return success(db.load()); } catch (Exception e) { return failure(); }
        }
    }

    @JavascriptInterface public String replace(String raw, String revision) {
        synchronized (gate) {
            if (!gate.permits(token)) return failure();
            try { return success(db.replace(raw, Long.parseLong(revision))); } catch (Exception e) { return failure(); }
        }
    }

    @JavascriptInterface public String change(String raw, String revision) {
        synchronized (gate) {
            if (!gate.permits(token)) return failure();
            try { return success(db.change(raw, Long.parseLong(revision))); } catch (Exception e) { return failure(); }
        }
    }
}
