import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Campanha, Capitulo } from '../tipos'
import { ATRIBUTOS } from '../tipos'
import cidade from '../arte/cidade.webp'
import type { NomeIcone } from '../arte/icones'
import type { Conexao } from '../ia/conexao'
import { defesaDe } from '../motor/combate'
import { NOME_ATRIBUTO, PERICIAS, bonusDe, comSinal, modificador, proficiencia } from '../motor/regras'
import { type Elenco, figuraDoItem, iconeDaHabilidade } from '../ui/elenco'
import { Icone, Laco, Titulo } from '../ui/Icone'
import { Mapa } from '../ui/Mapa'
import { Busto } from '../ui/Retrato'
import { RetratoIA } from '../ui/RetratoIA'
import { Historia, Missoes, Pessoas } from './Diario'

export type Aba = 'ficha' | 'mochila' | 'grupo' | 'missoes' | 'capitulos' | 'mapa'
const ABAS: [Aba, string][] = [['ficha', 'Ficha'], ['mochila', 'Mochila'], ['grupo', 'Grupo'], ['missoes', 'Missões'], ['capitulos', 'Capítulos'], ['mapa', 'Mapa']]

export function Medida({ nome, valor, max, cor = '' }: { nome: string; valor: number; max: number; cor?: '' | 'missao' | 'amigo' }) {
  return <div className={`medida ${cor}`} role="meter" aria-label={nome} aria-valuenow={valor} aria-valuemin={0} aria-valuemax={max}><span>{nome}</span><b>{valor} / {max}</b><i><i style={{ width: `${max ? (valor / max) * 100 : 0}%` }} /></i></div>
}

/** Quadros lado a lado. O escolhido abre os detalhes logo abaixo. */
function Grade({ itens, vazio, usar }: { itens: { nome: string; descricao: string; figura: ReactNode }[]; vazio: string; usar?: (nome: string) => void }) {
  const [qual, setQual] = useState(0)
  const detalhe = useRef<HTMLDivElement>(null)
  const abrir = (i: number) => { setQual(i); requestAnimationFrame(() => detalhe.current?.scrollIntoView({ block: 'nearest' })) }
  const x = itens[Math.min(qual, itens.length - 1)]
  if (!x) return <p className="ajuda centro">{vazio}</p>
  return <>
    <div className="quadros">{itens.map((y, i) => <button key={i} aria-pressed={y === x} onClick={() => abrir(i)}>{y.figura}<span>{y.nome}</span></button>)}</div>
    <div className="detalhe-item" ref={detalhe} aria-live="polite">{x.figura}<div><strong>{x.nome}</strong><p>{x.descricao}</p></div>{usar && <button className="botao pequeno" onClick={() => usar(x.nome)}>Usar</button>}</div>
  </>
}
const figura = (f: { img: string } | { icone: NomeIcone }) => <span className="figura">{'img' in f ? <img src={f.img} alt="" /> : <Icone nome={f.icone} tamanho={36} />}</span>

export function Ficha({ c, elenco, aba, setAba, titulos, conexao, aoRetratar, usar, reler, aoFechar }: { c: Campanha; elenco: Elenco; aba: Aba; setAba: (a: Aba) => void; titulos: string[]; conexao: Conexao | null; aoRetratar: (id: string, imagem?: string) => void; usar: (t: string) => void; reler: (x: Capitulo) => void; aoFechar: () => void }) {
  const p = c.personagem, { missoes } = c.diario
  const ref = useRef<HTMLDialogElement>(null), rolo = useRef<HTMLDivElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  // Trocar de parte volta ao começo dela, sem perder as abas de vista.
  const trocar = (a: Aba) => { setAba(a); const n = rolo.current; if (n) { const y = n.getBoundingClientRect().top; if (y < 60) ref.current!.scrollTop += y - 64; n.scrollTop = 0 } }
  const usavel = c.situacao === 'jogando' && c.opcoes.length > 0 ? (nome: string) => usar(`Uso ${nome} para `) : undefined
  const feitas = missoes.filter((m) => m.situacao !== 'ativa').length

  return (
    <dialog ref={ref} className="ficha" aria-label={`Ficha de ${p.nome}`} onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); aoFechar() }}>
      <section className="capa">
        <img className="cena" src={cidade} alt="" />
        <Busto rosto={elenco.heroi} />
        <div className="cartela">
          <h1 className={p.nome.length > 12 ? 'longo' : ''}>{p.nome}</h1><p>{p.classe.nome}, nível {p.nivel}</p>
          <Medida nome="Vida" valor={p.pv} max={p.pvMax} />
          {missoes.length > 0 && <Medida nome="Missões" valor={feitas} max={missoes.length} cor="missao" />}
          <div className="contas"><span title="Defesa" aria-label={`Defesa ${defesaDe(p)}`}><Icone nome="escudo" tamanho={20} />{defesaDe(p)}</span><span title="Ouro" aria-label={`${p.ouro} de ouro`}><Icone nome="ouro" tamanho={20} />{p.ouro}</span></div>
        </div>
      </section>
      {c.companheiros.length > 0 && <section className="junto" aria-label="Quem viaja com você">{c.companheiros.map((x, i) => <button key={x.id} onClick={() => trocar('grupo')}><Busto rosto={elenco.companheiros[i]} /><span><strong>{x.nome}</strong><span>{x.pv} de {x.pvMax} de vida</span><Laco valor={x.laco ?? 3} /></span></button>)}</section>}
      <nav className="abas-ficha" aria-label="Partes da ficha">{ABAS.map(([a, nome]) => <button key={a} aria-current={a === aba ? 'page' : undefined} onClick={() => trocar(a)}><Icone nome={a} tamanho={25} />{nome}</button>)}</nav>
      <div className="parte" ref={rolo}><div>
        {aba === 'ficha' && <>
          <dl className="atributos">{ATRIBUTOS.map((a) => <div key={a} title={`${NOME_ATRIBUTO[a]} ${p.atributos[a]}`}><dt aria-label={NOME_ATRIBUTO[a]}>{NOME_ATRIBUTO[a].slice(0, 3)}</dt><dd>{comSinal(modificador(p.atributos[a]))}</dd></div>)}</dl>
          <Titulo>Habilidades</Titulo>
          <Grade itens={p.classe.habilidades.map((h) => ({ ...h, figura: figura({ icone: iconeDaHabilidade(h) }) }))} vazio="Sua classe não tem habilidades." usar={usavel} />
          <p><b>Perícias treinadas:</b> {p.classe.pericias.map((x) => `${x} ${comSinal(bonusDe(p, PERICIAS[x], x))}`).join(', ')}. O treino soma {comSinal(proficiencia(p.nivel))} ao atributo.</p>
          <p><b>O que move {p.nome}:</b> {p.motivacao}</p>
          <p>{p.descricao}</p>
          <div className="acoes"><RetratoIA conexao={conexao} quem={`${p.nome}: ${p.descricao}\nClasse: ${p.classe.nome}`} rosto={elenco.heroi} aoCriar={(i) => aoRetratar('heroi', i)} /></div>
        </>}
        {aba === 'mochila' && <><Titulo>Mochila</Titulo><Grade itens={p.itens.map((x) => ({ ...x, figura: figura(figuraDoItem(x.nome)) }))} vazio="A mochila está vazia. O que você encontrar aparece aqui." usar={usavel} /></>}
        {aba === 'grupo' && <>
          {c.companheiros.length > 0 && <><Titulo>Companheiros</Titulo><div className="amigos">{c.companheiros.map((x, i) => (
            <section key={x.id}><Busto rosto={elenco.companheiros[i]} /><h3>{x.nome}</h3><span className="fraco">{x.pv} de {x.pvMax} de vida</span><Laco valor={x.laco ?? 3} /><p>{x.descricao}</p>
              <RetratoIA conexao={conexao} quem={`${x.tipo === 'animal' ? 'Animal' : 'Aventureiro'} ${x.nome}: ${x.descricao}`} rosto={elenco.companheiros[i]} aoCriar={(img) => aoRetratar(x.id, img)} /></section>
          ))}</div></>}
          <Titulo>Quem você conhece</Titulo>
          <Pessoas c={c} elenco={elenco} conexao={conexao} aoRetratar={aoRetratar} />
        </>}
        {aba === 'missoes' && <><Titulo>Missões</Titulo><Missoes c={c} /></>}
        {aba === 'capitulos' && <><Titulo>Capítulos</Titulo><Historia c={c} titulos={titulos} reler={reler} /></>}
        {aba === 'mapa' && <><Titulo>Mapa</Titulo><Mapa d={c.diario} /></>}
      </div></div>
      <footer><button className="botao principal grande" onClick={aoFechar}>Voltar à história</button></footer>
    </dialog>
  )
}
