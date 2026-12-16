package com.mentalstate.journal;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Encrypts the journal snapshot, binding its revision to the authenticated data. */
final class JournalCipher {
    static final String ALIAS = "mental-state-journal-v1";
    private static final String PREFIX = "v1:";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;

    private static synchronized SecretKey key(boolean create) throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(ALIAS)) {
            return (SecretKey) store.getKey(ALIAS, null);
        }
        if (!create) throw new IllegalStateException("Journal encryption key unavailable");
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build());
        return generator.generateKey();
    }

    private static byte[] aad(long revision) {
        return ByteBuffer.allocate(12).putInt(1).putLong(revision).array();
    }

    static String encrypt(String plaintext, long revision, boolean createKey) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key(createKey));
            byte[] iv = cipher.getIV();
            if (iv.length != IV_BYTES) throw new IllegalStateException("Invalid encryption nonce");
            cipher.updateAAD(aad(revision));
            byte[] encrypted = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            return PREFIX + Base64.encodeToString(ByteBuffer.allocate(iv.length + encrypted.length)
                    .put(iv).put(encrypted).array(), Base64.NO_WRAP);
        } catch (Exception e) {
            throw new IllegalStateException("Journal encryption failed", e);
        }
    }

    static String decrypt(String envelope, long revision) {
        try {
            if (!envelope.startsWith(PREFIX)) throw new IllegalStateException("Unknown encryption format");
            byte[] bytes = Base64.decode(envelope.substring(PREFIX.length()), Base64.NO_WRAP);
            if (bytes.length < IV_BYTES + TAG_BITS / 8) throw new IllegalStateException("Invalid encrypted journal");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(false),
                    new GCMParameterSpec(TAG_BITS, bytes, 0, IV_BYTES));
            cipher.updateAAD(aad(revision));
            return new String(cipher.doFinal(bytes, IV_BYTES, bytes.length - IV_BYTES), StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException("Journal decryption failed", e);
        }
    }
}
