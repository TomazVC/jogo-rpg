import { useState } from 'react'
import { ArrowLeft, Trash2, Upload } from 'lucide-react'
import type { Campanha } from '../tipos'
import { type Conexao, MODELOS, type Provedor } from '../ia/conexao'
import { testarChave } from '../ia/cliente'
import { livros as loja } from '../motor/armazem'
import { type Livro, lerLivro } from '../motor/livro'
import { novoId } from '../motor/regras'
import { Confirmar, lerArquivo, mensagemDe } from '../ui/pecas'

export async function importarLivro(tipo: Livro['tipo'], livros: Livro[]): Promise<Livro | null> {
  const f = await lerArquivo('.md,.markdown,.txt,text/markdown,text/plain')
  if (!f) return null
  const l = lerLivro(f.name, await f.text(), tipo)
  if (!l.capitulos.length) throw new Error('Não encontrei texto neste arquivo. Use um .md com títulos como "# Chapter 1: ..." ou "# Capítulo 1: ...".')
  // O id vem do título: reimportar o mesmo arquivo religa as campanhas que dependem dele.
  const igual = livros.find((x) => x.titulo === l.titulo && x.tipo === tipo)
  const livro = { ...l, id: igual?.id ?? (tipo === 'aventura' ? `livro:${l.titulo.toLowerCase()}` : novoId()) }
  await loja.salvar(livro)
  return livro
}

const ONDE = { claude: 'https://platform.claude.com/settings/keys', openai: 'https://platform.openai.com/api-keys' }
const NOMES = { claude: 'Claude', openai: 'OpenAI' }

export function Ajustes({ conexao, mudarConexao, livros, campanhas, recarregar }: { conexao: Conexao | null; mudarConexao: (c: Conexao | null) => void; livros: Livro[]; campanhas: Campanha[]; recarregar: () => Promise<void> }) {
  const [prov, setProv] = useState<Provedor>(conexao?.provedor ?? 'claude')
  const [chave, setChave] = useState('')
  const [lembrar, setLembrar] = useState(conexao?.lembrar ?? true)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [avisoLivro, setAvisoLivro] = useState('')
  const [tirar, setTirar] = useState<Livro | null>(null)
  const ligada = conexao?.provedor === prov ? conexao : null

  const conectar = async () => {
    const nova: Conexao = { provedor: prov, chave: chave.trim(), modelo: MODELOS[prov][0].id, lembrar }
    setOcupado(true)
    setAviso('')
    try { await testarChave(nova); mudarConexao(nova); setChave(''); setAviso('Conta conectada. O mestre está pronto.') }
    catch (e) { setAviso(mensagemDe(e)) }
    finally { setOcupado(false) }
  }
  const importar = async () => {
    try { const l = await importarLivro('regras', livros); if (l) { await recarregar(); setAvisoLivro(`"${l.titulo}" pronto para consulta.`) } }
    catch (e) { setAvisoLivro(mensagemDe(e)) }
  }

  return (
    <main className="pagina">
      <header className="topo-simples"><button className="icone" onClick={() => history.length > 1 ? history.back() : (location.hash = '/')} aria-label="Voltar"><ArrowLeft size={20} /></button><h1>Configurações</h1></header>

      <section className="bloco">
        <h2>Sua IA</h2>
        <p className="ajuda centro">O mestre usa a sua conta, e o uso é cobrado nela. A chave vai deste navegador direto para o serviço escolhido e não passa por nenhum servidor do jogo.</p>
        <div className="abas" role="group" aria-label="Serviço de IA">
          {(['claude', 'openai'] as const).map((p) => <button key={p} aria-pressed={prov === p} onClick={() => { setProv(p); setAviso('') }}>{NOMES[p]}</button>)}
        </div>
        {ligada ? (
          <>
            <fieldset className="modelos"><legend>Modelo do mestre</legend>
              {MODELOS[prov].map((m) => (
                <label key={m.id}><input type="radio" name="modelo" checked={ligada.modelo === m.id} onChange={() => mudarConexao({ ...ligada, modelo: m.id })} /><span><strong>{m.nome}</strong><span className="fraco">{m.nota}</span></span></label>
              ))}
            </fieldset>
            <div className="acoes"><button className="botao perigo" onClick={() => { mudarConexao(null); setAviso('Conta desconectada. A chave foi apagada deste navegador.') }}>Desconectar {NOMES[prov]}</button></div>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); void conectar() }}>
            <div className="campo">
              <label htmlFor="chave">Chave de API {prov === 'claude' ? 'do Claude' : 'da OpenAI'}</label>
              <p className="ajuda">A assinatura do {prov === 'claude' ? 'Claude' : 'ChatGPT'} não vale aqui: é preciso uma chave de API com créditos. <a href={ONDE[prov]} target="_blank" rel="noreferrer">Criar uma chave</a></p>
              <input id="chave" type="password" autoComplete="off" spellCheck={false} value={chave} onChange={(e) => setChave(e.target.value)} />
            </div>
            <label className="marcar"><input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} /> Lembrar neste navegador. Desmarque em computador compartilhado.</label>
            <div className="acoes"><button className="botao principal" disabled={!chave.trim() || ocupado}>{ocupado ? 'Conferindo a chave…' : 'Conectar'}</button></div>
          </form>
        )}
        {prov === 'openai' && <p className="ajuda centro">Com a OpenAI você também pode pintar o retrato do personagem.</p>}
        <p className="aviso" role="status">{aviso}</p>
      </section>

      <section className="bloco">
        <h2>Seus livros</h2>
        <p className="ajuda centro">Importe seus arquivos .md. Eles ficam neste navegador, e só os trechos úteis para a cena vão para a IA que você conectou. Aventuras são importadas ao criar a campanha. Aqui você adiciona livros de regras para o mestre consultar.</p>
        {livros.length > 0 && <ul className="livros">{livros.map((l) => (
          <li key={l.id}><span><strong>{l.titulo}</strong><span className="fraco">{l.tipo === 'aventura' ? `Aventura com ${l.capitulos.length} capítulos` : 'Regras'}</span></span><button className="icone" aria-label={`Remover ${l.titulo}`} onClick={() => setTirar(l)}><Trash2 size={18} /></button></li>
        ))}</ul>}
        <div className="acoes"><button className="botao" onClick={importar}><Upload size={17} /> Importar livro de regras</button></div>
        <p className="aviso" role="status">{avisoLivro}</p>
      </section>

      <footer className="rodape">
        <p>Compatível com a quinta edição. Este jogo usa termos do System Reference Document 5.2, da Wizards of the Coast LLC, disponível em <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noreferrer">dndbeyond.com/srd</a> sob a licença <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noreferrer">CC BY 4.0</a>. Projeto de fã, sem vínculo com a Wizards of the Coast.</p>
      </footer>

      {tirar && <Confirmar titulo="Remover livro" texto={campanhas.some((c) => c.aventuraId === tirar.id) ? 'Há campanhas que usam este livro. Elas ficam pausadas até você importar o mesmo arquivo de novo.' : 'O livro sai deste navegador. Seu arquivo original não é alterado.'} sim="Remover livro" aoNao={() => setTirar(null)} aoSim={async () => { await loja.apagar(tirar.id); setTirar(null); await recarregar() }} />}
    </main>
  )
}
