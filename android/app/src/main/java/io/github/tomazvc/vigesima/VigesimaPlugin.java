package io.github.tomazvc.vigesima;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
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
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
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

    private final ExecutorService copias = Executors.newSingleThreadExecutor();

    /** Um arquivo por campanha em Documentos/Vigesima, sem pedir permissão. Antes do Android 10, fica na pasta do jogo. */
    @PluginMethod
    public void guardarCopia(PluginCall call) {
        String nome = call.getString("nome", ""), texto = call.getString("texto");
        if (!nome.matches("[a-z0-9-]{1,90}\\.json")) {
            call.reject("Nome inválido.");
            return;
        }
        copias.execute(() -> {
            try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                    File destino = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS), nome);
                    if (texto == null) destino.delete();
                    else try (OutputStream o = new FileOutputStream(destino)) { o.write(texto.getBytes(StandardCharsets.UTF_8)); }
                } else copiaCompartilhada(nome, texto);
                call.resolve();
            } catch (IOException | RuntimeException e) {
                call.reject("Não consegui guardar a cópia.");
            }
        });
    }

    private void copiaCompartilhada(String nome, String texto) throws IOException {
        ContentResolver r = getContext().getContentResolver();
        Uri arquivos = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        String pasta = Environment.DIRECTORY_DOCUMENTS + "/Vigesima/";
        Uri destino = null;
        try (Cursor c = r.query(arquivos, new String[] { MediaStore.MediaColumns._ID }, MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[] { pasta, nome }, null)) {
            if (c != null && c.moveToFirst()) destino = ContentUris.withAppendedId(arquivos, c.getLong(0));
        }
        if (texto == null) {
            if (destino != null) r.delete(destino, null, null);
            return;
        }
        if (destino == null) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, pasta);
            destino = r.insert(arquivos, v);
        }
        if (destino == null) throw new IOException("sem destino");
        try (OutputStream o = r.openOutputStream(destino, "wt")) {
            if (o == null) throw new IOException("sem destino");
            o.write(texto.getBytes(StandardCharsets.UTF_8));
        }
    }

    @PluginMethod
    public void compartilhar(PluginCall call) {
        try {
            File pasta = new File(getContext().getCacheDir(), "enviar");
            pasta.mkdirs();
            File arquivo = new File(pasta, new File(call.getString("nome", "campanha.json")).getName());
            try (OutputStream o = new FileOutputStream(arquivo)) {
                o.write(call.getString("texto", "").getBytes(StandardCharsets.UTF_8));
            }
            Uri endereco = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", arquivo);
            Intent i = new Intent(Intent.ACTION_SEND).setType("application/json").putExtra(Intent.EXTRA_STREAM, endereco).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri(arquivo.getName(), endereco));
            getActivity().startActivity(Intent.createChooser(i, "Enviar campanha"));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("Não consegui enviar a campanha.");
        }
    }

    private static final String SEM_VOZ = "Este celular não tem uma voz em português. Instale uma em Configurações, Conversão de texto em voz.";
    private TextToSpeech voz;
    private boolean vozPronta;
    private final Map<String, PluginCall> falas = new ConcurrentHashMap<>();

    @PluginMethod
    public synchronized void falar(PluginCall call) {
        if (vozPronta) {
            dizer(call);
            return;
        }
        if (voz != null) voz.shutdown();
        voz = new TextToSpeech(getContext(), (estado) -> {
            synchronized (this) {
                if (estado != TextToSpeech.SUCCESS || voz == null || voz.setLanguage(new Locale("pt", "BR")) < TextToSpeech.LANG_AVAILABLE) {
                    call.reject(SEM_VOZ);
                    return;
                }
                voz.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) { terminar(id, null); }
                    @Override public void onStop(String id, boolean interrompida) { terminar(id, null); }
                    @Override public void onError(String id) { terminar(id, "A voz do celular falhou. Tente de novo."); }
                });
                vozPronta = true;
                dizer(call);
            }
        });
    }

    private void dizer(PluginCall call) {
        String id = call.getCallbackId();
        falas.put(id, call);
        voz.setSpeechRate(call.getFloat("ritmo", 1f));
        if (voz.speak(call.getString("texto", ""), TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) terminar(id, SEM_VOZ);
    }

    private void terminar(String id, String erro) {
        PluginCall call = falas.remove(id);
        if (call == null) return;
        if (erro == null) call.resolve();
        else call.reject(erro);
    }

    @PluginMethod
    public synchronized void calar(PluginCall call) {
        if (vozPronta) voz.stop();
        for (String id : falas.keySet()) terminar(id, null);
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (voz != null) voz.shutdown();
    }
}
