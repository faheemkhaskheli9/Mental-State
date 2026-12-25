package com.mentalstate.journal;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.util.Base64;
import java.security.KeyStore;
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

    @Test public void invalidPayloadDoesNotChangeDatabase() throws Exception {
        try { db.replace("{\"history\":[1],\"custom\":[],\"checkins\":[]}",0); fail("invalid row accepted"); } catch(org.json.JSONException expected){}
        assertEquals(0,db.load().getLong("revision"));
    }

    @Test public void ciphertextDoesNotExposePayloadAndUsesFreshNonce() throws Exception {
        db.replace(PAYLOAD,0);
        String first = storedPayload();
        assertTrue(first.startsWith("v1:"));
        assertFalse(first.contains("test-secret"));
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
