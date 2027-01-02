package com.mentalstate.journal;
import android.graphics.Rect;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.After;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Gives an ordinary emulator the screen shapes of a foldable phone. The real fold also switches screens, which this cannot show. */
@RunWith(AndroidJUnit4.class)
public class FoldTest {
    @After public void restoreScreen() throws IOException { shell("wm size reset"); }

    // A recreated activity would drop the WebView and with it the unfinished session.
    @Test public void foldingKeepsTheSameActivityAndFillsTheScreen() throws IOException {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            AtomicReference<MainActivity> original = new AtomicReference<>();
            int[] width = new int[1];
            scenario.onActivity(activity -> {
                original.set(activity);
                width[0] = activity.getWindow().getDecorView().getWidth();
            });
            int w = width[0];
            // Folded 10:16, unfolded 1:1, unfolded 4:3, folded again. Android allows at most twice the real size.
            for (int[] size : new int[][] {{w, w * 8 / 5}, {w * 3 / 2, w * 3 / 2}, {w * 3 / 2, w * 9 / 8}, {w, w * 8 / 5}}) {
                resize(scenario, size[0], size[1]);
                scenario.onActivity(activity -> assertSame(original.get(), activity));
            }
        }
    }

    @Test public void lockButtonsCanBeReachedInAShortWindow() throws IOException {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            int[] width = new int[1];
            scenario.onActivity(activity -> width[0] = activity.getWindow().getDecorView().getWidth());
            resize(scenario, width[0], Math.max(200, width[0] / 2));
            scenario.onActivity(activity -> {
                List<Button> buttons = new ArrayList<>();
                collect(activity.findViewById(android.R.id.content), buttons);
                assertEquals(2, buttons.size());
                for (Button button : buttons) {
                    button.requestRectangleOnScreen(new Rect(0, 0, button.getWidth(), button.getHeight()), true);
                    Rect shown = new Rect();
                    assertTrue(button.getText() + " is off the screen", button.getGlobalVisibleRect(shown));
                    assertEquals(button.getText() + " is cut off", button.getHeight(), shown.height());
                }
            });
        }
    }

    private static void collect(View view, List<Button> found) {
        if (view instanceof Button) found.add((Button)view);
        if (!(view instanceof ViewGroup)) return;
        ViewGroup group = (ViewGroup)view;
        for (int i = 0; i < group.getChildCount(); i++) collect(group.getChildAt(i), found);
    }

    private static void resize(ActivityScenario<MainActivity> scenario, int width, int height) throws IOException {
        shell("wm size " + width + "x" + height);
        AtomicBoolean fills = new AtomicBoolean();
        long deadline = SystemClock.uptimeMillis() + 10_000;
        while (!fills.get() && SystemClock.uptimeMillis() < deadline) {
            SystemClock.sleep(100);
            scenario.onActivity(activity -> {
                View decor = activity.getWindow().getDecorView();
                fills.set(decor.getWidth() == width && decor.getHeight() == height && !decor.isLayoutRequested());
            });
        }
        assertTrue("the app does not fill a " + width + "x" + height + " screen", fills.get());
    }

    private static void shell(String command) throws IOException {
        ParcelFileDescriptor output = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(command);
        // Reading to the end waits for the command to finish.
        try (InputStream in = new ParcelFileDescriptor.AutoCloseInputStream(output)) { while (in.read() != -1) { } }
    }
}
