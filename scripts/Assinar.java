import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

/** Assina o APK. Uso: java -cp apksig.jar scripts/Assinar.java chave.p12 senha.txt entrada.apk saida.apk */
class Assinar {

    public static void main(String[] a) throws Exception {
        char[] senha = Files.readString(Path.of(a[1])).trim().toCharArray();
        KeyStore loja = KeyStore.getInstance("PKCS12");
        try (FileInputStream f = new FileInputStream(a[0])) { loja.load(f, senha); }
        PrivateKey chave = (PrivateKey) loja.getKey("vigesima", senha);
        X509Certificate certificado = (X509Certificate) loja.getCertificate("vigesima");
        var quem = new ApkSigner.SignerConfig.Builder("vigesima", chave, List.of(certificado)).build();
        new ApkSigner.Builder(List.of(quem)).setInputApk(new File(a[2])).setOutputApk(new File(a[3])).setMinSdkVersion(26).setAlignmentPreserved(true).build().sign();
        var r = new ApkVerifier.Builder(new File(a[3])).build().verify();
        if (!r.isVerified()) throw new IllegalStateException(r.getErrors().toString());
        System.out.println("Assinado e conferido: " + a[3]);
    }
}
