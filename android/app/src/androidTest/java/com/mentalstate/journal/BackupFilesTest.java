package com.mentalstate.journal;
import android.content.ContentResolver;
import android.content.Context;
import android.net.Uri;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import org.junit.*;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class BackupFilesTest {
    private static final String TEXT = "{\"format\":\"mental-state-backup-v1\",\"salt\":\"a\"}";
    private Context context;
    private ContentResolver files;
    private File file;
    private Uri uri;

    @Before public void setup() throws Exception {
        context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        files = context.getContentResolver();
        file = File.createTempFile("backup", ".json", context.getCacheDir());
        uri = Uri.fromFile(file);
    }
    @After public void cleanup() { file.delete(); BackupFiles.markDay(context, ""); }

    @Test public void replacesALongerFileCompletely() throws Exception {
        StringBuilder longer = new StringBuilder(TEXT);
        for (int i = 0; i < 300_000; i++) longer.append(' ');
        BackupFiles.write(files, uri, longer.toString());
        assertEquals(longer.toString(), BackupFiles.read(files, uri));
        BackupFiles.write(files, uri, TEXT);
        assertEquals(TEXT.length(), file.length());
        assertEquals(TEXT, BackupFiles.read(files, uri));
    }

    @Test public void onlyAnEmptyFileCountsAsLeftOver() throws Exception {
        assertTrue(BackupFiles.isEmpty(files, uri));
        BackupFiles.write(files, uri, TEXT);
        assertFalse(BackupFiles.isEmpty(files, uri));
        BackupFiles.discardIfEmpty(files, uri);
        assertEquals(TEXT, BackupFiles.read(files, uri));
    }

    @Test public void refusesOversizedAndMissingFiles() throws Exception {
        try (RandomAccessFile large = new RandomAccessFile(file, "rw")) { large.setLength(BackupFiles.MAX_TEXT + 1L); }
        assertThrows(IOException.class, () -> BackupFiles.read(files, uri));
        assertTrue(file.delete());
        assertThrows(IOException.class, () -> BackupFiles.read(files, uri));
    }

    @Test public void acceptsOnlyEncryptedBackupText() {
        assertTrue(BackupFiles.valid(TEXT));
        assertFalse(BackupFiles.valid(null));
        assertFalse(BackupFiles.valid("{\"history\":[]}"));
    }

    @Test public void remembersTheLastBackupDay() {
        BackupFiles.markDay(context, "2026-12-07");
        BackupFiles.markDay(context, "not a day");
        assertEquals("2026-12-07", BackupFiles.lastDay(context));
        BackupFiles.markDay(context, "");
        assertEquals("", BackupFiles.lastDay(context));
    }
}
