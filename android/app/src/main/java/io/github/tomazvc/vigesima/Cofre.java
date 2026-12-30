package io.github.tomazvc.vigesima;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Guarda valores cifrados com uma chave que não sai do Android Keystore. */
final class Cofre {

    private static final String APELIDO = "vigesima.cofre";
    private static final String CIFRA = "AES/GCM/NoPadding";
    private final SharedPreferences dados;

    Cofre(Context contexto) {
        dados = contexto.getSharedPreferences("cofre", Context.MODE_PRIVATE);
    }

    private static SecretKey chave() throws Exception {
        KeyStore loja = KeyStore.getInstance("AndroidKeyStore");
        loja.load(null);
        SecretKey existente = (SecretKey) loja.getKey(APELIDO, null);
        if (existente != null) return existente;
        KeyGenerator gerador = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        gerador.init(
            new KeyGenParameterSpec.Builder(APELIDO, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        );
        return gerador.generateKey();
    }

    synchronized String ler(String nome) {
        String guardado = dados.getString(nome, null);
        if (guardado == null) return null;
        try {
            String[] partes = guardado.split(":");
            Cipher cifra = Cipher.getInstance(CIFRA);
            cifra.init(Cipher.DECRYPT_MODE, chave(), new GCMParameterSpec(128, Base64.decode(partes[0], Base64.NO_WRAP)));
            return new String(cifra.doFinal(Base64.decode(partes[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    synchronized void gravar(String nome, String valor) throws Exception {
        if (valor == null) {
            dados.edit().remove(nome).commit();
            return;
        }
        Cipher cifra = Cipher.getInstance(CIFRA);
        cifra.init(Cipher.ENCRYPT_MODE, chave());
        String iv = Base64.encodeToString(cifra.getIV(), Base64.NO_WRAP);
        String texto = Base64.encodeToString(cifra.doFinal(valor.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
        if (!dados.edit().putString(nome, iv + ":" + texto).commit()) throw new java.io.IOException("cofre");
    }
}
