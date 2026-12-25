package com.mentalstate.journal;

import android.content.Context;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONException;

final class JournalDatabase extends SQLiteOpenHelper {
    private static final String TABLE = "journal";
    private static final int CHUNK = 250_000;
    private static final String EMPTY = "{\"history\":[],\"custom\":[],\"checkins\":[]}";
    JournalDatabase(Context context) { super(context, "mental-state.db", null, 2); }

    @Override public void onConfigure(SQLiteDatabase db) {
        super.onConfigure(db);
        // Best-effort removal of obsolete SQLite page content, not forensic erasure.
        // This PRAGMA returns a row, which execSQL rejects on some Android versions.
        try (Cursor cursor = db.rawQuery("PRAGMA secure_delete=ON", null)) { cursor.moveToFirst(); }
    }

    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE journal (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL)");
        db.execSQL("INSERT INTO journal VALUES (1, 0, ?)",
                new Object[]{JournalCipher.encrypt(EMPTY, 0, true)});
    }

    @Override public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        if (oldVersion != 1 || newVersion != 2)
            throw new IllegalStateException("Unsupported database upgrade");
        // SQLiteOpenHelper wraps the migration and version change in a transaction.
        long revision = revision(db);
        String plaintext = payload(db);
        try {
            JSONObject state = new JSONObject(plaintext);
            for (String key : new String[]{"history","custom","checkins"}) state.getJSONArray(key);
        } catch (JSONException e) {
            throw new IllegalStateException("Legacy journal invalid; migration aborted", e);
        }
        ContentValues values = new ContentValues();
        values.put("payload", JournalCipher.encrypt(plaintext, revision, true));
        if (db.update(TABLE, values, "id=1 AND revision=?", new String[]{Long.toString(revision)}) != 1)
            throw new IllegalStateException("Journal migration failed");
    }

    private static long revision(SQLiteDatabase db) {
        try (Cursor cursor = db.query(TABLE, new String[]{"revision"}, "id=1", null, null, null, null)) {
            if (!cursor.moveToFirst()) throw new IllegalStateException("Journal missing");
            return cursor.getLong(0);
        }
    }

    // A row larger than CursorWindow (about 2 MB) cannot be read at once, so read it in parts.
    private static String payload(SQLiteDatabase db) {
        StringBuilder text = new StringBuilder();
        for (long start = 1; ; start += CHUNK) {
            try (Cursor cursor = db.rawQuery("SELECT substr(payload," + start + "," + CHUNK + ") FROM journal WHERE id=1", null)) {
                if (!cursor.moveToFirst()) throw new IllegalStateException("Journal missing");
                String part = cursor.getString(0);
                if (part.isEmpty()) return text.toString();
                text.append(part);
            }
        }
    }

    private JSONObject read(SQLiteDatabase db) throws JSONException {
        long revision = revision(db);
        JSONObject state = new JSONObject(JournalCipher.decrypt(payload(db), revision));
        state.put("revision", revision);
        return state;
    }

    synchronized JSONObject load() throws JSONException { return read(getReadableDatabase()); }

    synchronized JSONObject replace(String raw, long expected) throws JSONException {
        // Only recognized collections are stored; arbitrary bridge input is rejected.
        JSONObject input = new JSONObject(raw);
        JSONObject payload = new JSONObject();
        for (String key : new String[]{"history","custom","checkins"}) {
            JSONArray rows = input.getJSONArray(key);
            for (int i=0; i<rows.length(); i++) rows.getJSONObject(i);
            payload.put(key,rows);
        }
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            long revision = read(db).getLong("revision");
            if (expected != revision) throw new IllegalStateException("Journal changed. Refresh before retrying.");
            long nextRevision = Math.addExact(revision, 1);
            ContentValues values = new ContentValues();
            values.put("revision", nextRevision);
            values.put("payload", JournalCipher.encrypt(payload.toString(), nextRevision, false));
            if (db.update(TABLE,values,"id=1 AND revision=?",new String[]{Long.toString(expected)}) != 1)
                throw new IllegalStateException("Journal changed. Refresh before retrying.");
            JSONObject state = read(db);
            db.setTransactionSuccessful();
            return state;
        } finally { db.endTransaction(); }
    }
}
