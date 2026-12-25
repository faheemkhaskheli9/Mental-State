package com.mentalstate.journal;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.SecureRandom;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Encrypts the journal manifest with an Android Keystore key, bound to the journal revision,
 * and each record with the key kept inside that manifest, bound to the record id.
 */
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

    private static byte[] aad(int purpose, long number) {
        return ByteBuffer.allocate(12).putInt(purpose).putLong(number).array();
    }

    private static String seal(Cipher cipher, byte[] aad, String plaintext) throws Exception {
        byte[] iv = cipher.getIV();
        if (iv.length != IV_BYTES) throw new IllegalStateException("Invalid encryption nonce");
        cipher.updateAAD(aad);
        byte[] encrypted = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
        return PREFIX + Base64.encodeToString(ByteBuffer.allocate(iv.length + encrypted.length)
                .put(iv).put(encrypted).array(), Base64.NO_WRAP);
    }

    private static String open(SecretKey key, byte[] aad, String envelope) throws Exception {
        if (!envelope.startsWith(PREFIX)) throw new IllegalStateException("Unknown encryption format");
        byte[] bytes = Base64.decode(envelope.substring(PREFIX.length()), Base64.NO_WRAP);
        if (bytes.length < IV_BYTES + TAG_BITS / 8) throw new IllegalStateException("Invalid encrypted journal");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, bytes, 0, IV_BYTES));
        cipher.updateAAD(aad);
        return new String(cipher.doFinal(bytes, IV_BYTES, bytes.length - IV_BYTES), StandardCharsets.UTF_8);
    }

    static String encrypt(String plaintext, long revision, boolean createKey) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            // The Keystore chooses the nonce.
            cipher.init(Cipher.ENCRYPT_MODE, key(createKey));
            return seal(cipher, aad(1, revision), plaintext);
        } catch (Exception e) {
            throw new IllegalStateException("Journal encryption failed", e);
        }
    }

    static String decrypt(String envelope, long revision) {
        try {
            return open(key(false), aad(1, revision), envelope);
        } catch (Exception e) {
            throw new IllegalStateException("Journal decryption failed", e);
        }
    }

    static byte[] newRecordKey() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return key;
    }

    static String encryptRecord(byte[] key, long id, String plaintext) {
        try {
            byte[] iv = new byte[IV_BYTES];
            new SecureRandom().nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(TAG_BITS, iv));
            return seal(cipher, aad(2, id), plaintext);
        } catch (Exception e) {
            throw new IllegalStateException("Record encryption failed", e);
        }
    }

    static String decryptRecord(byte[] key, long id, String envelope) {
        try {
            return open(new SecretKeySpec(key, "AES"), aad(2, id), envelope);
        } catch (Exception e) {
            throw new IllegalStateException("Record decryption failed", e);
        }
    }
}
