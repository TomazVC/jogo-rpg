package io.github.tomazvc.vigesima;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "Vigesima")
public class VigesimaPlugin extends Plugin {

    private static final String LOGIN = "https://auth.openai.com/";
    private static final String API = "https://api.openai.com/v1/";
    private static final String VERSOES = "https://github.com/TomazVC/jogo-rpg/releases";
    private Cofre cofre;
    private Escuta escuta;

    @Override
    public void load() {
        cofre = new Cofre(getContext());
    }

    @PluginMethod
    public void ler(PluginCall call) {
        call.resolve(new JSObject().put("valor", cofre.ler(call.getString("nome"))));
    }

    @PluginMethod
    public void gravar(PluginCall call) {
        try {
            cofre.gravar(call.getString("nome"), call.getString("valor"));
            call.resolve();
        } catch (Exception e) {
            call.reject("Não consegui guardar a conta neste celular.");
        }
    }

    @PluginMethod
    public synchronized void escutar(PluginCall call) {
        if (escuta != null) escuta.cancelar();
        try {
            escuta = new Escuta();
            call.resolve(new JSObject().put("porta", escuta.porta()));
        } catch (IOException e) {
            call.reject("Não consegui preparar o login neste celular.");
        }
    }

    @PluginMethod
    public synchronized void entrar(PluginCall call) {
        String url = call.getString("url", "");
        if (escuta == null || !url.startsWith(LOGIN)) {
            call.reject("Login inválido.");
            return;
        }
        Intent servico = new Intent(getContext(), EsperaLogin.class);
        escuta.esperar((consulta, erro) -> {
            getContext().stopService(servico);
            if (erro != null) {
                call.reject(erro);
                return;
            }
            Intent voltar = new Intent(getContext(), MainActivity.class);
            voltar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            getContext().startActivity(voltar);
            call.resolve(new JSObject().put("consulta", consulta));
        });
        getActivity().runOnUiThread(() -> {
            try {
                ContextCompat.startForegroundService(getContext(), servico);
            } catch (RuntimeException semServico) {
                // O login funciona sem ele, só depende de o sistema não pausar o jogo.
            }
            try {
                new CustomTabsIntent.Builder().build().launchUrl(getActivity(), Uri.parse(url));
            } catch (RuntimeException semNavegador) {
                cancelarEscuta();
            }
        });
    }

    private synchronized void cancelarEscuta() {
        if (escuta != null) escuta.cancelar();
        escuta = null;
    }

    @PluginMethod
    public void cancelar(PluginCall call) {
        cancelarEscuta();
        call.resolve();
    }

    @PluginMethod
    public void pedir(PluginCall call) {
        String url = call.getString("url", ""), corpo = call.getString("corpo");
        if (!url.startsWith(LOGIN)) {
            call.reject("Endereço não permitido.");
            return;
        }
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(30000);
                c.setReadTimeout(30000);
                c.setInstanceFollowRedirects(false);
                if (corpo != null) {
                    c.setDoOutput(true);
                    c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
                    c.getOutputStream().write(corpo.getBytes(StandardCharsets.UTF_8));
                }
                int status = c.getResponseCode();
                String texto = tudo(status < 400 ? c.getInputStream() : c.getErrorStream());
                call.resolve(new JSObject().put("status", status).put("texto", texto));
            } catch (IOException e) {
                call.reject("Sem conexão com a OpenAI. Confira sua internet e tente de novo.");
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    private void mandar(String id, JSObject parte) {
        notifyListeners("parte", parte.put("id", id));
    }

    /** API da OpenAI: devolve as linhas da resposta assim que chegam. */
    @PluginMethod
    public void buscar(PluginCall call) {
        String id = call.getString("id"), url = call.getString("url", ""), metodo = call.getString("metodo", "GET"), corpo = call.getString("corpo");
        JSObject cabecalhos = call.getObject("cabecalhos", new JSObject());
        if (!url.startsWith(API)) {
            call.reject("Endereço não permitido.");
            return;
        }
        call.resolve();
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(30000);
                c.setReadTimeout(180000);
                c.setInstanceFollowRedirects(false);
                c.setRequestMethod(metodo);
                // Sem compressão, cada trecho da narração chega na hora em que é escrito.
                c.setRequestProperty("Accept-Encoding", "identity");
                for (Iterator<String> nomes = cabecalhos.keys(); nomes.hasNext(); ) {
                    String nome = nomes.next();
                    c.setRequestProperty(nome, cabecalhos.getString(nome));
                }
                if (corpo != null) {
                    c.setDoOutput(true);
                    c.getOutputStream().write(corpo.getBytes(StandardCharsets.UTF_8));
                }
                int status = c.getResponseCode();
                String tipo = c.getContentType();
                mandar(id, new JSObject().put("status", status).put("tipo", tipo == null ? "" : tipo));
                InputStream entrada = status < 400 ? c.getInputStream() : c.getErrorStream();
                if (entrada != null) {
                    BufferedReader leitor = new BufferedReader(new InputStreamReader(entrada, StandardCharsets.UTF_8));
                    StringBuilder parte = new StringBuilder();
                    for (String linha; (linha = leitor.readLine()) != null; ) {
                        parte.append(linha).append('\n');
                        // Uma linha vazia fecha um evento.
                        if (linha.isEmpty() || parte.length() > 65536) {
                            mandar(id, new JSObject().put("texto", parte.toString()));
                            parte.setLength(0);
                        }
                    }
                    if (parte.length() > 0) mandar(id, new JSObject().put("texto", parte.toString()));
                }
                mandar(id, new JSObject().put("fim", true));
            } catch (IOException | RuntimeException e) {
                mandar(id, new JSObject().put("erro", "Sem conexão com a OpenAI."));
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    /** A versão mais nova é a que o GitHub marca como atual: o endereço dela aponta para a etiqueta. */
    private static String publicada() throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(VERSOES + "/latest").openConnection();
        try {
            c.setRequestMethod("HEAD");
            c.setConnectTimeout(20000);
            c.setReadTimeout(20000);
            c.setInstanceFollowRedirects(false);
            Matcher m = Pattern.compile("/tag/v(\\d+\\.\\d+\\.\\d+)$").matcher(String.valueOf(c.getHeaderField("Location")));
            if (!m.find()) throw new IOException("sem versão");
            return m.group(1);
        } finally {
            c.disconnect();
        }
    }

    @PluginMethod
    public void versoes(PluginCall call) {
        new Thread(() -> {
            try {
                String atual = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0).versionName;
                call.resolve(new JSObject().put("atual", atual).put("publicada", publicada()));
            } catch (Exception e) {
                call.reject("Não consegui procurar atualizações. Confira sua internet.");
            }
        }).start();
    }

    @PluginMethod
    public void atualizar(PluginCall call) {
        if (getContext().getPackageManager().canRequestPackageInstalls()) {
            baixarVersao(call);
            return;
        }
        Intent permitir = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
        startActivityForResult(call, permitir, "instalacaoPermitida");
    }

    @ActivityCallback
    private void instalacaoPermitida(PluginCall call, ActivityResult r) {
        if (call == null) return;
        if (getContext().getPackageManager().canRequestPackageInstalls()) baixarVersao(call);
        else call.reject("Para atualizar por aqui, permita que o Vigésima instale aplicativos e toque em Atualizar de novo.");
    }

    private void baixarVersao(PluginCall call) {
        String id = call.getString("id");
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(VERSOES + "/download/v" + publicada() + "/Vigesima-Android.apk").openConnection();
                c.setConnectTimeout(30000);
                c.setReadTimeout(60000);
                c.setRequestProperty("Accept-Encoding", "identity");
                long total = c.getContentLengthLong(), lido = 0;
                if (c.getResponseCode() != 200 || total <= 0) throw new IOException("sem arquivo");
                File pasta = new File(getContext().getCacheDir(), "atualizacao");
                pasta.mkdirs();
                File apk = new File(pasta, "Vigesima.apk");
                try (InputStream entrada = c.getInputStream(); OutputStream saida = new FileOutputStream(apk)) {
                    byte[] parte = new byte[65536];
                    for (int n, avisado = -1; (n = entrada.read(parte)) > 0; ) {
                        saida.write(parte, 0, n);
                        lido += n;
                        int agora = (int) (lido * 100 / total);
                        if (agora > avisado) mandar(id, new JSObject().put("texto", String.valueOf(avisado = agora)));
                    }
                }
                if (lido != total) throw new IOException("incompleto");
                // O Android só aceita o arquivo se a assinatura for a mesma do jogo instalado.
                Uri endereco = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                getActivity().startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(endereco, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                call.resolve();
            } catch (IOException | RuntimeException e) {
                call.reject("Não consegui baixar a atualização. Confira sua internet e tente de novo.");
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    private static String tudo(InputStream entrada) throws IOException {
        if (entrada == null) return "";
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        byte[] parte = new byte[8192];
        for (int n; (n = entrada.read(parte)) > 0; ) saida.write(parte, 0, n);
        return saida.toString("UTF-8");
    }

    @PluginMethod
    public void salvarArquivo(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, call.getString("nome"));
        startActivityForResult(call, i, "arquivoEscolhido");
    }

    @ActivityCallback
    private void arquivoEscolhido(PluginCall call, ActivityResult r) {
        if (call == null) return;
        Uri destino = r.getResultCode() == Activity.RESULT_OK && r.getData() != null ? r.getData().getData() : null;
        if (destino == null) {
            call.resolve(new JSObject().put("salvo", false));
            return;
        }
        try (OutputStream o = getContext().getContentResolver().openOutputStream(destino)) {
            o.write(call.getString("texto", "").getBytes(StandardCharsets.UTF_8));
            call.resolve(new JSObject().put("salvo", true));
        } catch (IOException | RuntimeException e) {
            call.reject("Não consegui salvar o arquivo.");
        }
    }
}
