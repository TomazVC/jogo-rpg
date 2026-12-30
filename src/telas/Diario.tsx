import { useState } from 'react'
import { FileDown, Send } from 'lucide-react'
import type { Campanha, Capitulo } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { baixar, enviar, podeEnviar } from '../app/copia'
import { capituloAtual } from '../motor/regras'
import type { Elenco } from '../ui/elenco'
import { Laco } from '../ui/Icone'
import { Arco } from '../ui/Retrato'
import { RetratoIA } from '../ui/RetratoIA'
import { mensagemDe } from '../ui/pecas'

const Losango = ({ situacao }: { situacao: string }) => <i className={`losango ${situacao}`} />

export function Missoes({ c }: { c: Campanha }) {
  const ativas = c.diario.missoes.filter((m) => m.situacao === 'ativa').reverse()
  const encerradas = c.diario.missoes.filter((m) => m.situacao !== 'ativa').reverse()
  if (!c.diario.missoes.length) return <p className="ajuda centro">Nenhuma missão ainda. O que você aceitar ou descobrir na história fica anotado aqui.</p>
  return <>
    {ativas.length > 0 && <ul className="missoes">{ativas.map((m) => <li key={m.titulo}><Losango situacao="ativa" /><span><strong>{m.titulo}</strong><span>{m.objetivo}</span></span></li>)}</ul>}
    {!ativas.length && <p className="ajuda centro">Nenhuma missão em aberto.</p>}
    {encerradas.length > 0 && <><h3>Encerradas</h3><ul className="missoes">{encerradas.map((m) => <li key={m.titulo}><Losango situacao={m.situacao} /><span><strong>{m.titulo}</strong><span className={m.situacao === 'concluida' ? 'bom' : 'ruim'}>{m.situacao === 'concluida' ? 'Cumprida' : 'Perdida'}</span></span></li>)}</ul></>}
  </>
}

const RELACAO = { vivo: '', morto: 'Morreu', sumido: 'Paradeiro desconhecido' }
export function Pessoas({ c, elenco, conexao, aoRetratar }: { c: Campanha; elenco: Elenco; conexao: Conexao | null; aoRetratar: (nome: string, imagem?: string) => void }) {
  const [aberta, setAberta] = useState('')
  const lista = c.diario.pessoas.map((p, i) => ({ p, rosto: elenco.pessoas[i] })).sort((a, b) => Number(a.p.situacao === 'morto') - Number(b.p.situacao === 'morto'))
  if (!lista.length) return <p className="ajuda centro">Você ainda não conheceu ninguém. Quem aparecer na história fica guardado aqui, com o que pensa de você.</p>
  return <ul className="gente">{lista.map(({ p, rosto }) => (
    <li key={p.nome} className={p.situacao === 'morto' ? 'morto' : ''}>
      <button className="abrir" aria-expanded={aberta === p.nome} onClick={() => setAberta(aberta === p.nome ? '' : p.nome)}><Arco rosto={rosto} /><span><span className="nome-laco"><strong>{p.nome}</strong>{p.laco && p.situacao !== 'morto' && <Laco valor={p.laco} />}</span><span>{RELACAO[p.situacao] || p.relacao}</span></span></button>
      {aberta === p.nome && <div className="detalhe"><p>{p.descricao}</p>{p.lugar && p.situacao === 'vivo' && <p className="fraco">Onde está: {p.lugar}</p>}{p.fala && <p className="fraco">Jeito de falar: {p.fala}</p>}<RetratoIA conexao={conexao} quem={`${p.nome}: ${p.descricao}`} rosto={rosto} aoCriar={(i) => aoRetratar(p.nome, i)} /></div>}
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
      const x = c.capitulos[i], feito = !!x?.concluido
      return <li key={i} className={x ? '' : 'futuro'}><i className={feito ? 'losango concluida' : x ? 'losango ativa' : 'losango'}><b>{i + 1}</b></i>
        <span><strong>{x ? x.titulo || t : 'Ainda por vir'}</strong>{feito ? <><span>{x.resumo}</span><button className="link" onClick={() => reler(x)}>Reler conversa</button></> : x && <span>Em andamento</span>}</span></li>
    })}</ol>
    <div className="acoes">
      {podeEnviar() && <button className="botao" onClick={() => tentar(enviar(c))}><Send size={17} /> Enviar para outro aparelho</button>}
      <button className="botao" onClick={() => tentar(baixar(c))}><FileDown size={17} /> Exportar campanha</button>
    </div>
    <p className="ajuda centro">No outro aparelho, use Importar campanha na tela inicial. Se ela já existir lá, continua da jogada mais recente.</p>
    {erro && <p className="erro" role="alert">{erro}</p>}
  </>
}
