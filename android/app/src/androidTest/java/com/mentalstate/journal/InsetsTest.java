package com.mentalstate.journal;
import android.graphics.Insets;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.filters.SdkSuppress;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
@SdkSuppress(minSdkVersion = 35)
public class InsetsTest {
    @Test public void contentStaysClearOfTheSystemBars() {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            InstrumentationRegistry.getInstrumentation().waitForIdleSync();
            scenario.onActivity(activity -> {
                View decor = activity.getWindow().getDecorView();
                Insets bars = decor.getRootWindowInsets().getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                assertTrue("the emulator should show system bars", bars.top > 0 && bars.bottom > 0);
                View panel = ((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0);
                int pad = (int)(24 * activity.getResources().getDisplayMetrics().density);
                int[] at = new int[2];
                panel.getLocationInWindow(at);
                assertTrue("top", at[1] + panel.getPaddingTop() >= bars.top + pad);
                assertTrue("bottom", at[1] + panel.getHeight() - panel.getPaddingBottom() <= decor.getHeight() - bars.bottom - pad);
            });
        }
    }
}
