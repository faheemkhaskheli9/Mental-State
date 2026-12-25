package com.mentalstate.journal;

import android.content.Context;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.DatabaseUtils;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONException;

/**
 * Each record is one encrypted row, so saving one record does not rewrite the others.
 * The single journal row holds a manifest encrypted by the Android Keystore: the key for
 * the records, and a digest that exposes any added, removed, swapped or restored row.
 */
final class JournalDatabase extends SQLiteOpenHelper {
    private static final int VERSION = 3;
    private static final int CHUNK = 250_000;
    private static final String[] KINDS = {"history","custom","checkins"};
    private static final String CHANGED = "Journal changed. Refresh before retrying.";
    JournalDatabase(Context context) { super(context, "mental-state.db", null, VERSION); }

    @Override public void onConfigure(SQLiteDatabase db) {
        super.onConfigure(db);
        // Best-effort removal of obsolete SQLite page content, not forensic erasure.
        // This PRAGMA returns a row, which execSQL rejects on some Android versions.
        try (Cursor cursor = db.rawQuery("PRAGMA secure_delete=ON", null)) { cursor.moveToFirst(); }
    }

    private static void createRecords(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE records (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)");
    }

    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE journal (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL)");
        createRecords(db);
        db.execSQL("INSERT INTO journal VALUES (1, 0, ?)",
                new Object[]{JournalCipher.encrypt(manifest(db, JournalCipher.newRecordKey()), 0, true)});
    }

    @Override public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        if (oldVersion < 1 || oldVersion > 2 || newVersion != VERSION)
            throw new IllegalStateException("Unsupported database upgrade");
        // SQLiteOpenHelper wraps the migration and version change in a transaction.
        // Version 1 stored one plaintext snapshot, version 2 one encrypted snapshot.
        long revision = revision(db);
        String stored = text(db, "journal WHERE id=1");
        String plaintext = oldVersion == 1 ? stored : JournalCipher.decrypt(stored, revision);
        try {
            JSONObject state = recognized(new JSONObject(plaintext));
            createRecords(db);
            byte[] key = JournalCipher.newRecordKey();
            insertAll(db, key, state);
            seal(db, key, revision, revision, oldVersion == 1);
        } catch (JSONException e) {
            throw new IllegalStateException("Legacy journal invalid; migration aborted", e);
        }
    }

    /** Copies only recognized collections of objects; arbitrary bridge input is rejected. */
    private static JSONObject recognized(JSONObject input) throws JSONException {
        JSONObject state = new JSONObject();
        for (String kind : KINDS) {
            JSONArray rows = input.getJSONArray(kind);
            for (int i=0; i<rows.length(); i++) rows.getJSONObject(i);
            state.put(kind, rows);
        }
        return state;
    }

    private static long revision(SQLiteDatabase db) {
        try (Cursor cursor = db.query("journal", new String[]{"revision"}, "id=1", null, null, null, null)) {
            if (!cursor.moveToFirst()) throw new IllegalStateException("Journal missing");
            return cursor.getLong(0);
        }
    }

    // A row larger than CursorWindow (about 2 MB) cannot be read at once, so read it in parts.
    private static String text(SQLiteDatabase db, String source) {
        StringBuilder text = new StringBuilder();
        for (long start = 1; ; start += CHUNK) {
            try (Cursor cursor = db.rawQuery("SELECT substr(payload," + start + "," + CHUNK + ") FROM " + source, null)) {
                if (!cursor.moveToFirst()) throw new IllegalStateException("Journal missing");
                String part = cursor.getString(0);
                if (part.isEmpty()) return text.toString();
                text.append(part);
            }
        }
    }

    // The last 24 Base64 characters hold the whole authentication tag of a record.
    private static String digest(SQLiteDatabase db) {
        try (Cursor cursor = db.rawQuery("SELECT id, substr(payload,-24) FROM records ORDER BY id", null)) {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            while (cursor.moveToNext())
                digest.update((cursor.getLong(0) + ":" + cursor.getString(1) + "\n").getBytes(StandardCharsets.UTF_8));
            return Base64.encodeToString(digest.digest(), Base64.NO_WRAP);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Journal digest unavailable", e);
        }
    }

    private static String manifest(SQLiteDatabase db, byte[] key) {
        try {
            return new JSONObject().put("key", Base64.encodeToString(key, Base64.NO_WRAP))
                    .put("digest", digest(db)).toString();
        } catch (JSONException e) {
            throw new IllegalStateException("Journal manifest failed", e);
        }
    }

    /** Returns the record key once the manifest and the set of stored records are verified. */
    private static byte[] open(SQLiteDatabase db, long revision) throws JSONException {
        JSONObject manifest = new JSONObject(JournalCipher.decrypt(text(db, "journal WHERE id=1"), revision));
        if (!manifest.getString("digest").equals(digest(db)))
            throw new IllegalStateException("Journal records do not match the journal");
        return Base64.decode(manifest.getString("key"), Base64.NO_WRAP);
    }

    private static void seal(SQLiteDatabase db, byte[] key, long expected, long next, boolean createKey) {
        ContentValues values = new ContentValues();
        values.put("revision", next);
        values.put("payload", JournalCipher.encrypt(manifest(db, key), next, createKey));
        if (db.update("journal", values, "id=1 AND revision=?", new String[]{Long.toString(expected)}) != 1)
            throw new IllegalStateException(CHANGED);
    }

    // Higher ids are newer and are listed first.
    private static long insert(SQLiteDatabase db, byte[] key, String kind, JSONObject row) throws JSONException {
        long id = Math.addExact(DatabaseUtils.longForQuery(db, "SELECT COALESCE(MAX(id),0) FROM records", null), 1);
        ContentValues values = new ContentValues();
        values.put("id", id);
        values.put("payload", JournalCipher.encryptRecord(key, id,
                new JSONObject().put("kind", kind).put("row", row).toString()));
        db.insertOrThrow("records", null, values);
        return id;
    }

    private static void insertAll(SQLiteDatabase db, byte[] key, JSONObject state) throws JSONException {
        for (String kind : KINDS) {
            JSONArray rows = state.getJSONArray(kind);
            for (int i=rows.length()-1; i>=0; i--) insert(db, key, kind, rows.getJSONObject(i));
        }
    }

    /** The journal, plus "ids": the storage id of every row, in the same order as the rows. */
    private static JSONObject read(SQLiteDatabase db) throws JSONException {
        long revision = revision(db);
        byte[] key = open(db, revision);
        JSONObject state = new JSONObject(), ids = new JSONObject();
        for (String kind : KINDS) { state.put(kind, new JSONArray()); ids.put(kind, new JSONArray()); }
        try (Cursor cursor = db.rawQuery("SELECT id, CASE WHEN length(payload)<=" + CHUNK
                + " THEN payload END FROM records ORDER BY id DESC", null)) {
            while (cursor.moveToNext()) {
                long id = cursor.getLong(0);
                String payload = cursor.isNull(1) ? text(db, "records WHERE id=" + id) : cursor.getString(1);
                JSONObject record = new JSONObject(JournalCipher.decryptRecord(key, id, payload));
                String kind = record.getString("kind");
                state.getJSONArray(kind).put(record.getJSONObject("row"));
                ids.getJSONArray(kind).put(id);
            }
        }
        return state.put("ids", ids).put("revision", revision);
    }

    synchronized JSONObject load() throws JSONException { return read(getReadableDatabase()); }

    /** Replaces the whole journal and its record key. Used to restore a backup and to erase. */
    synchronized JSONObject replace(String raw, long expected) throws JSONException {
        JSONObject input = recognized(new JSONObject(raw));
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            // A damaged journal must not be overwritten, so read all of it first.
            if (read(db).getLong("revision") != expected) throw new IllegalStateException(CHANGED);
            byte[] key = JournalCipher.newRecordKey();
            db.delete("records", null, null);
            insertAll(db, key, input);
            seal(db, key, expected, Math.addExact(expected, 1), false);
            JSONObject state = read(db);
            db.setTransactionSuccessful();
            return state;
        } finally { db.endTransaction(); }
    }

    /** Applies {"remove":[id],"add":[{"kind":..,"row":{..}}]} without touching any other record. */
    synchronized JSONObject change(String raw, long expected) throws JSONException {
        JSONObject input = new JSONObject(raw);
        JSONArray remove = input.getJSONArray("remove"), add = input.getJSONArray("add");
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            if (revision(db) != expected) throw new IllegalStateException(CHANGED);
            byte[] key = open(db, expected);
            for (int i=0; i<remove.length(); i++)
                if (db.delete("records", "id=?", new String[]{Long.toString(remove.getLong(i))}) != 1)
                    throw new IllegalStateException(CHANGED);
            for (int i=0; i<add.length(); i++) {
                JSONObject item = add.getJSONObject(i);
                String kind = item.getString("kind");
                if (!java.util.Arrays.asList(KINDS).contains(kind))
                    throw new IllegalArgumentException("Unknown record kind");
                insert(db, key, kind, item.getJSONObject("row"));
            }
            long next = Math.addExact(expected, 1);
            seal(db, key, expected, next, false);
            db.setTransactionSuccessful();
            return new JSONObject().put("revision", next);
        } finally { db.endTransaction(); }
    }
}
