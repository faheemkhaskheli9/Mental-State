package com.mentalstate.journal;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import android.content.Context;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class AppGateTest {
    @Test public void oldCapabilitiesCannotUnlockAfterRelock() {
        AppGate gate = new AppGate();
        assertFalse(gate.permits(0));
        long first = gate.unlock();
        assertTrue(gate.permits(first));
        gate.lock();
        assertFalse(gate.permits(first));
        long second = gate.unlock();
        assertFalse(gate.permits(first));
        assertTrue(gate.permits(second));
    }
    @Test public void bridgeRefusesReadsAndWritesAfterLock() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        context.deleteDatabase("mental-state.db");
        JournalDatabase db = new JournalDatabase(context);
        try {
            AppGate gate = new AppGate();
            JournalBridge bridge = new JournalBridge(db, gate, gate.unlock());
            assertTrue(new JSONObject(bridge.load()).getBoolean("ok"));
            gate.lock();
            assertFalse(new JSONObject(bridge.load()).getBoolean("ok"));
            assertFalse(new JSONObject(bridge.replace("{\"history\":[],\"custom\":[],\"checkins\":[]}", "0")).getBoolean("ok"));
            assertFalse(new JSONObject(bridge.change("{\"remove\":[],\"add\":[]}", "0")).getBoolean("ok"));
            gate.unlock();
            assertFalse(new JSONObject(bridge.load()).getBoolean("ok"));
            assertEquals(0, db.load().getLong("revision"));
        } finally { db.close(); context.deleteDatabase("mental-state.db"); }
    }
}
