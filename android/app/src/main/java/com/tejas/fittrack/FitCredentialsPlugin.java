package com.tejas.fittrack;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import static java.nio.charset.StandardCharsets.UTF_8;

@CapacitorPlugin(name = "FitCredentials")
public class FitCredentialsPlugin extends Plugin {
    private static final String NAME = "fittrack.credentials";

    private SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(NAME)) return (SecretKey) store.getKey(NAME, null);
        KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(NAME,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
        return generator.generateKey();
    }

    @PluginMethod
    public void save(PluginCall call) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key());
            byte[] data = cipher.doFinal(call.getString("value").getBytes(UTF_8));
            boolean saved = getContext().getSharedPreferences(NAME, 0).edit()
                .putString("iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP))
                .putString("data", Base64.encodeToString(data, Base64.NO_WRAP)).commit();
            if (saved) call.resolve();
            else call.reject("Storage unavailable");
        } catch (Exception e) {
            call.reject("Cannot save credentials");
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        try {
            android.content.SharedPreferences prefs = getContext().getSharedPreferences(NAME, 0);
            if (!prefs.contains("data")) { call.resolve(new JSObject()); return; }
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            byte[] iv = Base64.decode(prefs.getString("iv", ""), Base64.NO_WRAP);
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, iv));
            byte[] data = Base64.decode(prefs.getString("data", ""), Base64.NO_WRAP);
            call.resolve(new JSObject().put("value", new String(cipher.doFinal(data), UTF_8)));
        } catch (Exception e) {
            call.reject("Cannot read credentials");
        }
    }
}
