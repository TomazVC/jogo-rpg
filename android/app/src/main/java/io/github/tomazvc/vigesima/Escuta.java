package io.github.tomazvc.vigesima;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/** Espera a volta do login. Só aceita ligações do próprio aparelho, em 127.0.0.1. */
final class Escuta {

    interface Fim {
        void aoTerminar(String consulta, String erro);
    }

    private static final String CAMINHO = "/auth/callback";
    private static final int PRAZO = 10 * 60 * 1000;
    private final ServerSocket servidor;
    private Fim fim;

    Escuta() throws IOException {
        InetAddress local = InetAddress.getByAddress(new byte[] { 127, 0, 0, 1 });
        ServerSocket s;
        try {
            s = new ServerSocket(1455, 5, local);
        } catch (IOException ocupada) {
            s = new ServerSocket(0, 5, local);
        }
        s.setSoTimeout(PRAZO);
        servidor = s;
    }

    int porta() {
        return servidor.getLocalPort();
    }

    void esperar(Fim aoFim) {
        fim = aoFim;
        new Thread(this::atender, "login").start();
    }

    void cancelar() {
        terminar(null, "Login cancelado.");
    }

    private synchronized void terminar(String consulta, String erro) {
        try {
            servidor.close();
        } catch (IOException ignorado) {}
        if (fim == null) return;
        Fim f = fim;
        fim = null;
        f.aoTerminar(consulta, erro);
    }

    private void atender() {
        while (!servidor.isClosed()) {
            try (Socket s = servidor.accept()) {
                String consulta = null;
                try {
                    s.setSoTimeout(5000);
                    BufferedReader leitor = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.US_ASCII));
                    String[] pedido = String.valueOf(leitor.readLine()).split(" ");
                    if (pedido.length == 3 && pedido[0].equals("GET") && pedido[1].startsWith(CAMINHO + "?")) consulta = pedido[1].substring(CAMINHO.length() + 1);
                    for (String linha = leitor.readLine(); linha != null && !linha.isEmpty(); ) linha = leitor.readLine();
                    responder(s, consulta != null);
                } catch (IOException conexaoCaiu) {
                    // A consulta, se chegou, continua valendo.
                }
                if (consulta != null) terminar(consulta, null);
            } catch (IOException fechadoOuPrazo) {
                terminar(null, "O login demorou demais. Tente de novo.");
            }
        }
    }

    private static void responder(Socket s, boolean certo) throws IOException {
        String corpo = certo
            ? "<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>Vigésima</title><body style=\"margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#303455;color:#f5e6d2;font:20px sans-serif\"><h1>Pronto</h1><p><a style=\"display:inline-block;padding:14px 28px;border-radius:8px;background:#bc482d;color:#fff8ea;font-weight:bold;text-decoration:none\" href=\"intent://voltar#Intent;scheme=vigesima;package=io.github.tomazvc.vigesima;end\">Voltar ao jogo</a></p></body></html>"
            : "";
        byte[] bytes = corpo.getBytes(StandardCharsets.UTF_8);
        String cabecalho = "HTTP/1.1 " + (certo ? "200 OK" : "404 Not Found") + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + bytes.length + "\r\nConnection: close\r\n\r\n";
        s.getOutputStream().write(cabecalho.getBytes(StandardCharsets.US_ASCII));
        s.getOutputStream().write(bytes);
        s.getOutputStream().flush();
    }
}
