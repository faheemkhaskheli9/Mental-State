package com.mentalstate.journal;
import android.content.ContentResolver;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.DocumentsContract;
import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Reads and writes backup text that the page has already encrypted. */
final class BackupFiles {
    // Same bound as MAX_BACKUP_TEXT in backup.mjs.
    static final int MAX_TEXT = (32 * 1024 * 1024 + 16 + 2) / 3 * 4 + 512;
    private static final String PREFIX = "{\"format\":\"mental-state-backup-v1\",";
    private static final String LAST_DAY = "last_day";
    private BackupFiles() {}

    static boolean valid(String text) {
        return text != null && text.length() <= MAX_TEXT && text.startsWith(PREFIX);
    }

    static void write(ContentResolver files, Uri uri, String text) throws IOException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        // Truncate, because the user may have chosen to replace a longer file.
        try (OutputStream out = files.openOutputStream(uri, "wt")) {
            if (out == null) throw new FileNotFoundException();
            out.write(bytes);
        }
        if (!read(files, uri).equals(text)) throw new IOException("Backup file differs after writing");
    }

    static String read(ContentResolver files, Uri uri) throws IOException {
        try (InputStream in = files.openInputStream(uri)) {
            if (in == null) throw new FileNotFoundException();
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            for (int n; (n = in.read(buffer)) != -1;) {
                if (bytes.size() + n > MAX_TEXT) throw new IOException("Backup file is too large");
                bytes.write(buffer, 0, n);
            }
            return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    static boolean isEmpty(ContentResolver files, Uri uri) throws IOException {
        try (InputStream in = files.openInputStream(uri)) { return in != null && in.read() == -1; }
    }

    /** Removes the file left by an unfinished save. The user may have picked an existing file, so content is never deleted. */
    static void discardIfEmpty(ContentResolver files, Uri uri) {
        try { if (isEmpty(files, uri)) DocumentsContract.deleteDocument(files, uri); }
        catch (Exception ignored) { /* An empty file is harmless. */ }
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("backup", Context.MODE_PRIVATE);
    }
    static String lastDay(Context context) { return preferences(context).getString(LAST_DAY, ""); }
    static void markDay(Context context, String day) {
        if (day.isEmpty()) preferences(context).edit().remove(LAST_DAY).apply();
        else if (day.matches("\\d{4}-\\d{2}-\\d{2}")) preferences(context).edit().putString(LAST_DAY, day).apply();
    }
}
