import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AudioLines, Square, Volume2 } from 'lucide-react'
import type { Campanha, Capitulo, Opcao, Rolagem } from '../tipos'
import { ATRIBUTOS } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { titulosCapitulos } from '../ia/mestre'
import { ir } from '../App'
import type { Livro } from '../motor/livro'
import type { Mesa } from '../motor/mesa'
import { FaltaConexao, FaltaLivro, agir, entender, modoDe, responder, ultimoCapitulo } from '../motor/partida'
import { NOME_ATRIBUTO, abrirCapitulo, bonusDaOpcao, capituloAtual, chance, comSinal, resistirMorte, subirNivel } from '../motor/regras'
import { mesmoNome } from '../motor/diario'
import { feitoPorIA } from '../motor/livro'
import { mudarPreferencias, usePreferencias } from '../app/preferencias'
import { somAmbiente, somDoDado, somDoResultado } from '../app/som'
import { calar, ler, useFalando } from '../app/voz'
import { Dado } from '../ui/Dado'
import { Digitando } from '../ui/Digitando'
import { criatura, elencoDe, iconeDaOpcao } from '../ui/elenco'
import { Icone } from '../ui/Icone'
import { Arco } from '../ui/Retrato'
import { Janela, mensagemDe } from '../ui/pecas'
import { Fala, nomeTeste, resultado } from '../ui/Fala'
import { Leitura } from '../ui/Leitura'
import { ultimasCenas } from './Diario'
import { type Aba, Ficha, Medida } from './Ficha'
import { importarLivro } from './Ajustes'

/** Depois deste tempo longe, a história é relembrada antes de continuar. */
const AUSENCIA = 60 * 60_000

/** A folha do dado sobe sobre a conversa. Antes de rolar, diz o que está em jogo e ainda dá para desistir. */
function Rolando({ texto, teste, bonus, cd, r, aoRolar, aoFechar }: { texto: string; teste: string; bonus: number; cd: number; r?: Rolagem; aoRolar: () => void; aoFechar: () => void }) {
  const [parou, setParou] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  useEffect(() => { if (r) somDoDado() }, [r])
  useEffect(() => {
    if (!parou || !r) return
    somDoResultado(r.sucesso, r.critico)
    navigator.vibrate?.(r.sucesso ? 30 : [30, 60, 30])
  }, [parou, r])
  const livre = !r || parou
  return (
    <dialog ref={ref} className="rolagem" data-clima={parou && r ? (r.sucesso ? 'sucesso' : 'falha') : undefined} aria-label="Rolagem do dado" onCancel={(e) => { e.preventDefault(); if (livre) aoFechar() }} onClick={(e) => { if (livre && e.target === ref.current) aoFechar() }}>
      <div className="rolagem-corpo">
        <h2 className={parou ? 'veredito' : 'acao-rolada'}>{parou && r ? resultado(r) : texto}</h2>
        {!r && <p className="fraco">{teste} {comSinal(bonus)}. Tire {Math.min(20, Math.max(2, cd - bonus))} ou mais no dado.</p>}
        <Dado valor={r?.d20} tom={parou && r ? (r.sucesso ? 'sucesso' : 'falha') : 'neutro'} tamanho={Math.min(210, innerWidth * 0.52)} aoParar={() => setParou(true)} />
        {r && <div className="placar" aria-live="assertive">{parou ? <><p><b>{r.d20}</b> no dado, <b>{comSinal(r.bonus)}</b> de {teste}, total <b>{r.total}</b></p><p className="fraco">Precisava de {r.cd}.</p></> : <p className="fraco">{teste} {comSinal(bonus)}, precisa de {cd}</p>}</div>}
        {r ? <button className="botao principal grande" style={{ visibility: parou ? 'visible' : 'hidden' }} onClick={aoFechar}>Continuar a história</button>
          : <><button className="botao principal grande" onClick={aoRolar}>Rolar o dado</button><button className="link" onClick={aoFechar}>Escolher outra ação</button></>}
      </div>
    </dialog>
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
  const [escolha, setEscolha] = useState<Opcao | null>(null)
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
    setEscolha(null)
    const { campanha, rolagem: r } = agir(c, o)
    calar()
    setTexto('')
    setClima(undefined)
    if (r) setRolagem({ r, texto: o.texto, antes: c })
    await mesa.guardar(campanha)
    void chamarMestre()
  }
  // Numa luta, o golpe sai na hora. Fora dela, a folha do dado mostra o teste antes.
  const decidir = (o: Opcao) => (c.combate ? jogar(o) : setEscolha(o))
  const enviar = async () => {
    const t = texto.trim()
    if (!t || mesa.ocupado) return
    mesa.mudar({ ocupado: 'entendendo', erro: null })
    try {
      const o = await entender(c, conexao, t)
      mesa.mudar({ ocupado: '' })
      if (vivo.current) await decidir(o)
    } catch (e) { mesa.mudar({ ocupado: '', erro: { texto: mensagemDe(e), causa: e } }) }
  }
  const resistir = async () => {
    const { campanha, rolagem: r } = resistirMorte(c)
    setRolagem({ r, texto: 'Resistir à morte', antes: c })
    await mesa.guardar(campanha)
    if (campanha.situacao === 'jogando' && campanha.personagem.pv > 0) void chamarMestre()
  }
  const proximo = async () => { await mesa.guardar(abrirCapitulo(c, titulos[c.capitulos.length])); void chamarMestre() }
  const retratar = (id: string, imagem?: string) => void mesa.guardar({
    ...mesa.c, personagem: id === 'heroi' ? { ...mesa.c.personagem, retrato: imagem } : mesa.c.personagem,
    companheiros: mesa.c.companheiros.map((x) => (x.id === id ? { ...x, retrato: imagem } : x)),
    diario: { ...mesa.c.diario, pessoas: mesa.c.diario.pessoas.map((x) => (mesmoNome(x.nome, id) ? { ...x, retrato: imagem } : x)) },
  })
  const elenco = elencoDe(c)
  const rostos = [...elenco.companheiros, ...elenco.pessoas]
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
  const noite = pref.tema === 'noite'
  const podeEscrever = livreParaAgir && c.situacao === 'jogando' && p.pv > 0 && c.opcoes.length > 0
  const luta = rolagem ? rolagem.antes : c
  const onde = luta.combate ? `Combate, rodada ${luta.combate.rodada}` : [c.diario.lugar || `Capítulo ${cap.n}`, c.diario.momento].filter(Boolean).join(', ')

  return (
    <div className="mesa" data-clima={clima}>
      <header className="topo-jogo">
        <button className="icone" onClick={sair} aria-label="Salvar e sair" title="Salvar e sair"><Icone nome="sair" tamanho={22} /></button>
        <div className="onde"><strong>{cap.titulo}</strong><span>{onde}</span></div>
        <button className="vida" onClick={() => setAba('ficha')} aria-label={`${visto.pv} de ${visto.pvMax} de vida`}><Icone nome="vida" tamanho={21} />{visto.pv} / {visto.pvMax}</button>
        <button className="icone" onClick={() => setLendo(true)} aria-label="Leitura e som" title="Leitura e som"><AudioLines size={20} /></button>
        <button className="icone" onClick={() => mudarPreferencias({ tema: noite ? 'dia' : 'noite' })} aria-label={noite ? 'Usar cores de dia' : 'Usar cores de noite'} title={noite ? 'Dia' : 'Noite'}><Icone nome={noite ? 'sol' : 'lua'} /></button>
      </header>
      {luta.combate && <section className="luta" aria-label="Quem está na luta">
        {luta.combate.inimigos.map((x) => <div key={x.id} className={x.pv ? '' : 'derrotado'}><Arco rosto={{ nome: x.nome, cara: criatura(x.nome), animal: true }} /><Medida nome={x.nome} valor={x.pv} max={x.pvMax} /></div>)}
        {luta.companheiros.map((x, i) => <div key={x.id}><Arco rosto={elenco.companheiros[i]} /><Medida nome={x.nome} valor={x.pv} max={x.pvMax} cor="amigo" /></div>)}
      </section>}

      <main className="conversa">
        <div className="abertura"><p>Capítulo {cap.n}</p><h1>{cap.titulo}</h1></div>
        {visiveis.map((m) => <Fala key={m.id} m={m} rostos={rostos} heroi={elenco.heroi}>{m.id === ultima?.id && <button className="link ouvir" onClick={() => (falando === m.id ? calar() : ouvirCena(m.id, m.texto))}>{falando === m.id ? <><Square size={15} /> Parar</> : <><Volume2 size={17} /> Ouvir</>}</button>}</Fala>)}
        {erroVoz && <p className="erro" role="alert">{erroVoz}</p>}
        {!rolagem && escrita && <Digitando rostos={rostos} texto={escrita} completo={!!nova} aoTerminar={() => setLida(nova ?? undefined)} />}
        {!rolagem && ocupado && !escrita && <p className="pensando" role="status">{ocupado === 'entendendo' ? 'O mestre considera sua ideia' : preparando ? 'O mestre está lendo o capítulo e preparando as missões' : 'O mestre está narrando'}<i /><i /><i /></p>}

        {livreParaAgir && <>
          {modoDe(c, conexao, livro) === 'roteiro' && <p className="ajuda centro">Você está jogando sem IA, com um roteiro fixo. <a href="#/configuracoes">Conectar minha IA</a></p>}
          {erro && <div className="recado" role="alert"><p>{erro.texto}</p><div className="acoes">
            {erro.tipo === 'livro' ? <button className="botao principal" onClick={religarLivro}>Importar arquivo</button> : erro.tipo === 'conexao' ? <button className="botao principal" onClick={() => ir('configuracoes')}>Conectar minha conta</button> : esperando && <button className="botao principal" onClick={() => chamarMestre()}>Tentar de novo</button>}
          </div></div>}
          {!erro && esperando && <div className="acoes"><button className="botao principal" onClick={() => chamarMestre()}>Continuar a história</button></div>}

          {podeEscrever && <section className={c.combate ? 'decisao na-luta' : 'decisao'} aria-label="O que você faz?">
            <h2>{c.combate ? 'Sua vez' : 'O que você faz?'}</h2>
            {c.opcoes.map((o, i) => { const b = bonusDaOpcao(p, o); return (
              <button key={i} className="opcao" onClick={() => void decidir(o)}><Icone nome={iconeDaOpcao(o)} tamanho={27} /><span><strong>{o.texto}</strong><span>{o.acao === 'defender' ? 'Fica mais difícil acertar você' : `${nomeTeste(o)} ${comSinal(b)}`}</span></span>{o.acao !== 'defender' && <b aria-label={`${chance(b, o.cd)}% de chance`}>{chance(b, o.cd)}%</b>}</button>
            ) })}
          </section>}

          {caido && <section className="recado"><h2>Você está entre a vida e a morte</h2><p>Tire 10 ou mais para resistir. Três sucessos levantam você. Três falhas encerram a história.</p><p className="morte">{c.morte.sucessos} de 3 sucessos, {c.morte.falhas} de 3 falhas</p><div className="acoes"><button className="botao principal" onClick={resistir}>Resistir à morte</button></div></section>}
          {c.situacao === 'subir-nivel' && <section className="recado"><h2>{cap.concluido ? 'Capítulo concluído' : 'Missão cumprida'}</h2><p>{p.nome} chega ao nível {p.nivel + 1} e recupera toda a vida. Escolha um atributo para melhorar.</p><div className="grade tres">{ATRIBUTOS.map((a) => <button key={a} className="cartao compacto" disabled={p.atributos[a] >= 20} onClick={() => mesa.guardar(subirNivel(c, a, ultimoCapitulo(c, livro)))}><strong>{NOME_ATRIBUTO[a]}</strong><span>{p.atributos[a]} para {p.atributos[a] + 1}</span></button>)}</div></section>}
          {c.situacao === 'entre-capitulos' && <section className="recado"><h2>A história continua</h2><p>O capítulo ficou guardado em Capítulos, na sua ficha, para reler quando quiser.</p><div className="acoes"><button className="botao" onClick={sair}>Parar por hoje</button><button className="botao principal" onClick={proximo}>Começar capítulo {cap.n + 1}</button></div></section>}
          {c.situacao === 'fim' && <section className="recado"><h2>Fim da aventura</h2><p>{p.nome} chegou ao fim desta história, no nível {p.nivel}. Todos os capítulos continuam aqui.</p><div className="acoes"><button className="botao" onClick={() => setAba('capitulos')}>Reler capítulos</button><button className="botao principal" onClick={sair}>Voltar ao início</button></div></section>}
          {c.situacao === 'morto' && <section className="recado"><h2>{p.nome} caiu</h2><p>Nem toda história termina com um retorno. Esta fica guardada nas suas campanhas.</p><div className="acoes"><button className="botao" onClick={() => setAba('capitulos')}>Ver capítulos</button><button className="botao principal" onClick={sair}>Voltar ao início</button></div></section>}
        </>}
      </main>

      <form className="escrever" onSubmit={(e) => { e.preventDefault(); void enviar() }}><div>
        <button type="button" className="abrir-ficha" onClick={() => setAba('ficha')} aria-label={`Abrir a ficha de ${p.nome}`}><Arco rosto={elenco.heroi} />Ficha</button>
        <textarea ref={entrada} rows={1} aria-label="Escreva outra ação" placeholder={podeEscrever ? 'Ou escreva o que fazer' : ''} disabled={!podeEscrever} maxLength={600} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void enviar() } }} />
        <button className="enviar" disabled={!podeEscrever || !texto.trim()} aria-label="Fazer isso"><Icone nome="seta" /></button>
      </div></form>

      {(rolagem || escolha) && <Rolando texto={rolagem?.texto ?? escolha!.texto} teste={nomeTeste(rolagem?.r ?? escolha!)} bonus={rolagem?.r.bonus ?? bonusDaOpcao(p, escolha!)} cd={rolagem?.r.cd ?? escolha!.cd} r={rolagem?.r} aoRolar={() => void jogar(escolha!)} aoFechar={() => { if (rolagem) { setClima(rolagem.r.sucesso ? 'sucesso' : 'falha'); setRolagem(null) } else setEscolha(null) }} />}
      {aba && <Ficha conexao={conexao} elenco={elenco} aoRetratar={retratar} c={c} aba={aba} setAba={setAba} titulos={titulos} aoFechar={() => setAba(null)} usar={(t) => { setAba(null); setTexto(t); setTimeout(() => entrada.current?.focus(), 50) }} reler={(x) => { setAba(null); setRelendo(x) }} />}
      {lendo && <Janela titulo="Leitura e som" estreita aoFechar={() => setLendo(false)}><Leitura /></Janela>}
      {lembrar && <Janela titulo="Anteriormente" estreita aoFechar={() => setLembrar(false)}>
        <div className="ate-aqui">{ultimasCenas(c, 4).map((x, i) => <p key={i}>{x}</p>)}</div>
        {c.diario.lugar && <p className="centro">Você está em <strong>{c.diario.lugar}</strong>{c.diario.momento && `, ${c.diario.momento}`}.</p>}
        {c.diario.missoes.some((m) => m.situacao === 'ativa') && <p className="centro fraco">Em aberto: {c.diario.missoes.filter((m) => m.situacao === 'ativa').slice(-3).map((m) => m.titulo).join('; ')}</p>}
        <div className="acoes"><button className="botao principal" onClick={() => setLembrar(false)}>Continuar a história</button></div>
      </Janela>}
      {relendo && <Janela titulo={relendo.titulo} aoFechar={() => { setRelendo(null); setAba('capitulos') }}><div className="releitura">{relendo.mensagens.map((m) => <Fala key={m.id} m={m} rostos={rostos} heroi={elenco.heroi} />)}</div></Janela>}
    </div>
  )
}
