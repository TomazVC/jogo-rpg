package io.github.tomazvc.vigesima;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;

@CapacitorPlugin(name = "Vigesima")
public class VigesimaPlugin extends Plugin {

    private static final String LOGIN = "https://auth.openai.com/";
    private static final String API = "https://api.openai.com/v1/";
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
