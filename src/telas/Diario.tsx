import { useState } from 'react'
import { FileDown, Send } from 'lucide-react'
import type { Campanha, Capitulo, Pessoa } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { baixar, enviar, podeEnviar } from '../app/copia'
import { capituloAtual } from '../motor/regras'
import { tracosDeTexto } from '../motor/tracos'
import { RetratoIA } from '../ui/AjudaIA'
import { Retrato } from '../ui/Retrato'
import { mensagemDe } from '../ui/pecas'

export function Missoes({ c }: { c: Campanha }) {
  const ativas = c.diario.missoes.filter((m) => m.situacao === 'ativa')
  const encerradas = c.diario.missoes.filter((m) => m.situacao !== 'ativa').reverse()
  if (!c.diario.missoes.length) return <p className="ajuda centro">Nenhuma missão ainda. O que você aceitar ou descobrir na história fica anotado aqui.</p>
  return <>
    {ativas.length > 0 && <ul className="itens">{ativas.map((m) => <li key={m.titulo}><span><strong>{m.titulo}</strong><span>{m.objetivo}</span></span></li>)}</ul>}
    {!ativas.length && <p className="ajuda centro">Nenhuma missão em aberto.</p>}
    {encerradas.length > 0 && <><h3>Encerradas</h3><ul className="itens">{encerradas.map((m) => <li key={m.titulo}><span><strong>{m.titulo}</strong><span className={m.situacao === 'concluida' ? 'selo bom' : 'selo ruim'}>{m.situacao === 'concluida' ? 'Cumprida' : 'Perdida'}</span></span></li>)}</ul></>}
  </>
}

const RELACAO = { vivo: '', morto: 'Morreu', sumido: 'Paradeiro desconhecido' }
export function Pessoas({ c, conexao, aoRetratar }: { c: Campanha; conexao: Conexao | null; aoRetratar: (nome: string, imagem: string) => void }) {
  const [aberta, setAberta] = useState('')
  const lista = [...c.diario.pessoas].sort((a, b) => Number(a.situacao === 'morto') - Number(b.situacao === 'morto'))
  if (!lista.length) return <p className="ajuda centro">Você ainda não conheceu ninguém. Quem aparecer na história fica guardado aqui, com o que pensa de você.</p>
  const rosto = (p: Pessoa) => <Retrato tracos={tracosDeTexto(`${p.descricao} ${p.nome}`)} imagem={p.retrato} nome={p.nome} />
  return <ul className="gente">{lista.map((p) => (
    <li key={p.nome} className={p.situacao === 'morto' ? 'morto' : ''}>
      <button className="abrir" aria-expanded={aberta === p.nome} onClick={() => setAberta(aberta === p.nome ? '' : p.nome)}>{rosto(p)}<span><strong>{p.nome}</strong><span>{RELACAO[p.situacao] || p.relacao}</span>{p.lugar && p.situacao === 'vivo' && <span className="fraco">{p.lugar}</span>}</span></button>
      {aberta === p.nome && <div className="detalhe"><div className="moldura menor">{rosto(p)}</div><p>{p.descricao}</p>{p.fala && <p className="fraco">Jeito de falar: {p.fala}</p>}<RetratoIA conexao={conexao} quem={`${p.nome}: ${p.descricao}`} nome={p.nome} tracos={tracosDeTexto(`${p.descricao} ${p.nome}`)} tem={!!p.retrato} aoCriar={(i) => aoRetratar(p.nome, i)} /></div>}
    </li>
  ))}</ul>
}

/** As últimas cenas, em poucas linhas. Mensagens antigas não têm resumo, então vale o começo delas. */
export function ultimasCenas(c: Campanha, n: number): string[] {
  return c.capitulos.flatMap((x) => x.mensagens).filter((m) => m.autor === 'mestre').slice(-n)
    .map((m) => m.resumo ?? (/^[\s\S]{40,220}?[.!?…](?=\s|$)/.exec(m.texto)?.[0] ?? `${m.texto.slice(0, 200)}…`))
}

export function Historia({ c, titulos, reler }: { c: Campanha; titulos: string[]; reler: (x: Capitulo) => void }) {
  const [erro, setErro] = useState('')
  const tentar = (f: Promise<unknown>) => { setErro(''); f.catch((e) => setErro(mensagemDe(e))) }
  const cenas = ultimasCenas(c, 5)
  return <>
    {cenas.length > 0 && !capituloAtual(c).concluido && <section className="ate-aqui"><h3>Até aqui</h3>{cenas.map((x, i) => <p key={i}>{x}</p>)}</section>}
    <ol className="capitulos">{titulos.map((t, i) => {
      const x = c.capitulos[i]
      return <li key={i} className={x ? '' : 'futuro'}>{x?.concluido ? <button className="cartao" onClick={() => reler(x)}><strong>{x.titulo}</strong><span>{x.resumo}</span><span className="fraco">Reler conversa</span></button> : <div className="cartao parado"><strong>{x ? t : 'Ainda por vir'}</strong>{x && <span className="fraco">Em andamento</span>}</div>}</li>
    })}</ol>
    <div className="acoes">
      {podeEnviar() && <button className="botao" onClick={() => tentar(enviar(c))}><Send size={17} /> Enviar para outro aparelho</button>}
      <button className="botao" onClick={() => tentar(baixar(c))}><FileDown size={17} /> Exportar campanha</button>
    </div>
    <p className="ajuda centro">No outro aparelho, use Importar campanha na tela inicial. Se ela já existir lá, continua da jogada mais recente.</p>
    {erro && <p className="erro" role="alert">{erro}</p>}
  </>
}
