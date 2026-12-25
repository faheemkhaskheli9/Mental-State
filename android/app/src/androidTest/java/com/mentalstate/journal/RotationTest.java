package com.mentalstate.journal;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class RotationTest {
    // A recreated activity would drop the WebView and with it the unfinished session.
    @Test public void rotationKeepsTheSameActivity() {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            AtomicReference<MainActivity> original = new AtomicReference<>();
            rotate(scenario, original, ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE, Configuration.ORIENTATION_LANDSCAPE);
            rotate(scenario, original, ActivityInfo.SCREEN_ORIENTATION_PORTRAIT, Configuration.ORIENTATION_PORTRAIT);
        }
    }

    private void rotate(ActivityScenario<MainActivity> scenario, AtomicReference<MainActivity> original, int request, int expected) {
        scenario.onActivity(activity -> {
            original.compareAndSet(null, activity);
            activity.setRequestedOrientation(request);
        });
        AtomicBoolean rotated = new AtomicBoolean();
        long deadline = SystemClock.uptimeMillis() + 10_000;
        while (!rotated.get() && SystemClock.uptimeMillis() < deadline) {
            SystemClock.sleep(100);
            scenario.onActivity(activity -> {
                assertSame(original.get(), activity);
                rotated.set(activity.getResources().getConfiguration().orientation == expected);
            });
        }
        assertTrue("device did not rotate", rotated.get());
    }
}
