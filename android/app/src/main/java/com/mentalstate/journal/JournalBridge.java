package com.mentalstate.journal;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;

final class JournalBridge {
    /** Backup actions that need the activity. They return at once and report on the lock screen. */
    interface Backups {
        void save(String text, String day);
        void open();
        String take();
        String lastDay();
        void markDay(String day);
    }
    private final JournalDatabase db;
    private final AppGate gate;
    private final long token;
    private final Backups backups;
    JournalBridge(JournalDatabase db, AppGate gate, long token, Backups backups) {
        this.db = db; this.gate = gate; this.token = token; this.backups = backups;
    }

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
            try { return success(db.load()); } catch (Exception | OutOfMemoryError e) { return failure(); }
        }
    }

    @JavascriptInterface public String replace(String raw, String revision) {
        synchronized (gate) {
            if (!gate.permits(token)) return failure();
            try { return success(db.replace(raw, Long.parseLong(revision))); } catch (Exception | OutOfMemoryError e) { return failure(); }
        }
    }

    @JavascriptInterface public String change(String raw, String revision) {
        synchronized (gate) {
            if (!gate.permits(token)) return failure();
            try { return success(db.change(raw, Long.parseLong(revision))); } catch (Exception | OutOfMemoryError e) { return failure(); }
        }
    }

    @JavascriptInterface public String saveBackup(String text, String day) {
        synchronized (gate) {
            if (!gate.permits(token) || day == null || !BackupFiles.valid(text)) return failure();
            backups.save(text, day);
            return "{\"ok\":true}";
        }
    }

    @JavascriptInterface public String openBackup() {
        synchronized (gate) {
            if (!gate.permits(token)) return failure();
            backups.open();
            return "{\"ok\":true}";
        }
    }

    @JavascriptInterface public String takeBackup() {
        synchronized (gate) { return gate.permits(token) ? backups.take() : ""; }
    }

    @JavascriptInterface public String lastBackup() {
        synchronized (gate) { return gate.permits(token) ? backups.lastDay() : ""; }
    }

    @JavascriptInterface public void markBackup(String day) {
        synchronized (gate) { if (gate.permits(token) && day != null) backups.markDay(day); }
    }
}
