package com.mentalstate.journal;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.*;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Leaving the system file screen without choosing a file must change nothing and keep the journal locked. */
@RunWith(AndroidJUnit4.class)
public class BackupCancelTest {
    private static final int SAVE_BACKUP = 43, OPEN_BACKUP = 44; // As in MainActivity.
    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();

    @Before public void setup() { BackupFiles.markDay(context, "2026-12-07"); }
    @After public void cleanup() { BackupFiles.markDay(context, ""); }

    @Test public void cancelledSaveIsNotReportedAsABackup() {
        returnsLocked(SAVE_BACKUP, Activity.RESULT_CANCELED, null, "Backup not saved.");
    }

    @Test public void cancelledOpenLoadsNothing() {
        returnsLocked(OPEN_BACKUP, Activity.RESULT_CANCELED, null, "No backup file opened.");
    }

    @Test public void aFileFromACancelledScreenIsIgnored() {
        Intent file = new Intent().setData(Uri.parse("content://com.example/backup"));
        returnsLocked(OPEN_BACKUP, Activity.RESULT_CANCELED, file, "No backup file opened.");
    }

    private void returnsLocked(int request, int result, Intent data, String message) {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> {
                activity.onActivityResult(request, result, data);
                View content = activity.findViewById(android.R.id.content);
                assertTrue(message, shows(content, message));
                assertTrue("still locked", shows(content, "Unlock with device security"));
                assertEquals("nothing waiting to be loaded", "", activity.take());
                assertEquals("last backup date unchanged", "2026-12-07", BackupFiles.lastDay(activity));
            });
        }
    }

    private static boolean shows(View view, String text) {
        if (view instanceof TextView && ((TextView)view).getText().toString().startsWith(text)) return true;
        if (!(view instanceof ViewGroup)) return false;
        ViewGroup group = (ViewGroup)view;
        for (int i = 0; i < group.getChildCount(); i++) if (shows(group.getChildAt(i), text)) return true;
        return false;
    }
}
