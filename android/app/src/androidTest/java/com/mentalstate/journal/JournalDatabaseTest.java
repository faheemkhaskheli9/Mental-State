package com.mentalstate.journal;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import android.content.Context;
import org.json.JSONObject;
import org.junit.*;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class JournalDatabaseTest {
    private Context context;
    private JournalDatabase db;
    @Before public void setup(){context=InstrumentationRegistry.getInstrumentation().getTargetContext();context.deleteDatabase("mental-state.db");db=new JournalDatabase(context);}
    @After public void cleanup(){db.close();context.deleteDatabase("mental-state.db");}
    @Test public void persistsAndRejectsStaleWrites() throws Exception {
        assertEquals(0,db.load().getLong("revision"));
        String payload="{\"history\":[{\"correct\":1}],\"custom\":[],\"checkins\":[]}";
        assertEquals(1,db.replace(payload,0).getLong("revision"));
        try { db.replace(payload,0); fail("stale update accepted"); } catch(IllegalStateException expected){}
        db.close();db=new JournalDatabase(context);
        assertEquals(1,db.load().getJSONArray("history").length());
        db.replace("{\"history\":[],\"custom\":[],\"checkins\":[]}",1);
        assertEquals(0,db.load().getJSONArray("history").length());
    }
    @Test public void invalidPayloadDoesNotChangeDatabase() throws Exception {
        try { db.replace("{\"history\":[1],\"custom\":[],\"checkins\":[]}",0); fail("invalid row accepted"); } catch(org.json.JSONException expected){}
        assertEquals(0,db.load().getLong("revision"));
    }
}
