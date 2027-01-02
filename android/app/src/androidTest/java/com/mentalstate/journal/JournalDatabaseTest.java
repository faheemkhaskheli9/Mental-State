package com.mentalstate.journal;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.os.SystemClock;
import android.util.Base64;
import android.util.Log;
import java.security.KeyStore;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.*;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class JournalDatabaseTest {
    private static final String NAME = "mental-state.db";
    private static final String PAYLOAD = "{\"history\":[{\"correct\":1,\"private\":\"test-secret\"}],\"custom\":[],\"checkins\":[]}";
    private Context context;
    private JournalDatabase db;

    private void deleteKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        store.deleteEntry(JournalCipher.ALIAS);
    }

    @Before public void setup() throws Exception {
        context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        context.deleteDatabase(NAME);
        deleteKey();
        db = new JournalDatabase(context);
    }
    @After public void cleanup() throws Exception {
        db.close();
        context.deleteDatabase(NAME);
        deleteKey();
    }

    private String storedPayload() {
        try (Cursor c = db.getReadableDatabase().rawQuery("SELECT payload FROM journal WHERE id=1", null)) {
            assertTrue(c.moveToFirst());
            return c.getString(0);
        }
    }

    @Test public void persistsAndRejectsStaleWrites() throws Exception {
        assertEquals(0,db.load().getLong("revision"));
        assertEquals(1,db.replace(PAYLOAD,0).getLong("revision"));
        try { db.replace(PAYLOAD,0); fail("stale update accepted"); } catch(IllegalStateException expected){}
        db.close();db=new JournalDatabase(context);
        assertEquals(1,db.load().getJSONArray("history").length());
        db.replace("{\"history\":[],\"custom\":[],\"checkins\":[]}",1);
        assertEquals(0,db.load().getJSONArray("history").length());
    }

    @Test public void storesJournalLargerThanCursorWindow() throws Exception {
        char[] filler = new char[3_000_000];
        java.util.Arrays.fill(filler, 'x');
        String large = "{\"history\":[{\"note\":\"" + new String(filler) + "\"}],\"custom\":[],\"checkins\":[]}";
        assertEquals(1,db.replace(large,0).getLong("revision"));
        assertEquals(filler.length,db.load().getJSONArray("history").getJSONObject(0).getString("note").length());
        assertEquals(2,db.replace(PAYLOAD,1).getLong("revision"));
    }

    // Three sessions and a check-in a day, as the app stores them. The times are in the log of the test report.
    @Test public void tenYearsOfRecordsStayUsable() throws Exception {
        int days = 3650;
        JSONArray history = new JSONArray(), checkins = new JSONArray();
        for (int i = 0; i < days * 3; i++) history.put(new JSONObject()
                .put("record_id", "00000000-0000-4000-8000-" + String.format(java.util.Locale.ROOT, "%012d", i))
                .put("version", 2).put("task_version", 2).put("date", "2026-12-07").put("category", "Deduction")
                .put("difficulty", "medium").put("total", 5).put("scored", 5).put("correct", 4).put("skipped", 0)
                .put("seconds", 61.123456789).put("answer_format", "standard")
                .put("question_ids", new JSONArray("[\"00000001\",\"00000002\",\"00000003\",\"00000004\",\"00000005\"]")));
        for (int i = 0; i < days; i++) checkins.put(new JSONObject()
                .put("date", "day" + i).put("sleep", 7.5).put("mood", 4).put("stress", 2).put("fatigue", 3));
        String journal = new JSONObject().put("history", history).put("custom", new JSONArray()).put("checkins", checkins).toString();
        long start = SystemClock.elapsedRealtime();
        db.replace(journal, 0);
        start = logTime("restore", start);
        int size = db.load().toString().length();
        start = logTime("read " + size + " characters", start);
        addSession("newest", 1);
        logTime("save one session", start);
        JSONObject state = db.load();
        assertEquals(days * 3 + 1, state.getJSONArray("history").length());
        assertEquals(days, state.getJSONArray("checkins").length());
        assertEquals("newest", state.getJSONArray("history").getJSONObject(0).getString("record_id"));
        assertEquals(history.getJSONObject(0).toString(), state.getJSONArray("history").getJSONObject(1).toString());
    }

    private static long logTime(String step, long start) {
        long now = SystemClock.elapsedRealtime();
        Log.i("LargeJournal", step + ": " + (now - start) + " ms");
        return now;
    }

    @Test public void invalidPayloadDoesNotChangeDatabase() throws Exception {
        try { db.replace("{\"history\":[1],\"custom\":[],\"checkins\":[]}",0); fail("invalid row accepted"); } catch(org.json.JSONException expected){}
        assertEquals(0,db.load().getLong("revision"));
    }

    @Test public void ciphertextDoesNotExposePayloadAndUsesFreshNonce() throws Exception {
        db.replace(PAYLOAD,0);
        String first = storedPayload();
        assertTrue(first.startsWith("v1:"));
        assertFalse(first.contains("test-secret"));
        for (String payload : storedRecords().values()) assertFalse(payload.contains("test-secret"));
        db.replace(PAYLOAD,1);
        String second = storedPayload();
        assertNotEquals(first, second);
        assertNotEquals(first.substring(3,19), second.substring(3,19));
        assertEquals("test-secret",db.load().getJSONArray("history").getJSONObject(0).getString("private"));
    }

    @Test public void modifiedCiphertextFailsClosed() throws Exception {
        db.replace(PAYLOAD,0);
        byte[] bytes = Base64.decode(storedPayload().substring(3), Base64.NO_WRAP);
        bytes[bytes.length - 1] ^= 1;
        db.getWritableDatabase().execSQL("UPDATE journal SET payload=? WHERE id=1",
                new Object[]{"v1:" + Base64.encodeToString(bytes, Base64.NO_WRAP)});
        try { db.load(); fail("tampered payload accepted"); } catch(IllegalStateException expected){}
        try { db.replace(PAYLOAD,1); fail("corrupted journal overwritten"); } catch(IllegalStateException expected){}
    }

    @Test public void modifiedRevisionFailsClosed() throws Exception {
        db.replace(PAYLOAD,0);
        db.getWritableDatabase().execSQL("UPDATE journal SET revision=2 WHERE id=1");
        try { db.load(); fail("tampered revision accepted"); } catch(IllegalStateException expected){}
    }

    private java.util.Map<Long,String> storedRecords() {
        java.util.Map<Long,String> rows = new java.util.TreeMap<>();
        try (Cursor c = db.getReadableDatabase().rawQuery("SELECT id,payload FROM records", null)) {
            while (c.moveToNext()) rows.put(c.getLong(0), c.getString(1));
        }
        return rows;
    }

    private void addSession(String name, long revision) throws Exception {
        db.change("{\"remove\":[],\"add\":[{\"kind\":\"history\",\"row\":{\"record_id\":\"" + name + "\"}}]}", revision);
    }

    private void assertLoadFails(String message) throws Exception {
        try { db.load(); fail(message); } catch (IllegalStateException expected) {}
    }

    @Test public void changeWritesOnlyAffectedRecords() throws Exception {
        addSession("a", 0); addSession("b", 1); addSession("c", 2);
        java.util.Map<Long,String> before = storedRecords();
        assertEquals(3, before.size());
        for (String payload : before.values()) {
            assertTrue(payload.startsWith("v1:"));
            assertFalse(payload.contains("record_id"));
        }
        JSONObject state = db.load();
        assertEquals("c", state.getJSONArray("history").getJSONObject(0).getString("record_id"));
        long middle = state.getJSONObject("ids").getJSONArray("history").getLong(1);
        assertEquals(4, db.change("{\"remove\":[" + middle + "],\"add\":[{\"kind\":\"checkins\",\"row\":{\"sleep\":7}}]}", 3).getLong("revision"));
        java.util.Map<Long,String> after = storedRecords();
        assertEquals(3, after.size());
        assertFalse(after.containsKey(middle));
        for (java.util.Map.Entry<Long,String> row : before.entrySet())
            if (row.getKey() != middle) assertEquals(row.getValue(), after.get(row.getKey()));
        state = db.load();
        assertEquals("c", state.getJSONArray("history").getJSONObject(0).getString("record_id"));
        assertEquals("a", state.getJSONArray("history").getJSONObject(1).getString("record_id"));
        assertEquals(7, state.getJSONArray("checkins").getJSONObject(0).getInt("sleep"));
    }

    @Test public void rejectedChangeLeavesJournalUntouched() throws Exception {
        addSession("a", 0);
        java.util.Map<Long,String> before = storedRecords();
        try { addSession("b", 0); fail("stale change accepted"); } catch (IllegalStateException expected) {}
        try { db.change("{\"remove\":[99],\"add\":[]}", 1); fail("missing record removed"); } catch (IllegalStateException expected) {}
        try { db.change("{\"remove\":[1],\"add\":[{\"kind\":\"other\",\"row\":{}}]}", 1); fail("unknown kind accepted"); } catch (IllegalArgumentException expected) {}
        try { db.change("{\"remove\":[1],\"add\":[{\"kind\":\"custom\",\"row\":1}]}", 1); fail("invalid row accepted"); } catch (org.json.JSONException expected) {}
        assertEquals(before, storedRecords());
        assertEquals(1, db.load().getLong("revision"));
    }

    @Test public void alteredSwappedMissingOrOldRecordsFailClosed() throws Exception {
        addSession("a", 0); addSession("b", 1);
        SQLiteDatabase raw = db.getWritableDatabase();
        java.util.Map<Long,String> rows = storedRecords();
        String update = "UPDATE records SET payload=? WHERE id=?";
        byte[] bytes = Base64.decode(rows.get(1L).substring(3), Base64.NO_WRAP);
        bytes[14] ^= 1;
        raw.execSQL(update, new Object[]{"v1:" + Base64.encodeToString(bytes, Base64.NO_WRAP), 1});
        assertLoadFails("altered record accepted");
        raw.execSQL(update, new Object[]{rows.get(2L), 1});
        raw.execSQL(update, new Object[]{rows.get(1L), 2});
        assertLoadFails("swapped records accepted");
        raw.execSQL(update, new Object[]{rows.get(1L), 1});
        raw.execSQL("DELETE FROM records WHERE id=2");
        assertLoadFails("missing record accepted");
        try { addSession("c", 2); fail("damaged journal changed"); } catch (IllegalStateException expected) {}
        raw.execSQL("INSERT INTO records VALUES (2, ?)", new Object[]{rows.get(2L)});
        assertEquals(2, db.load().getJSONArray("history").length());
        // Replace the newest record, which reuses its id, then put the old version back.
        db.change("{\"remove\":[2],\"add\":[{\"kind\":\"history\",\"row\":{\"record_id\":\"b2\"}}]}", 2);
        raw.execSQL(update, new Object[]{rows.get(2L), 2});
        assertLoadFails("old record version accepted");
    }

    @Test public void migratesVersionTwoSnapshotInOrder() throws Exception {
        db.close();
        String snapshot = "{\"history\":[{\"record_id\":\"new\"},{\"record_id\":\"old\"}],\"custom\":[],\"checkins\":[{\"sleep\":7}]}";
        try (SQLiteDatabase legacy = context.openOrCreateDatabase(NAME, Context.MODE_PRIVATE, null)) {
            legacy.execSQL("CREATE TABLE journal (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL)");
            legacy.execSQL("INSERT INTO journal VALUES (1, 5, ?)", new Object[]{JournalCipher.encrypt(snapshot, 5, true)});
            legacy.setVersion(2);
        }
        db = new JournalDatabase(context);
        JSONObject state = db.load();
        assertEquals(5, state.getLong("revision"));
        assertEquals("new", state.getJSONArray("history").getJSONObject(0).getString("record_id"));
        assertEquals("old", state.getJSONArray("history").getJSONObject(1).getString("record_id"));
        assertEquals(7, state.getJSONArray("checkins").getJSONObject(0).getInt("sleep"));
        assertEquals(3, storedRecords().size());
        addSession("next", 5);
        assertEquals(3, db.load().getJSONArray("history").length());
    }

    @Test public void missingKeyDoesNotSilentlyResetJournal() throws Exception {
        db.replace(PAYLOAD,0);
        String original = storedPayload();
        deleteKey();
        try { db.load(); fail("missing key accepted"); } catch(IllegalStateException expected){}
        try { db.replace(PAYLOAD,1); fail("missing key overwritten"); } catch(IllegalStateException expected){}
        assertEquals(original, storedPayload());
    }

    @Test public void migratesVersionOneWithoutLosingDataOrRevision() throws Exception {
        db.close();
        try (SQLiteDatabase legacy = context.openOrCreateDatabase(NAME, Context.MODE_PRIVATE, null)) {
            legacy.execSQL("CREATE TABLE journal (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL)");
            legacy.execSQL("INSERT INTO journal VALUES (1, 7, ?)",new Object[]{PAYLOAD});
            legacy.setVersion(1);
        }
        db = new JournalDatabase(context);
        assertEquals(7, db.load().getLong("revision"));
        assertEquals("test-secret", db.load().getJSONArray("history").getJSONObject(0).getString("private"));
        assertTrue(storedPayload().startsWith("v1:"));
        assertFalse(storedPayload().contains("test-secret"));
        for (String payload : storedRecords().values()) assertFalse(payload.contains("test-secret"));
        assertEquals(8, db.replace(PAYLOAD,7).getLong("revision"));
    }

    @Test public void invalidLegacyPayloadRollsBackUpgrade() throws Exception {
        db.close();
        try (SQLiteDatabase legacy = context.openOrCreateDatabase(NAME, Context.MODE_PRIVATE, null)) {
            legacy.execSQL("CREATE TABLE journal (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL)");
            legacy.execSQL("INSERT INTO journal VALUES (1, 7, 'invalid')");
            legacy.setVersion(1);
        }
        db = new JournalDatabase(context);
        try { db.load(); fail("invalid legacy payload migrated"); } catch(IllegalStateException expected){}
        db.close();
        try (SQLiteDatabase legacy = SQLiteDatabase.openDatabase(context.getDatabasePath(NAME).getPath(), null, SQLiteDatabase.OPEN_READONLY);
             Cursor c = legacy.rawQuery("SELECT payload FROM journal WHERE id=1", null)) {
            assertEquals(1, legacy.getVersion());
            assertTrue(c.moveToFirst());
            assertEquals("invalid", c.getString(0));
        }
    }
}
