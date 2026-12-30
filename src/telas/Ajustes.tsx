import { useEffect, useState } from 'react'
import { ArrowLeft, FolderOpen, Trash2, Upload } from 'lucide-react'
import type { Campanha } from '../tipos'
import { Atualizar } from '../app/Atualizar'
import { BaixarApp } from '../app/baixar'
import { lugar, ponte } from '../app/ponte'
import { USO_DO_PLANO, contaAnterior, entrarChatGPT, sairChatGPT } from '../ia/chatgpt'
import { conferirMestre } from '../ia/ajuda'
import { type Conexao, MODELOS, type Provedor, modelosDe } from '../ia/conexao'
import { testarChave } from '../ia/cliente'
import { livros as loja } from '../motor/armazem'
import { type Livro, feitoPorIA, lerLivro } from '../motor/livro'
import { novoId } from '../motor/regras'
import { Leitura } from '../ui/Leitura'
import { Confirmar, Janela, lerArquivo, mensagemDe } from '../ui/pecas'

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
  const [entrando, setEntrando] = useState(false)
  const [anterior, setAnterior] = useState<string | null>(null)
  const [boasVindas, setBoasVindas] = useState(false)
  const [conferindo, setConferindo] = useState(false)
  const [chaveImagem, setChaveImagem] = useState('')
  const ligada = conexao?.provedor === prov ? conexao : null

  useEffect(() => { if (ponte) void contaAnterior(ponte).then(setAnterior) }, [conexao])
  useEffect(() => () => { void ponte?.cancelar() }, [])

  /** Só dá a conta por pronta depois de uma resposta de verdade do mestre. */
  const conferir = async (c: Conexao) => {
    setConferindo(true)
    setAviso('Conta conectada. Testando o mestre…')
    try { await conferirMestre(c); setAviso('Tudo pronto. O mestre respondeu.') }
    catch (e) { setAviso(`A conta está conectada, mas o mestre não respondeu. ${mensagemDe(e)}`) }
    finally { setConferindo(false) }
  }
  const guardarChaveImagem = async () => {
    setOcupado(true)
    setAviso('')
    try { const k = chaveImagem.trim(); await testarChave({ provedor: 'openai', chave: k, modelo: '', lembrar }); mudarConexao({ ...conexao!, chaveImagem: k }); setChaveImagem(''); setAviso('Pintura de retratos ligada.') }
    catch (e) { setAviso(mensagemDe(e)) }
    finally { setOcupado(false) }
  }
  const entrar = async (outra = false) => {
    setEntrando(true)
    setAviso('')
    try {
      const conta = await entrarChatGPT(ponte!, outra)
      const nova: Conexao = { provedor: 'openai', chave: '', modelo: conta.modelos[0].id, lembrar: true, conta, chaveImagem: conexao?.chaveImagem }
      mudarConexao(nova)
      setBoasVindas(true)
      setEntrando(false)
      await conferir(nova)
    } catch (e) { setAviso(mensagemDe(e)) }
    finally { setEntrando(false) }
  }
  const desconectar = async () => {
    setOcupado(true)
    const confirmado = !conexao?.conta || await sairChatGPT(ponte!)
    mudarConexao(null)
    setOcupado(false)
    setAviso(!conexao?.conta ? `Conta desconectada. A chave foi apagada deste ${lugar()}.`
      : confirmado ? 'Você saiu da conta do ChatGPT.' : 'Você saiu neste aparelho, mas a OpenAI não confirmou. Para garantir, desconecte o jogo nas configurações do ChatGPT.')
  }
  const conectar = async () => {
    const nova: Conexao = { provedor: prov, chave: chave.trim(), modelo: MODELOS[prov][0].id, lembrar, chaveImagem: conexao?.chaveImagem }
    setOcupado(true)
    setAviso('')
    try { await testarChave(nova); if (conexao?.conta) await sairChatGPT(ponte!); mudarConexao(nova); setChave(''); await conferir(nova) }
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
        <p className="ajuda centro">O mestre usa a sua conta. Tudo vai deste {lugar()} direto para o serviço escolhido, sem passar por nenhum servidor do jogo.</p>
        <div className="abas" role="group" aria-label="Serviço de IA">
          {(['claude', 'openai'] as const).map((p) => <button key={p} disabled={entrando} aria-pressed={prov === p} onClick={() => { setProv(p); setAviso('') }}>{NOMES[p]}</button>)}
        </div>
        {ligada ? (
          <>
            {ligada.conta && <div className="conta-plano"><strong>Usando o plano do ChatGPT</strong><span className="fraco">{ligada.conta.email}</span><a href={USO_DO_PLANO} target="_blank" rel="noreferrer">Gerenciar uso</a></div>}
            <fieldset className="modelos"><legend>Modelo do mestre</legend>
              {modelosDe(ligada).map((m) => (
                <label key={m.id}><input type="radio" name="modelo" checked={ligada.modelo === m.id} onChange={() => mudarConexao({ ...ligada, modelo: m.id })} /><span><strong>{m.nome}</strong>{m.nota && <span className="fraco">{m.nota}</span>}</span></label>
              ))}
            </fieldset>
            <div className="acoes"><button className="botao" disabled={conferindo || ocupado} onClick={() => conferir(ligada)}>{conferindo ? 'Testando…' : 'Testar o mestre'}</button><button className="botao perigo" disabled={ocupado} onClick={desconectar}>{ligada.conta ? 'Sair do ChatGPT' : `Desconectar ${NOMES[prov]}`}</button></div>
          </>
        ) : (
          <>
          {prov === 'openai' && (ponte ? (
            <div className="entrar-conta">
              <p className="ajuda centro">Entre com sua conta Plus ou Pro e jogue com o limite do seu plano, sem chave.</p>
              {entrando ? <>
                <p className="centro" role="status">Conclua o login no navegador que abriu.</p>
                <div className="acoes"><button className="botao" onClick={() => ponte!.cancelar()}>Cancelar</button></div>
              </> : <div className="acoes">
                <button className="botao principal" disabled={ocupado} onClick={() => entrar()}>Continuar com o ChatGPT</button>
                {anterior && <button className="botao" disabled={ocupado} onClick={() => entrar(true)}>Usar outra conta</button>}
              </div>}
              {anterior && !entrando && <p className="ajuda centro">Última conta: {anterior}</p>}
            </div>
          ) : (
            <div className="entrar-conta">
              <p className="ajuda centro">Quer usar o plano do ChatGPT no lugar da chave? A OpenAI só libera esse login no aplicativo, que roda no seu aparelho.</p>
              <BaixarApp />
            </div>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); void conectar() }}>
            <div className="campo">
              <label htmlFor="chave">Chave de API {prov === 'claude' ? 'do Claude' : 'da OpenAI'}</label>
              <p className="ajuda">{prov === 'claude' ? 'A Anthropic não permite usar a assinatura do Claude em outros aplicativos. É preciso uma chave de API, cobrada por uso.' : 'Com a chave, a cobrança é por uso, separada do ChatGPT.'} <a href={ONDE[prov]} target="_blank" rel="noreferrer">Criar uma chave</a></p>
              <input id="chave" type="password" autoComplete="off" spellCheck={false} value={chave} onChange={(e) => setChave(e.target.value)} />
            </div>
            {ponte ? <p className="ajuda centro">A chave fica cifrada neste {lugar()}.</p> : <label className="marcar"><input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} /> Lembrar neste navegador. Desmarque em computador compartilhado.</label>}
            <div className="acoes"><button className={prov === 'openai' && ponte ? 'botao' : 'botao principal'} disabled={!chave.trim() || ocupado || entrando}>{ocupado ? 'Conferindo a chave…' : 'Conectar'}</button></div>
          </form>
          </>
        )}
        <p className="aviso" role="status">{aviso}</p>
      </section>

      {conexao && <section className="bloco">
        <h2>Retratos</h2>
        {conexao.provedor === 'openai' && !conexao.conta ? <p className="ajuda centro">Sua chave da OpenAI já pinta os retratos dos personagens.</p> : conexao.chaveImagem ? <>
          <p className="ajuda centro">Os retratos são pintados com a sua chave de imagens, cobrada por uso.</p>
          <div className="acoes"><button className="botao" onClick={() => mudarConexao({ ...conexao, chaveImagem: undefined })}>Remover chave de imagens</button></div>
        </> : <>
          <p className="ajuda centro">{conexao.conta ? 'O plano do ChatGPT não pinta dentro de outros aplicativos' : 'O Claude não gera imagens'}. No botão Criar retrato, o jogo monta o pedido no estilo certo para você colar no ChatGPT e trazer a imagem. Para pintar sem sair do jogo, junte uma chave de API da OpenAI só para isso, cobrada por uso.</p>
          <form onSubmit={(e) => { e.preventDefault(); void guardarChaveImagem() }}>
            <div className="campo"><label htmlFor="chave-imagem">Chave de imagens da OpenAI (opcional)</label><input id="chave-imagem" type="password" autoComplete="off" spellCheck={false} value={chaveImagem} onChange={(e) => setChaveImagem(e.target.value)} /></div>
            <div className="acoes"><button className="botao" disabled={!chaveImagem.trim() || ocupado}>Ligar pintura</button></div>
          </form>
        </>}
      </section>}

      <section className="bloco">
        <h2>Seus livros</h2>
        <p className="ajuda centro">Importe seus arquivos .md. Eles ficam neste {lugar()}, e só os trechos úteis para a cena vão para a IA que você conectou. Aventuras são importadas ao criar a campanha. Aqui você adiciona livros de regras para o mestre consultar.</p>
        {livros.length > 0 && <ul className="livros">{livros.map((l) => (
          <li key={l.id}><span><strong>{l.titulo}</strong><span className="fraco">{l.tipo === 'aventura' ? `Aventura com ${l.capitulos.length} capítulos${feitoPorIA(l.id) ? ', criada com IA' : ''}` : 'Regras'}</span></span><button className="icone" aria-label={`Remover ${l.titulo}`} onClick={() => setTirar(l)}><Trash2 size={18} /></button></li>
        ))}</ul>}
        <div className="acoes"><button className="botao" onClick={importar}><Upload size={17} /> Importar livro de regras</button></div>
        <p className="aviso" role="status">{avisoLivro}</p>
      </section>

      <section className="bloco">
        <h2>Leitura e som</h2>
        <Leitura />
      </section>

      <section className="bloco">
        <h2>Cópias de segurança</h2>
        {ponte ? <p className="ajuda centro">A cada jogada, o jogo grava uma cópia da campanha em Documentos, na pasta Vigesima. Se trocar de aparelho, leve o arquivo e use Importar campanha.</p>
          : <p className="ajuda centro">O navegador não deixa o site gravar cópias sozinho. Exporte a campanha de vez em quando ou jogue pelo aplicativo, que faz isso a cada jogada.</p>}
        {ponte?.abrirCopias && <div className="acoes"><button className="botao" onClick={() => void ponte!.abrirCopias!().catch(() => {})}><FolderOpen size={17} /> Abrir pasta das cópias</button></div>}
      </section>

      {ponte && <Atualizar />}

      {!ponte && <section className="bloco">
        <h2>Aplicativo</h2>
        <p className="ajuda centro">O mesmo jogo, instalado no computador ou no celular. As campanhas ficam no aparelho. Para levar uma campanha daqui, exporte no site e importe no aplicativo.</p>
        <BaixarApp />
      </section>}

      <footer className="rodape">
        <p>Compatível com a quinta edição. Este jogo usa termos do System Reference Document 5.2, da Wizards of the Coast LLC, disponível em <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noreferrer">dndbeyond.com/srd</a> sob a licença <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noreferrer">CC BY 4.0</a>. Projeto de fã, sem vínculo com a Wizards of the Coast.</p>
      </footer>

      {boasVindas && <Janela titulo="Você está usando seu plano do ChatGPT" estreita aoFechar={() => setBoasVindas(false)}>
        <p className="centro">As respostas do mestre contam no limite do seu plano. Você acompanha e controla esse uso nas configurações do ChatGPT.</p>
        <div className="acoes"><button className="botao principal" onClick={() => setBoasVindas(false)}>Entendi</button></div>
      </Janela>}
      {tirar && <Confirmar titulo="Remover livro" texto={feitoPorIA(tirar.id) ? 'Esta aventura foi criada com IA e não pode ser recuperada. As campanhas que a usam param de avançar.' : campanhas.some((c) => c.aventuraId === tirar.id) ? 'Há campanhas que usam este livro. Elas ficam pausadas até você importar o mesmo arquivo de novo.' : `O livro sai deste ${lugar()}. Seu arquivo original não é alterado.`} sim="Remover livro" aoNao={() => setTirar(null)} aoSim={async () => { await loja.apagar(tirar.id); setTirar(null); await recarregar() }} />}
    </main>
  )
}
