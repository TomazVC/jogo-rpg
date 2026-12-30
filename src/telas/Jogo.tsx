import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Backpack, Heart, ScrollText, SendHorizontal, UserRound, Users } from 'lucide-react'
import type { Atributo, Campanha, Capitulo, Mensagem, Opcao, Rolagem } from '../tipos'
import { ATRIBUTOS } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { titulosCapitulos } from '../ia/mestre'
import { ir } from '../App'
import { campanhas as loja } from '../motor/armazem'
import type { Livro } from '../motor/livro'
import { FaltaConexao, FaltaLivro, entender, modoDe, responder, ultimoCapitulo } from '../motor/partida'
import { NOME_ATRIBUTO, PERICIAS, abrirCapitulo, bonusDe, capituloAtual, chance, comSinal, modificador, proficiencia, registrarAcao, resistirMorte, rolar, subirNivel } from '../motor/regras'
import { RetratoIA } from '../ui/AjudaIA'
import { Dado } from '../ui/Dado'
import { Digitando } from '../ui/Digitando'
import { Retrato } from '../ui/Retrato'
import { Janela, mensagemDe } from '../ui/pecas'
import { importarLivro } from './Ajustes'
import { baixar } from './Inicio'

type Aba = 'ficha' | 'mochila' | 'grupo' | 'capitulos'
const nomeTeste = (o: { atributo: Atributo; pericia: string | null }) => (o.pericia ? `${o.pericia} (${NOME_ATRIBUTO[o.atributo]})` : NOME_ATRIBUTO[o.atributo])
const resultado = (r: Rolagem) => (r.d20 === 20 ? 'Sucesso perfeito' : r.d20 === 1 ? 'Falha crítica' : r.sucesso ? 'Sucesso' : 'Falha')

function Fala({ m }: { m: Mensagem }) {
  if (m.autor === 'jogador') return (
    <div className="fala jogador">
      <p>{m.texto}</p>
      {m.rolagem && <p className={m.rolagem.sucesso ? 'selo bom' : 'selo ruim'}>{nomeTeste(m.rolagem)}: {m.rolagem.d20} {m.rolagem.bonus !== 0 && `${comSinal(m.rolagem.bonus)} = ${m.rolagem.total} `}contra {m.rolagem.cd}. {resultado(m.rolagem)}</p>}
    </div>
  )
  return (
    <div className="fala mestre">
      {m.texto.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
      {m.avisos && <ul className="avisos">{m.avisos.map((a, i) => <li key={i}>{a}</li>)}</ul>}
    </div>
  )
}

function Rolando({ r, texto, aoFechar }: { r: Rolagem; texto: string; aoFechar: () => void }) {
  const [parou, setParou] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const fim = useRef(aoFechar)
  fim.current = aoFechar
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  useEffect(() => {
    if (!parou) return
    navigator.vibrate?.(r.sucesso ? 30 : [30, 60, 30])
    const t = setTimeout(() => fim.current(), 3200)
    return () => clearTimeout(t)
  }, [parou, r])
  return (
    <dialog ref={ref} className="rolagem" data-clima={parou ? (r.sucesso ? 'sucesso' : 'falha') : undefined} aria-label="Rolagem do dado" onCancel={(e) => { e.preventDefault(); if (parou) aoFechar() }} onClick={() => parou && aoFechar()}>
      <p className="acao-rolada">{texto}</p>
      <Dado valor={r.d20} tom={parou ? (r.sucesso ? 'sucesso' : 'falha') : 'neutro'} tamanho={Math.min(280, innerWidth * 0.68)} aoParar={() => setParou(true)} />
      <div className="placar" aria-live="assertive">
        {parou ? <><p className="veredito">{resultado(r)}</p><p>{r.d20} {comSinal(r.bonus)} = <strong>{r.total}</strong>, precisava de {r.cd}</p></> : <p>{nomeTeste(r)} {comSinal(r.bonus)}, precisa de {r.cd}</p>}
      </div>
      <button className="botao" style={{ visibility: parou ? 'visible' : 'hidden' }} onClick={aoFechar}>Continuar</button>
    </dialog>
  )
}

function Barra({ pv, max }: { pv: number; max: number }) {
  return <div className="barra" role="meter" aria-label="Vida" aria-valuenow={pv} aria-valuemin={0} aria-valuemax={max}><span style={{ width: `${(pv / max) * 100}%` }} /><em>{pv} de {max} de vida</em></div>
}

function Painel({ c, aba, setAba, aoFechar, usar, reler, titulos, conexao, aoRetratar }: { conexao: Conexao | null; aoRetratar: (id: string, imagem: string) => void; c: Campanha; aba: Aba; setAba: (a: Aba) => void; aoFechar: () => void; usar: (t: string) => void; reler: (x: Capitulo) => void; titulos: string[] }) {
  const p = c.personagem
  const jogando = c.situacao === 'jogando' && c.opcoes.length > 0
  return (
    <Janela titulo={{ ficha: p.nome, mochila: 'Mochila', grupo: 'Companhia', capitulos: 'Capítulos' }[aba]} aoFechar={aoFechar}>
      <div className="abas" role="group" aria-label="Seções">
        {(['ficha', 'mochila', ...(c.companheiros.length ? ['grupo'] : []), 'capitulos'] as Aba[]).map((a) => <button key={a} aria-pressed={a === aba} onClick={() => setAba(a)}>{{ ficha: 'Ficha', mochila: 'Mochila', grupo: 'Companhia', capitulos: 'Capítulos' }[a]}</button>)}
      </div>
      {aba === 'ficha' && <>
        <div className="moldura menor"><Retrato tracos={p.tracos} imagem={p.retrato} nome={p.nome} /></div>
        <RetratoIA conexao={conexao} quem={`${p.nome}: ${p.descricao}\nClasse: ${p.classe.nome}`} tem={!!p.retrato} aoCriar={(i) => aoRetratar('heroi', i)} />
        <p className="centro">{p.classe.nome} de nível {p.nivel}</p>
        <Barra pv={p.pv} max={p.pvMax} />
        <dl className="atributos">{ATRIBUTOS.map((a) => <div key={a}><dt>{NOME_ATRIBUTO[a]}</dt><dd>{comSinal(modificador(p.atributos[a]))}</dd><dd className="fraco">{p.atributos[a]}</dd></div>)}</dl>
        <h3>Habilidades</h3>
        <ul className="itens">{p.classe.habilidades.map((h) => <li key={h.nome}><span><strong>{h.nome}</strong><span>{h.descricao}</span></span>{jogando && <button className="botao pequeno" onClick={() => usar(`Uso ${h.nome} para `)}>Usar</button>}</li>)}</ul>
        <h3>Perícias treinadas</h3>
        <p className="centro">{p.classe.pericias.map((x) => `${x} ${comSinal(bonusDe(p, PERICIAS[x], x))}`).join(', ')}</p>
        <p className="ajuda centro">O treino soma {comSinal(proficiencia(p.nivel))} ao atributo.</p>
        <h3>História</h3>
        <p>{p.descricao}</p>
        <p><em>{p.motivacao}</em></p>
      </>}
      {aba === 'mochila' && <>
        <p className="centro">{p.ouro} {p.ouro === 1 ? 'moeda' : 'moedas'} de ouro</p>
        {p.itens.length ? <ul className="itens">{p.itens.map((h, i) => <li key={i}><span><strong>{h.nome}</strong><span>{h.descricao}</span></span>{jogando && <button className="botao pequeno" onClick={() => usar(`Uso ${h.nome} para `)}>Usar</button>}</li>)}</ul> : <p className="ajuda centro">A mochila está vazia. O que você encontrar aparece aqui.</p>}
      </>}
      {aba === 'grupo' && c.companheiros.map((x) => (
        <section key={x.id} className="companheiro"><div className="moldura menor"><Retrato tracos={x.tracos} imagem={x.retrato} nome={x.nome} animal={x.tipo === 'animal'} /></div><h3>{x.nome}</h3><Barra pv={x.pv} max={x.pvMax} /><p>{x.descricao}</p><RetratoIA conexao={conexao} quem={`${x.tipo === 'animal' ? 'Animal' : 'Aventureiro'} ${x.nome}: ${x.descricao}`} tem={!!x.retrato} aoCriar={(i) => aoRetratar(x.id, i)} /></section>
      ))}
      {aba === 'capitulos' && <>
        <ol className="capitulos">{titulos.map((t, i) => {
          const x = c.capitulos[i]
          return <li key={i} className={x ? '' : 'futuro'}>{x?.concluido ? <button className="cartao" onClick={() => reler(x)}><strong>{x.titulo}</strong><span>{x.resumo}</span><span className="fraco">Reler conversa</span></button> : <div className="cartao parado"><strong>{x ? t : 'Ainda por vir'}</strong>{x && <span className="fraco">Em andamento</span>}</div>}</li>
        })}</ol>
        <div className="acoes"><button className="botao" onClick={() => void baixar(c)}>Exportar campanha</button></div>
      </>}
    </Janela>
  )
}

export function Jogo({ inicial, livros, conexao, recarregar }: { inicial: Campanha; livros: Livro[]; conexao: Conexao | null; recarregar: () => Promise<void> }) {
  const [c, setC] = useState(inicial)
  const [aba, setAba] = useState<Aba | null>(null)
  const [relendo, setRelendo] = useState<Capitulo | null>(null)
  const [texto, setTexto] = useState('')
  const [parcial, setParcial] = useState('')
  const [ocupado, setOcupado] = useState<'' | 'entendendo' | 'narrando'>('')
  const [erro, setErro] = useState<{ texto: string; tipo?: 'conexao' | 'livro' } | null>(null)
  const [rolagem, setRolagem] = useState<{ r: Rolagem; texto: string } | null>(null)
  const [clima, setClima] = useState<'sucesso' | 'falha'>()
  /** A resposta do mestre que ainda está sendo escrita na tela. */
  const [nova, setNova] = useState<string | null>(null)
  const ultima = useRef(inicial)
  const retratos = useRef<Record<string, string>>({})
  const trava = useRef(false)
  const vivo = useRef(true)
  const entrada = useRef<HTMLTextAreaElement>(null)

  const livro = livros.find((l) => l.id === c.aventuraId) ?? null
  const cap = capituloAtual(c)
  const p = c.personagem
  const titulos = livro || modoDe(c, conexao, livro) !== 'sem-livro' ? titulosCapitulos(c.aventuraId, livro) : c.capitulos.map((x) => x.titulo)

  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  const guardar = useCallback(async (base: Campanha) => {
    // Um retrato criado enquanto o mestre narra não pode se perder quando a resposta chega.
    const r = retratos.current
    const n: Campanha = { ...base, personagem: { ...base.personagem, retrato: r.heroi ?? base.personagem.retrato }, companheiros: base.companheiros.map((x) => ({ ...x, retrato: r[x.id] ?? x.retrato })) }
    ultima.current = n
    if (vivo.current) setC(n)
    try { await loja.salvar(n) } catch { if (vivo.current) setErro({ texto: 'Não consegui salvar: o espaço do navegador acabou. Exporte a campanha para não perder o progresso.' }) }
  }, [])

  // A jogada é salva antes da resposta: se algo falhar, tentar de novo usa o mesmo dado.
  const chamarMestre = useCallback(async (base: Campanha) => {
    if (trava.current) return
    trava.current = true
    setErro(null)
    setParcial('')
    setOcupado('narrando')
    try {
      const regras = livros.filter((l) => l.tipo === 'regras')
      const alvo = livros.find((l) => l.id === base.aventuraId) ?? null
      const resposta = await responder(base, conexao, alvo, regras, (t) => vivo.current && setParcial(t))
      if (vivo.current) setNova(capituloAtual(resposta).mensagens.at(-1)?.id ?? null)
      await guardar(resposta)
    } catch (e) {
      setErro({ texto: mensagemDe(e), tipo: e instanceof FaltaConexao ? 'conexao' : e instanceof FaltaLivro ? 'livro' : undefined })
    } finally {
      trava.current = false
      if (vivo.current) { setOcupado(''); setParcial('') }
    }
  }, [conexao, livros, guardar])

  const esperando = c.situacao === 'jogando' && p.pv > 0 && !c.opcoes.length
  const iniciou = useRef(false)
  useEffect(() => {
    if (iniciou.current) return
    iniciou.current = true
    if (esperando) void chamarMestre(c)
  }, [c, esperando, chamarMestre])

  // A leitura começa na ação do jogador, e não no fim do texto.
  const ultimaAcao = cap.mensagens.findLast((m) => m.autor === 'jogador')?.id
  useEffect(() => {
    const falas = document.querySelectorAll('.conversa > .fala.jogador')
    if (rolagem || !falas.length) return
    falas[falas.length - 1].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }, [ultimaAcao, rolagem])

  const jogar = async (o: Opcao) => {
    if (trava.current) return
    const r = rolar(p, o)
    const nova = registrarAcao(c, o.texto, r)
    setTexto('')
    setClima(undefined)
    setRolagem({ r, texto: o.texto })
    await guardar(nova)
    void chamarMestre(nova)
  }
  const enviar = async () => {
    const t = texto.trim()
    if (!t || trava.current) return
    trava.current = true
    setErro(null)
    setOcupado('entendendo')
    try { const o = await entender(c, conexao, t); trava.current = false; await jogar(o) }
    catch (e) { trava.current = false; setOcupado(''); setErro({ texto: mensagemDe(e) }) }
  }
  const resistir = async () => {
    const { campanha, rolagem: r } = resistirMorte(c)
    setRolagem({ r, texto: 'Resistir à morte' })
    await guardar(campanha)
    if (campanha.situacao === 'jogando' && campanha.personagem.pv > 0) void chamarMestre(campanha)
  }
  const proximo = async () => {
    const nova = abrirCapitulo(c, titulos[c.capitulos.length])
    await guardar(nova)
    void chamarMestre(nova)
  }
  const retratar = (id: string, imagem: string) => { retratos.current[id] = imagem; void guardar(ultima.current) }
  const sair = async () => { await loja.salvar(ultima.current).catch(() => {}); await recarregar(); ir('') }
  const religarLivro = async () => { try { if (await importarLivro('aventura', livros)) await recarregar() } catch (e) { setErro({ texto: mensagemDe(e), tipo: 'livro' }) } }

  const caido = c.situacao === 'jogando' && p.pv === 0
  // Enquanto o dado rola, a resposta do mestre fica guardada para não estragar a surpresa.
  const visiveis = rolagem ? cap.mensagens.slice(0, cap.mensagens.findLastIndex((m) => m.autor === 'jogador') + 1).slice(0, -1) : cap.mensagens.filter((m) => m.id !== nova)
  const escrita = nova ? cap.mensagens.find((m) => m.id === nova)?.texto ?? '' : parcial
  const livreParaAgir = !rolagem && !ocupado && !nova
  const botoes: [Aba, string, typeof UserRound][] = [['ficha', 'Ficha', UserRound], ['mochila', 'Mochila', Backpack], ...(c.companheiros.length ? [['grupo', 'Companhia', Users] as [Aba, string, typeof UserRound]] : []), ['capitulos', 'Capítulos', ScrollText]]

  return (
    <div className="mesa" data-clima={clima}>
      <header className="topo-jogo">
        <button className="link" onClick={sair}><ArrowLeft size={18} /> Salvar e sair</button>
        <button className="vida" onClick={() => setAba('ficha')} aria-label={`${p.pv} de ${p.pvMax} de vida`}><Heart size={16} /> {p.pv}/{p.pvMax}</button>
        <nav aria-label="Personagem">{botoes.map(([a, nome, I]) => <button key={a} onClick={() => setAba(a)}><I size={18} /><span>{nome}</span></button>)}</nav>
      </header>

      <main className="conversa">
        <div className="abertura"><p>Capítulo {cap.n}</p><h1>{cap.titulo}</h1></div>
        {visiveis.map((m) => <Fala key={m.id} m={m} />)}
        {!rolagem && escrita && <Digitando texto={escrita} completo={!!nova} aoTerminar={() => setNova(null)} />}
        {!rolagem && ocupado && !escrita && <p className="pensando" role="status">{ocupado === 'entendendo' ? 'O mestre considera sua ideia' : 'O mestre está narrando'}<i /><i /><i /></p>}

        {livreParaAgir && <>
          {modoDe(c, conexao, livro) === 'roteiro' && <p className="ajuda centro">Você está jogando sem IA, com um roteiro fixo. <a href="#/configuracoes">Conectar minha IA</a></p>}
          {erro && <div className="recado" role="alert"><p>{erro.texto}</p><div className="acoes">
            {erro.tipo === 'livro' ? <button className="botao principal" onClick={religarLivro}>Importar arquivo</button> : erro.tipo === 'conexao' ? <button className="botao principal" onClick={() => ir('configuracoes')}>Conectar minha conta</button> : esperando && <button className="botao principal" onClick={() => chamarMestre(c)}>Tentar de novo</button>}
          </div></div>}
          {!erro && esperando && <div className="acoes"><button className="botao principal" onClick={() => chamarMestre(c)}>Continuar a história</button></div>}

          {c.situacao === 'jogando' && p.pv > 0 && c.opcoes.length > 0 && <section className="decisao" aria-label="O que você faz?">
            <h2>O que você faz?</h2>
            {c.opcoes.map((o, i) => { const b = bonusDe(p, o.atributo, o.pericia); return (
              <button key={i} className="opcao" onClick={() => jogar(o)}><span>{o.texto}</span><span className="teste"><b>{nomeTeste(o)} {comSinal(b)}</b><span>{chance(b, o.cd)}% de chance</span></span></button>
            ) })}
            <form className="livre" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
              <textarea ref={entrada} rows={1} aria-label="Escreva outra ação" placeholder="Ou escreva o que você quer fazer" maxLength={600} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void enviar() } }} />
              <button className="enviar" disabled={!texto.trim()} aria-label="Fazer isso"><SendHorizontal size={20} /></button>
            </form>
          </section>}

          {caido && <section className="recado"><h2>Você está entre a vida e a morte</h2><p>Tire 10 ou mais para resistir. Três sucessos levantam você. Três falhas encerram a história.</p><p className="morte">{c.morte.sucessos} de 3 sucessos, {c.morte.falhas} de 3 falhas</p><div className="acoes"><button className="botao principal" onClick={resistir}>Resistir à morte</button></div></section>}
          {c.situacao === 'subir-nivel' && <section className="recado"><h2>Capítulo concluído</h2><p>{p.nome} chega ao nível {p.nivel + 1} e recupera toda a vida. Escolha um atributo para melhorar.</p><div className="grade tres">{ATRIBUTOS.map((a) => <button key={a} className="cartao compacto" disabled={p.atributos[a] >= 20} onClick={() => guardar(subirNivel(c, a, ultimoCapitulo(c, livro)))}><strong>{NOME_ATRIBUTO[a]}</strong><span>{p.atributos[a]} para {p.atributos[a] + 1}</span></button>)}</div></section>}
          {c.situacao === 'entre-capitulos' && <section className="recado"><h2>A história continua</h2><p>O capítulo ficou guardado em Capítulos, para reler quando quiser.</p><div className="acoes"><button className="botao" onClick={sair}>Parar por hoje</button><button className="botao principal" onClick={proximo}>Começar capítulo {cap.n + 1}</button></div></section>}
          {c.situacao === 'fim' && <section className="recado"><h2>Fim da aventura</h2><p>{p.nome} chegou ao fim desta história, no nível {p.nivel}. Todos os capítulos continuam aqui.</p><div className="acoes"><button className="botao" onClick={() => setAba('capitulos')}>Reler capítulos</button><button className="botao principal" onClick={sair}>Voltar ao início</button></div></section>}
          {c.situacao === 'morto' && <section className="recado"><h2>{p.nome} caiu</h2><p>Nem toda história termina com um retorno. Esta fica guardada nas suas campanhas.</p><div className="acoes"><button className="botao" onClick={() => setAba('capitulos')}>Ver capítulos</button><button className="botao principal" onClick={sair}>Voltar ao início</button></div></section>}
        </>}
        <div className="fim-conversa" />
      </main>

      {rolagem && <Rolando r={rolagem.r} texto={rolagem.texto} aoFechar={() => { setClima(rolagem.r.sucesso ? 'sucesso' : 'falha'); setRolagem(null) }} />}
      {aba && <Painel conexao={conexao} aoRetratar={retratar} c={c} aba={aba} setAba={setAba} titulos={titulos} aoFechar={() => setAba(null)} usar={(t) => { setAba(null); setTexto(t); setTimeout(() => entrada.current?.focus(), 50) }} reler={(x) => { setAba(null); setRelendo(x) }} />}
      {relendo && <Janela titulo={relendo.titulo} aoFechar={() => { setRelendo(null); setAba('capitulos') }}><div className="releitura">{relendo.mensagens.map((m) => <Fala key={m.id} m={m} />)}</div></Janela>}
    </div>
  )
}
