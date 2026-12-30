import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, Check, ImageUp, PawPrint, Paintbrush, Sparkles, Upload, User, Users } from 'lucide-react'
import type { Classe, Rascunho } from '../tipos'
import { ATRIBUTOS } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { criarClasse, lerAparencia } from '../ia/mestre'
import { pintarRetrato } from '../ia/cliente'
import { lugar } from '../app/ponte'
import { ir } from '../App'
import { CLASSES, criarClasseSemIA } from '../dados/classes'
import { CAPITULOS_SINO } from '../dados/sino'
import { campanhas, rascunhos } from '../motor/armazem'
import type { Livro } from '../motor/livro'
import { SINO, criarCampanha } from '../motor/partida'
import { NOME_ATRIBUTO, comSinal, contarPalavras, modificador, novoId } from '../motor/regras'
import { tracosDeTexto } from '../motor/tracos'
import { Logo } from '../ui/Logo'
import { Retrato } from '../ui/Retrato'
import { CampoLinha, CampoPalavras, Confirmar, LIMITE, lerArquivo, mensagemDe, reduzirImagem } from '../ui/pecas'
import { importarLivro } from './Ajustes'

const PASSOS = ['Campanha', 'Aventura', 'Personagem', 'Companhia', 'Classe', 'Motivação']
const novo = (): Rascunho => ({ id: 'atual', passo: 0, nome: '', aventuraId: SINO.id, personagemNome: '', descricao: '', grupo: null, companheiros: [], classe: null, pedidoClasse: '', motivacao: '', tracos: null, tracosDe: '' })
const textoOk = (t: string) => { const n = contarPalavras(t); return n > 0 && n <= LIMITE }

/** Diz o que falta em cada passo, ou vazio se estiver tudo certo. */
function falta(r: Rascunho, passo: number, livros: Livro[]): string {
  if (passo === 0) return r.nome.trim() ? '' : 'Dê um nome à campanha.'
  if (passo === 1) return r.aventuraId === SINO.id || livros.some((l) => l.id === r.aventuraId) ? '' : 'Escolha uma aventura.'
  if (passo === 2) return !r.personagemNome.trim() ? 'Dê um nome ao personagem.' : textoOk(r.descricao) ? '' : `Descreva o personagem em até ${LIMITE} palavras.`
  if (passo === 3) return !r.grupo ? 'Escolha com quem você viaja.' : r.grupo !== 'solo' && !r.companheiros.every((c) => c.nome.trim() && textoOk(c.descricao)) ? 'Preencha o nome e a descrição de quem viaja com você.' : ''
  if (passo === 4) return r.classe ? '' : 'Escolha uma classe.'
  return textoOk(r.motivacao) ? '' : `Conte sua motivação em até ${LIMITE} palavras.`
}

export function FichaClasse({ c }: { c: Classe }) {
  return (
    <div className="ficha-classe">
      <h3>{c.nome}</h3>
      <p className="centro">{c.descricao}</p>
      <div className="pros"><ul className="bons">{c.positivos.map((x) => <li key={x}>{x}</li>)}</ul><ul className="ruins">{c.negativos.map((x) => <li key={x}>{x}</li>)}</ul></div>
      <dl className="atributos">{ATRIBUTOS.map((a) => <div key={a}><dt>{NOME_ATRIBUTO[a]}</dt><dd>{comSinal(modificador(c.atributos[a]))}</dd></div>)}</dl>
    </div>
  )
}

export function Criacao({ livros, conexao, recarregar }: { livros: Livro[]; conexao: Conexao | null; recarregar: () => Promise<void> }) {
  const [r, setR] = useState<Rascunho | null>(null)
  const [erro, setErro] = useState('')
  const [cancelar, setCancelar] = useState(false)
  const [ocupado, setOcupado] = useState('')
  const [criando, setCriando] = useState(false)
  const [proposta, setProposta] = useState<Classe | null>(null)
  const recusadas = useRef<string[]>([])
  const encerrado = useRef(false)
  const titulo = useRef<HTMLHeadingElement>(null)

  useEffect(() => { rascunhos.ler('atual').then((x) => setR(x ?? novo()), () => setR(novo())) }, [])
  useEffect(() => { if (r && !encerrado.current) void rascunhos.salvar(r).catch(() => {}) }, [r])

  // Relê a aparência quando a descrição ou a classe mudam; um retrato antigo não serve mais.
  const base = r ? `${r.descricao}|${r.classe?.nome ?? ''}` : ''
  useEffect(() => {
    if (!r || r.passo !== 5 || r.tracosDe === base) return
    const locais = tracosDeTexto(r.descricao, r.classe?.nome)
    setR((x) => x && { ...x, tracos: locais, tracosDe: base, retrato: undefined })
    if (conexao) lerAparencia(conexao, r.descricao, r.classe?.nome ?? '').then((t) => setR((x) => (x && x.tracosDe === base ? { ...x, tracos: t } : x)), () => {})
  }, [r, base, conexao])

  if (!r) return null
  const mudar = (x: Partial<Rascunho>) => { setErro(''); setR((v) => v && { ...v, ...x }) }
  const irPara = (passo: number) => { mudar({ passo }); scrollTo(0, 0); titulo.current?.focus() }
  const livro = livros.find((l) => l.id === r.aventuraId) ?? null

  const avancar = async () => {
    const f = falta(r, r.passo, livros)
    if (f) return setErro(f)
    if (r.passo < 5) return irPara(r.passo + 1)
    const pendente = PASSOS.findIndex((_, i) => falta(r, i, livros))
    if (pendente >= 0) { irPara(pendente); return setErro(falta(r, pendente, livros)) }
    try {
      const c = criarCampanha(r, livro, r.tracos ?? tracosDeTexto(r.descricao, r.classe?.nome))
      await campanhas.salvar(c)
      encerrado.current = true
      await rascunhos.apagar('atual')
      await recarregar()
      ir(`campanha/${c.id}`)
    } catch (e) { setErro(mensagemDe(e)) }
  }

  const escolherGrupo = (grupo: Rascunho['grupo']) => {
    if (grupo === r.grupo) return
    mudar({ grupo, companheiros: grupo === 'solo' ? [] : [{ id: novoId(), nome: '', descricao: '' }] })
  }
  const mudarComp = (id: string, x: { nome?: string; descricao?: string }) => mudar({ companheiros: r.companheiros.map((c) => (c.id === id ? { ...c, ...x } : c)) })

  const gerarClasse = async () => {
    if (!textoOk(r.pedidoClasse)) return setErro(`Descreva a classe em até ${LIMITE} palavras.`)
    if (proposta) recusadas.current.push(proposta.nome)
    setErro('')
    setOcupado('classe')
    try { setProposta(conexao ? await criarClasse(conexao, r.pedidoClasse, recusadas.current) : criarClasseSemIA(r.pedidoClasse, recusadas.current.length)) }
    catch (e) { setErro(mensagemDe(e)) }
    finally { setOcupado('') }
  }
  const importarAventura = async () => {
    try { const l = await importarLivro('aventura', livros); if (l) { await recarregar(); mudar({ aventuraId: l.id }) } } catch (e) { setErro(mensagemDe(e)) }
  }
  const enviarRetrato = async () => {
    const f = await lerArquivo('image/png,image/jpeg,image/webp')
    if (f) try { mudar({ retrato: await reduzirImagem(f) }) } catch { setErro('Não consegui abrir esta imagem. Use PNG, JPG ou WebP.') }
  }
  const pintar = async () => {
    setOcupado('retrato')
    try { mudar({ retrato: await reduzirImagem(await pintarRetrato(conexao!, `${r.descricao}\nClasse: ${r.classe?.nome}`)) }) }
    catch (e) { setErro(mensagemDe(e)) }
    finally { setOcupado('') }
  }

  const criada = r.classe && !CLASSES.some((c) => c.id === r.classe!.id) ? r.classe : null
  const TITULOS = ['Como se chama sua campanha?', 'Qual aventura você vai viver?', 'Quem é você?', 'Quem viaja com você?', 'Qual é a sua classe?', r.personagemNome || 'Seu personagem']

  return (
    <main className="pagina criacao">
      <header className="topo-criacao">
        <span className="marca-pequena"><Logo /> Vigésima</span>
        <button className="link" onClick={() => setCancelar(true)}>Cancelar criação</button>
      </header>
      <nav aria-label="Passos da criação"><ol className="passos">
        {PASSOS.map((p, i) => {
          const liberado = i <= r.passo || PASSOS.slice(0, i).every((_, j) => !falta(r, j, livros))
          return <li key={p}><button aria-current={i === r.passo ? 'step' : undefined} disabled={!liberado} className={i < r.passo ? 'feito' : ''} onClick={() => irPara(i)}><span>{p}</span></button></li>
        })}
      </ol></nav>
      <h1 ref={titulo} tabIndex={-1}>{TITULOS[r.passo]}</h1>

      {r.passo === 0 && <>
        <CampoLinha rotulo="Nome da campanha" valor={r.nome} exemplo="Os sobreviventes do norte" aoMudar={(nome) => mudar({ nome })} />
        <h2>Mundo</h2>
        <button className="cartao" aria-pressed="true"><strong>Mundo de D&amp;D</strong><span>Fantasia medieval com magia, monstros e masmorras, nas regras da quinta edição.</span></button>
      </>}

      {r.passo === 1 && <>
        <div className="grade">
          <button className="cartao" aria-pressed={r.aventuraId === SINO.id} onClick={() => mudar({ aventuraId: SINO.id })}>
            <strong>{SINO.titulo}</strong><span>Um sino toca debaixo do mar congelado, e uma vila começa a esquecer quem ama.</span><span className="fraco">{CAPITULOS_SINO.length} capítulos. Já vem com o jogo.</span>
          </button>
          {livros.filter((l) => l.tipo === 'aventura').map((l) => (
            <button key={l.id} className="cartao" aria-pressed={r.aventuraId === l.id} onClick={() => mudar({ aventuraId: l.id })}>
              <strong>{l.titulo}</strong><span className="uma-linha">{l.capitulos.map((c) => c.titulo).join(', ')}</span><span className="fraco">{l.capitulos.length} capítulos. Do seu arquivo{conexao ? '' : '. Precisa de IA conectada'}.</span>
            </button>
          ))}
          <button className="cartao tracejado" onClick={importarAventura}><strong><Upload size={18} /> Importar minha aventura</strong><span>Tem o livro em .md, como Icewind Dale? Traga o arquivo. Ele fica só neste {lugar()}.</span></button>
        </div>
        {livro && !conexao && <p className="aviso">Esta aventura precisa do mestre com IA. <a href="#/configuracoes">Conectar minha conta</a></p>}
      </>}

      {r.passo === 2 && <>
        <CampoLinha rotulo="Nome do personagem" valor={r.personagemNome} exemplo="Nara Valdrin" max={40} aoMudar={(personagemNome) => mudar({ personagemNome })} />
        <CampoPalavras rotulo="Como é o seu personagem?" ajuda="Aparência, jeito de ser, de onde vem. O retrato nasce desta descrição." linhas={8} valor={r.descricao} exemplo="Uma elfa de cabelo ruivo comprido e olhos verdes, com uma cicatriz no rosto. Fala pouco, observa muito…" aoMudar={(descricao) => mudar({ descricao })} />
      </>}

      {r.passo === 3 && <>
        <div className="grade tres">
          <button className="cartao" aria-pressed={r.grupo === 'companheiros'} onClick={() => escolherGrupo('companheiros')}><Users /><strong>Companheiros</strong><span>Até 3 aventureiros ao seu lado</span></button>
          <button className="cartao" aria-pressed={r.grupo === 'animal'} onClick={() => escolherGrupo('animal')}><PawPrint /><strong>Um animal</strong><span>Um parceiro fiel de quatro patas, ou de asas</span></button>
          <button className="cartao" aria-pressed={r.grupo === 'solo'} onClick={() => escolherGrupo('solo')}><User /><strong>Lobo solitário</strong><span>Só você e a estrada</span></button>
        </div>
        {r.companheiros.map((c, i) => (
          <fieldset key={c.id} className="bloco"><legend>{r.grupo === 'animal' ? 'Seu animal' : `Companheiro ${i + 1}`}</legend>
            <CampoLinha rotulo="Nome" valor={c.nome} max={40} aoMudar={(nome) => mudarComp(c.id, { nome })} />
            <CampoPalavras rotulo="Como é?" linhas={4} valor={c.descricao} exemplo={r.grupo === 'animal' ? 'Um lobo cinzento e velho, surdo de uma orelha…' : 'Um anão de barba longa que ri nas piores horas…'} aoMudar={(descricao) => mudarComp(c.id, { descricao })} />
            {r.companheiros.length > 1 && <button className="link" onClick={() => mudar({ companheiros: r.companheiros.filter((x) => x.id !== c.id) })}>Remover companheiro</button>}
          </fieldset>
        ))}
        {r.grupo === 'companheiros' && r.companheiros.length < 3 && <div className="acoes"><button className="botao" onClick={() => mudar({ companheiros: [...r.companheiros, { id: novoId(), nome: '', descricao: '' }] })}>Adicionar companheiro</button></div>}
      </>}

      {r.passo === 4 && <>
        <div className="abas" role="group" aria-label="Tipo de classe"><button aria-pressed={!criando} onClick={() => setCriando(false)}>Escolher uma classe</button><button aria-pressed={criando} onClick={() => setCriando(true)}>Criar a minha</button></div>
        {!criando ? <>
          <div className="grade classes">
            {[...(criada ? [criada] : []), ...CLASSES].map((c) => <button key={c.id} className="cartao compacto" aria-pressed={r.classe?.id === c.id} onClick={() => mudar({ classe: c })}><strong>{c.nome}</strong></button>)}
          </div>
          {r.classe ? <FichaClasse c={r.classe} /> : <p className="ajuda centro">Toque em uma classe para ver os pontos fortes e fracos.</p>}
        </> : <>
          <CampoPalavras rotulo="Descreva a classe que você imagina" ajuda={conexao ? 'O mestre cria o nome, as características e as habilidades.' : 'Sem IA conectada, o jogo combina as classes que mais se parecem com a sua ideia.'} valor={r.pedidoClasse} exemplo="Alguém que luta com correntes e conversa com os mortos…" aoMudar={(pedidoClasse) => mudar({ pedidoClasse })} />
          {proposta && <FichaClasse c={proposta} />}
          <div className="acoes" aria-busy={ocupado === 'classe'}>
            {proposta && <button className="botao principal" disabled={!!ocupado} onClick={() => { mudar({ classe: proposta }); setProposta(null); setCriando(false) }}><Check size={17} /> Aceitar classe</button>}
            <button className={proposta ? 'botao' : 'botao principal'} disabled={!!ocupado} onClick={gerarClasse}><Sparkles size={17} /> {ocupado === 'classe' ? 'Criando a classe…' : proposta ? 'Rejeitar e criar outra' : 'Criar classe'}</button>
          </div>
        </>}
      </>}

      {r.passo === 5 && r.tracos && <>
        <div className={ocupado === 'retrato' ? 'moldura pintando' : 'moldura'}><Retrato tracos={r.tracos} imagem={r.retrato} nome={r.personagemNome} /></div>
        <p className="centro fraco">{r.classe?.nome}</p>
        <div className="acoes">
          {conexao?.provedor === 'openai' && !conexao.conta && <button className="botao" disabled={!!ocupado} onClick={pintar}><Paintbrush size={17} /> {ocupado === 'retrato' ? 'Pintando…' : 'Pintar com IA'}</button>}
          <button className="botao" onClick={enviarRetrato}><ImageUp size={17} /> Usar minha imagem</button>
          {r.retrato && <button className="botao" onClick={() => mudar({ retrato: undefined })}>Voltar ao desenho</button>}
        </div>
        <CampoPalavras rotulo="O que te motiva e quais são seus objetivos?" ajuda="Em até 3 frases, conte por que você está nesta aventura ou o que a provocou." linhas={5} valor={r.motivacao} exemplo="Meu irmão veio para o norte e parou de escrever. Vou encontrá-lo, vivo ou não." aoMudar={(motivacao) => mudar({ motivacao })} />
      </>}

      <p className="erro" role="alert">{erro}</p>
      <div className="acoes navegar">
        {r.passo > 0 && <button className="botao" onClick={() => irPara(r.passo - 1)}><ArrowLeft size={17} /> Voltar</button>}
        <button className="botao principal" disabled={!!ocupado} onClick={avancar}>{r.passo === 5 ? <><BookOpen size={17} /> Concluir e começar</> : 'Continuar'}</button>
      </div>
      {cancelar && <Confirmar titulo="Cancelar criação" texto="Tudo o que você preencheu neste personagem será descartado." sim="Descartar personagem" aoNao={() => setCancelar(false)} aoSim={async () => { encerrado.current = true; await rascunhos.apagar('atual').catch(() => {}); ir('') }} />}
    </main>
  )
}
