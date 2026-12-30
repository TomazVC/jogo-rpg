import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, AudioLines, Backpack, Heart, Map as IconeMapa, ScrollText, SendHorizontal, Square, UserRound, Users, Volume2 } from 'lucide-react'
import type { Campanha, Capitulo, Opcao, Rolagem } from '../tipos'
import { ATRIBUTOS } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { titulosCapitulos } from '../ia/mestre'
import { ir } from '../App'
import type { Livro } from '../motor/livro'
import type { Mesa } from '../motor/mesa'
import { FaltaConexao, FaltaLivro, agir, entender, modoDe, responder, ultimoCapitulo } from '../motor/partida'
import { NOME_ATRIBUTO, PERICIAS, abrirCapitulo, bonusDaOpcao, bonusDe, capituloAtual, chance, comSinal, modificador, proficiencia, resistirMorte, subirNivel } from '../motor/regras'
import { mesmoNome } from '../motor/diario'
import { feitoPorIA } from '../motor/livro'
import { usePreferencias } from '../app/preferencias'
import { somAmbiente, somDoDado, somDoResultado } from '../app/som'
import { calar, ler, useFalando } from '../app/voz'
import { RetratoIA } from '../ui/AjudaIA'
import { Dado } from '../ui/Dado'
import { Digitando } from '../ui/Digitando'
import { Retrato } from '../ui/Retrato'
import { Janela, mensagemDe } from '../ui/pecas'
import { Fala, nomeTeste, resultado, rostosDe } from '../ui/Fala'
import { Leitura } from '../ui/Leitura'
import { Mapa } from '../ui/Mapa'
import { Historia, Missoes, Pessoas, ultimasCenas } from './Diario'
import { importarLivro } from './Ajustes'

type Aba = 'ficha' | 'mochila' | 'grupo' | 'missoes' | 'pessoas' | 'capitulos' | 'mapa'
const noDiario: Aba[] = ['missoes', 'pessoas', 'capitulos']
const NOMES: Record<Aba, string> = { ficha: 'Ficha', mochila: 'Mochila', grupo: 'Grupo', missoes: 'Diário', pessoas: 'Diário', capitulos: 'Diário', mapa: 'Mapa' }
/** Depois deste tempo longe, a história é relembrada antes de continuar. */
const AUSENCIA = 60 * 60_000

function Rolando({ r, texto, aoFechar }: { r: Rolagem; texto: string; aoFechar: () => void }) {
  const [parou, setParou] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const fim = useRef(aoFechar)
  fim.current = aoFechar
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  useEffect(() => { somDoDado() }, [])
  useEffect(() => {
    if (!parou) return
    somDoResultado(r.sucesso, r.critico)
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

function Barra({ pv, max, nome }: { pv: number; max: number; nome?: string }) {
  return <div className="barra" role="meter" aria-label={nome ? `Vida de ${nome}` : 'Vida'} aria-valuenow={pv} aria-valuemin={0} aria-valuemax={max}><span style={{ width: `${(pv / max) * 100}%` }} /><em>{pv} de {max} de vida</em></div>
}

function Painel({ c, aba, setAba, aoFechar, usar, reler, titulos, conexao, aoRetratar }: { conexao: Conexao | null; aoRetratar: (id: string, imagem: string) => void; c: Campanha; aba: Aba; setAba: (a: Aba) => void; aoFechar: () => void; usar: (t: string) => void; reler: (x: Capitulo) => void; titulos: string[] }) {
  const p = c.personagem
  const jogando = c.situacao === 'jogando' && c.opcoes.length > 0
  return (
    <Janela titulo={aba === 'ficha' ? p.nome : NOMES[aba]} aoFechar={aoFechar}>
      <div className="abas" role="group" aria-label="Seções">
        {(['ficha', 'mochila', ...(c.companheiros.length ? ['grupo'] : []), 'missoes', 'mapa'] as Aba[]).map((a) => <button key={a} aria-pressed={NOMES[a] === NOMES[aba]} onClick={() => setAba(a)}>{NOMES[a]}</button>)}
      </div>
      {aba === 'ficha' && <>
        <div className="moldura menor"><Retrato tracos={p.tracos} imagem={p.retrato} nome={p.nome} /></div>
        <RetratoIA conexao={conexao} quem={`${p.nome}: ${p.descricao}\nClasse: ${p.classe.nome}`} nome={p.nome} tracos={p.tracos} tem={!!p.retrato} aoCriar={(i) => aoRetratar('heroi', i)} />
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
        <section key={x.id} className="companheiro"><div className="moldura menor"><Retrato tracos={x.tracos} imagem={x.retrato} nome={x.nome} animal={x.tipo === 'animal'} /></div><h3>{x.nome}</h3><Barra pv={x.pv} max={x.pvMax} /><p>{x.descricao}</p><RetratoIA conexao={conexao} quem={`${x.tipo === 'animal' ? 'Animal' : 'Aventureiro'} ${x.nome}: ${x.descricao}`} nome={x.nome} tracos={x.tracos} animal={x.tipo === 'animal'} tem={!!x.retrato} aoCriar={(i) => aoRetratar(x.id, i)} /></section>
      ))}
      {aba === 'mapa' && <Mapa d={c.diario} />}
      {noDiario.includes(aba) && <div className="abas menores" role="group" aria-label="Partes do diário">{noDiario.map((a) => <button key={a} aria-pressed={a === aba} onClick={() => setAba(a)}>{{ missoes: 'Missões', pessoas: 'Pessoas', capitulos: 'História' }[a as string]}</button>)}</div>}
      {aba === 'missoes' && <Missoes c={c} />}
      {aba === 'pessoas' && <Pessoas c={c} conexao={conexao} aoRetratar={aoRetratar} />}
      {aba === 'capitulos' && <Historia c={c} titulos={titulos} reler={reler} />}
    </Janela>
  )
}

export function Jogo({ mesa, livros, conexao, recarregar }: { mesa: Mesa; livros: Livro[]; conexao: Conexao | null; recarregar: () => Promise<void> }) {
  useSyncExternalStore(mesa.ouvir, mesa.versao)
  const { c, parcial, ocupado } = mesa
  const erro = mesa.erro && { texto: mesa.erro.texto, tipo: mesa.erro.causa instanceof FaltaConexao ? 'conexao' : mesa.erro.causa instanceof FaltaLivro ? 'livro' : undefined }
  const [aba, setAba] = useState<Aba | null>(null)
  const [relendo, setRelendo] = useState<Capitulo | null>(null)
  const [texto, setTexto] = useState('')
  const [rolagem, setRolagem] = useState<{ r: Rolagem; texto: string; antes: Campanha } | null>(null)
  const [lendo, setLendo] = useState(false)
  const [erroVoz, setErroVoz] = useState('')
  const [lembrar, setLembrar] = useState(() => mesa.c.situacao === 'jogando' && Date.now() - mesa.c.jogadaEm > AUSENCIA && ultimasCenas(mesa.c, 2).length > 1)
  const pref = usePreferencias()
  const falando = useFalando()
  const [clima, setClima] = useState<'sucesso' | 'falha'>()
  const cap = capituloAtual(c)
  const ultima = cap.mensagens.at(-1)
  /** A última resposta que já foi lida. Só o que chega depois é escrito aos poucos. */
  const [lida, setLida] = useState(ultima?.id)
  const nova = ultima?.autor === 'mestre' && ultima.id !== lida ? ultima.id : null
  const vivo = useRef(true)
  const entrada = useRef<HTMLTextAreaElement>(null)

  const livro = livros.find((l) => l.id === c.aventuraId) ?? null
  const p = c.personagem
  const titulos = livro || modoDe(c, conexao, livro) !== 'sem-livro' ? titulosCapitulos(c.aventuraId, livro) : c.capitulos.map((x) => x.titulo)

  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  // O som de fundo segue o lugar da cena e fica tenso durante uma luta.
  const fundo = pref.ambiente && c.situacao === 'jogando' ? (c.combate ? 'tensao' : c.ambiente) : null
  useEffect(() => { somAmbiente(fundo) }, [fundo])
  useEffect(() => () => { somAmbiente(null); calar() }, [])
  const ouvirCena = useCallback((id: string, t: string) => { setErroVoz(''); ler(id, t).catch((e) => setErroVoz(mensagemDe(e))) }, [])
  const lidaEmVoz = useRef(ultima?.id)
  useEffect(() => {
    if (!nova || rolagem || lidaEmVoz.current === nova) return
    lidaEmVoz.current = nova
    if (pref.lerSozinho) ouvirCena(nova, ultima!.texto)
  }, [nova, rolagem, pref.lerSozinho, ultima, ouvirCena])

  const chamarMestre = useCallback(() => mesa.narrar((base, aoNarrar) =>
    responder(base, conexao, livros.find((l) => l.id === base.aventuraId) ?? null, livros.filter((l) => l.tipo === 'regras'), aoNarrar)), [mesa, conexao, livros])

  const esperando = c.situacao === 'jogando' && p.pv > 0 && !c.opcoes.length
  const iniciou = useRef(false)
  useEffect(() => {
    if (iniciou.current) return
    iniciou.current = true
    if (esperando) void chamarMestre()
  }, [esperando, chamarMestre])

  // A leitura começa na ação do jogador, e não no fim do texto. Ao voltar, a tela já abre nesse ponto.
  const ultimaAcao = cap.mensagens.findLast((m) => m.autor === 'jogador')?.id
  const chegou = useRef(false)
  useEffect(() => {
    const falas = document.querySelectorAll('.conversa > .fala.jogador')
    if (rolagem || !falas.length) return
    falas[falas.length - 1].scrollIntoView({ behavior: !chegou.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    chegou.current = true
  }, [ultimaAcao, rolagem])

  const jogar = async (o: Opcao) => {
    if (mesa.ocupado) return
    const { campanha, rolagem: r } = agir(c, o)
    calar()
    setTexto('')
    setClima(undefined)
    if (r) setRolagem({ r, texto: o.texto, antes: c })
    await mesa.guardar(campanha)
    void chamarMestre()
  }
  const enviar = async () => {
    const t = texto.trim()
    if (!t || mesa.ocupado) return
    mesa.mudar({ ocupado: 'entendendo', erro: null })
    try {
      const o = await entender(c, conexao, t)
      mesa.mudar({ ocupado: '' })
      if (vivo.current) await jogar(o)
    } catch (e) { mesa.mudar({ ocupado: '', erro: { texto: mensagemDe(e), causa: e } }) }
  }
  const resistir = async () => {
    const { campanha, rolagem: r } = resistirMorte(c)
    setRolagem({ r, texto: 'Resistir à morte', antes: c })
    await mesa.guardar(campanha)
    if (campanha.situacao === 'jogando' && campanha.personagem.pv > 0) void chamarMestre()
  }
  const proximo = async () => { await mesa.guardar(abrirCapitulo(c, titulos[c.capitulos.length])); void chamarMestre() }
  const retratar = (id: string, imagem: string) => void mesa.guardar({
    ...mesa.c, personagem: id === 'heroi' ? { ...mesa.c.personagem, retrato: imagem } : mesa.c.personagem,
    companheiros: mesa.c.companheiros.map((x) => (x.id === id ? { ...x, retrato: imagem } : x)),
    diario: { ...mesa.c.diario, pessoas: mesa.c.diario.pessoas.map((x) => (mesmoNome(x.nome, id) ? { ...x, retrato: imagem } : x)) },
  })
  const rostos = rostosDe(c)
  // O dado ainda está rolando: a vida mostrada é a de antes, para não entregar o resultado.
  const visto = rolagem ? rolagem.antes.personagem : p
  const preparando = !!livro && !feitoPorIA(livro.id) && !cap.plano
  // Cada jogada já foi salva: sair é só voltar ao início.
  const sair = () => ir('')
  const religarLivro = async () => { try { if (await importarLivro('aventura', livros)) { mesa.mudar({ erro: null }); await recarregar() } } catch (e) { mesa.mudar({ erro: { texto: mensagemDe(e), causa: new FaltaLivro() } }) } }

  const caido = c.situacao === 'jogando' && p.pv === 0
  // Enquanto o dado rola, a resposta do mestre fica guardada para não estragar a surpresa.
  const visiveis = rolagem ? cap.mensagens.slice(0, cap.mensagens.findLastIndex((m) => m.autor === 'jogador') + 1).slice(0, -1) : cap.mensagens.filter((m) => m.id !== nova)
  const escrita = nova ? cap.mensagens.find((m) => m.id === nova)?.texto ?? '' : parcial
  const livreParaAgir = !rolagem && !ocupado && !nova
  const botoes: [Aba, string, typeof UserRound][] = [['ficha', 'Ficha', UserRound], ['mochila', 'Mochila', Backpack], ...(c.companheiros.length ? [['grupo', 'Grupo', Users] as [Aba, string, typeof UserRound]] : []), ['missoes', 'Diário', ScrollText], ['mapa', 'Mapa', IconeMapa]]

  return (
    <div className="mesa" data-clima={clima}>
      <header className="topo-jogo">
        <button className="link" onClick={sair}><ArrowLeft size={18} /> Salvar e sair</button>
        <button className="vida" onClick={() => setAba('ficha')} aria-label={`${visto.pv} de ${visto.pvMax} de vida`}><Heart size={16} /> {visto.pv}/{visto.pvMax}</button>
        <button className="icone som" onClick={() => setLendo(true)} aria-label="Leitura e som" title="Leitura e som"><AudioLines size={20} /></button>
        <nav aria-label="Personagem">{botoes.map(([a, nome, I]) => <button key={a} onClick={() => setAba(a)}><I size={18} /><span>{nome}</span></button>)}</nav>
      </header>

      <main className="conversa">
        <div className="abertura"><p>Capítulo {cap.n}</p><h1>{cap.titulo}</h1></div>
        {visiveis.map((m) => <Fala key={m.id} m={m} rostos={rostos}>{m.id === ultima?.id && <button className="link ouvir" onClick={() => (falando === m.id ? calar() : ouvirCena(m.id, m.texto))}>{falando === m.id ? <><Square size={15} /> Parar</> : <><Volume2 size={17} /> Ouvir</>}</button>}</Fala>)}
        {erroVoz && <p className="erro" role="alert">{erroVoz}</p>}
        {!rolagem && escrita && <Digitando rostos={rostos} texto={escrita} completo={!!nova} aoTerminar={() => setLida(nova ?? undefined)} />}
        {!rolagem && ocupado && !escrita && <p className="pensando" role="status">{ocupado === 'entendendo' ? 'O mestre considera sua ideia' : preparando ? 'O mestre está lendo o capítulo e preparando as missões' : 'O mestre está narrando'}<i /><i /><i /></p>}

        {livreParaAgir && <>
          {modoDe(c, conexao, livro) === 'roteiro' && <p className="ajuda centro">Você está jogando sem IA, com um roteiro fixo. <a href="#/configuracoes">Conectar minha IA</a></p>}
          {erro && <div className="recado" role="alert"><p>{erro.texto}</p><div className="acoes">
            {erro.tipo === 'livro' ? <button className="botao principal" onClick={religarLivro}>Importar arquivo</button> : erro.tipo === 'conexao' ? <button className="botao principal" onClick={() => ir('configuracoes')}>Conectar minha conta</button> : esperando && <button className="botao principal" onClick={() => chamarMestre()}>Tentar de novo</button>}
          </div></div>}
          {!erro && esperando && <div className="acoes"><button className="botao principal" onClick={() => chamarMestre()}>Continuar a história</button></div>}

          {c.situacao === 'jogando' && p.pv > 0 && c.opcoes.length > 0 && <section className="decisao" aria-label="O que você faz?">
            {c.combate && <div className="luta"><h2>Rodada {c.combate.rodada}</h2><ul>{c.combate.inimigos.map((x) => <li key={x.id} className={x.pv ? '' : 'derrotado'}><strong>{x.nome}</strong>{x.pv ? <Barra pv={x.pv} max={x.pvMax} nome={x.nome} /> : <span className="fraco">Derrotado</span>}</li>)}</ul></div>}
            <h2>O que você faz?</h2>
            {c.opcoes.map((o, i) => { const b = bonusDaOpcao(p, o); return (
              <button key={i} className="opcao" onClick={() => jogar(o)}><span>{o.texto}</span><span className="teste">{o.acao === 'defender' ? <span>Fica mais difícil de acertar você nesta rodada</span> : <><b>{nomeTeste(o)} {comSinal(b)}</b><span>{chance(b, o.cd)}% de chance</span></>}</span></button>
            ) })}
            <form className="livre" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
              <textarea ref={entrada} rows={1} aria-label="Escreva outra ação" placeholder="Ou escreva o que você quer fazer" maxLength={600} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void enviar() } }} />
              <button className="enviar" disabled={!texto.trim()} aria-label="Fazer isso"><SendHorizontal size={20} /></button>
            </form>
          </section>}

          {caido && <section className="recado"><h2>Você está entre a vida e a morte</h2><p>Tire 10 ou mais para resistir. Três sucessos levantam você. Três falhas encerram a história.</p><p className="morte">{c.morte.sucessos} de 3 sucessos, {c.morte.falhas} de 3 falhas</p><div className="acoes"><button className="botao principal" onClick={resistir}>Resistir à morte</button></div></section>}
          {c.situacao === 'subir-nivel' && <section className="recado"><h2>{cap.concluido ? 'Capítulo concluído' : 'Missão cumprida'}</h2><p>{p.nome} chega ao nível {p.nivel + 1} e recupera toda a vida. Escolha um atributo para melhorar.</p><div className="grade tres">{ATRIBUTOS.map((a) => <button key={a} className="cartao compacto" disabled={p.atributos[a] >= 20} onClick={() => mesa.guardar(subirNivel(c, a, ultimoCapitulo(c, livro)))}><strong>{NOME_ATRIBUTO[a]}</strong><span>{p.atributos[a]} para {p.atributos[a] + 1}</span></button>)}</div></section>}
          {c.situacao === 'entre-capitulos' && <section className="recado"><h2>A história continua</h2><p>O capítulo ficou guardado no Diário, para reler quando quiser.</p><div className="acoes"><button className="botao" onClick={sair}>Parar por hoje</button><button className="botao principal" onClick={proximo}>Começar capítulo {cap.n + 1}</button></div></section>}
          {c.situacao === 'fim' && <section className="recado"><h2>Fim da aventura</h2><p>{p.nome} chegou ao fim desta história, no nível {p.nivel}. Todos os capítulos continuam aqui.</p><div className="acoes"><button className="botao" onClick={() => setAba('capitulos')}>Reler capítulos</button><button className="botao principal" onClick={sair}>Voltar ao início</button></div></section>}
          {c.situacao === 'morto' && <section className="recado"><h2>{p.nome} caiu</h2><p>Nem toda história termina com um retorno. Esta fica guardada nas suas campanhas.</p><div className="acoes"><button className="botao" onClick={() => setAba('capitulos')}>Ver capítulos</button><button className="botao principal" onClick={sair}>Voltar ao início</button></div></section>}
        </>}
        <div className="fim-conversa" />
      </main>

      {rolagem && <Rolando r={rolagem.r} texto={rolagem.texto} aoFechar={() => { setClima(rolagem.r.sucesso ? 'sucesso' : 'falha'); setRolagem(null) }} />}
      {aba && <Painel conexao={conexao} aoRetratar={retratar} c={c} aba={aba} setAba={setAba} titulos={titulos} aoFechar={() => setAba(null)} usar={(t) => { setAba(null); setTexto(t); setTimeout(() => entrada.current?.focus(), 50) }} reler={(x) => { setAba(null); setRelendo(x) }} />}
      {lendo && <Janela titulo="Leitura e som" estreita aoFechar={() => setLendo(false)}><Leitura /></Janela>}
      {lembrar && <Janela titulo="Anteriormente" estreita aoFechar={() => setLembrar(false)}>
        <div className="ate-aqui">{ultimasCenas(c, 4).map((x, i) => <p key={i}>{x}</p>)}</div>
        {c.diario.lugar && <p className="centro">Você está em <strong>{c.diario.lugar}</strong>{c.diario.momento && `, ${c.diario.momento}`}.</p>}
        {c.diario.missoes.some((m) => m.situacao === 'ativa') && <p className="centro fraco">Em aberto: {c.diario.missoes.filter((m) => m.situacao === 'ativa').slice(-3).map((m) => m.titulo).join('; ')}</p>}
        <div className="acoes"><button className="botao principal" onClick={() => setLembrar(false)}>Continuar a história</button></div>
      </Janela>}
      {relendo && <Janela titulo={relendo.titulo} aoFechar={() => { setRelendo(null); setAba('capitulos') }}><div className="releitura">{relendo.mensagens.map((m) => <Fala key={m.id} m={m} rostos={rostos} />)}</div></Janela>}
    </div>
  )
}
