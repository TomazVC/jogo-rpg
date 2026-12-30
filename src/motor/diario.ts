import type { Campanha, Diario, Lugar, Missao, Pessoa, Plano, Turno } from '../tipos'

/** O laço vai de 1 a 5. Qualquer outro valor quer dizer que nada mudou. */
export const lacoValido = (x: unknown) => (typeof x === 'number' && x >= 1 && x <= 5 ? Math.round(x) : undefined)

export const diarioVazio = (): Diario => ({ lugar: '', momento: '', missoes: [], pessoas: [], lugares: [], avanco: 0 })

export const normal = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

const ARTIGO = /^(?:o|a|os|as|um|uma|the|dona|dom|capita|capitao|xerife|mestre|mestra|velho|velha|lorde|lady|senhor|senhora) /
/** O nome sem título, para reconhecer a pessoa no meio de um texto. */
export const chamado = (nome: string) => normal(nome).replace(ARTIGO, '').split(' ')[0]
/** "Capitã Imdra" e "Imdra Arlaggath" são a mesma pessoa. Dois sobrenomes diferentes, não. */
export function mesmoNome(a: string, b: string): boolean {
  const [x, y] = [a, b].map((t) => normal(t).replace(ARTIGO, '').split(' ').filter(Boolean))
  if (!x.length || !y.length) return false
  const [menor, maior] = x.length <= y.length ? [x, y] : [y, x]
  return menor.every((p, i) => maior[i] === p)
}

const RUMO: Record<string, [number, number]> = { norte: [0, -1], sul: [0, 1], leste: [1, 0], oeste: [-1, 0], nordeste: [0.7, -0.7], noroeste: [-0.7, -0.7], sudeste: [0.7, 0.7], sudoeste: [-0.7, 0.7] }

/** Escolhe um ponto livre no mapa, perto de onde a pessoa estava e na direção contada. */
export function posicionar(lugares: Lugar[], de: Lugar | undefined, direcao = ''): { x: number; y: number } {
  if (!de) return { x: 0, y: 0 }
  const rumo = RUMO[normal(direcao)]
  const base = rumo ? Math.atan2(rumo[1], rumo[0]) : lugares.length * 2.4
  for (let raio = 100; ; raio += 45) for (const giro of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
    const x = Math.round(de.x + Math.cos(base + giro) * raio), y = Math.round(de.y + Math.sin(base + giro) * raio)
    if (lugares.every((l) => Math.hypot(l.x - x, (l.y - y) * 1.4) >= 88)) return { x, y }
  }
}

/** Junta ao diário o que mudou na cena. Fatos fixos, como o jeito de falar e a morte de alguém, não são reescritos. */
export function anotar(c: Campanha, t: Turno): { diario: Diario; plano?: Plano; avisos: string[]; cumpriu: boolean } {
  const d = c.diario
  const cap = c.capitulos[c.capitulos.length - 1]
  const avisos: string[] = []
  let plano = cap.plano, cumpriu = false, andou = false

  const missoes = [...d.missoes]
  for (const m of t.missoes ?? []) {
    if (!m?.titulo?.trim()) continue
    const i = missoes.findIndex((x) => normal(x.titulo) === normal(m.titulo))
    const antes = missoes[i]
    if (antes && antes.situacao !== 'ativa') continue
    const nova: Missao = { titulo: antes?.titulo ?? m.titulo.trim().slice(0, 120), objetivo: m.objetivo?.trim().slice(0, 400) || antes?.objetivo || '', situacao: ['concluida', 'falhou'].includes(m.situacao) ? m.situacao : 'ativa' }
    if (antes) missoes[i] = nova
    else missoes.push(nova)
    if (nova.situacao !== antes?.situacao) {
      andou = true
      avisos.push(`${nova.situacao === 'ativa' ? 'Nova missão' : nova.situacao === 'concluida' ? 'Missão concluída' : 'Missão perdida'}: ${nova.titulo}`)
    }
    // Uma missão perdida também resolve o assunto do capítulo: a história segue com a perda.
    const alvo = plano?.missoes[m.plano - 1]
    if (plano && alvo && !alvo.feita && nova.situacao !== 'ativa') {
      plano = { ...plano, missoes: plano.missoes.map((x) => (x === alvo ? { ...x, feita: true } : x)) }
      if (nova.situacao === 'concluida') cumpriu = true
    }
  }

  const pessoas = [...d.pessoas]
  for (const p of t.pessoas ?? []) {
    if (!p?.nome?.trim() || mesmoNome(p.nome, c.personagem.nome) || c.companheiros.some((x) => mesmoNome(x.nome, p.nome))) continue
    const i = pessoas.findIndex((x) => mesmoNome(x.nome, p.nome))
    const a = pessoas[i]
    const nova: Pessoa = {
      ...a, nome: a && a.nome.length >= p.nome.trim().length ? a.nome : p.nome.trim().slice(0, 80),
      descricao: a?.descricao || (p.descricao ?? '').slice(0, 400), fala: a?.fala || (p.fala ?? '').slice(0, 200),
      relacao: (p.relacao || a?.relacao || '').slice(0, 200), lugar: (p.lugar || a?.lugar || '').slice(0, 120),
      laco: lacoValido(p.laco) ?? a?.laco,
      situacao: a?.situacao === 'morto' || p.situacao === 'morto' ? 'morto' : p.situacao === 'sumido' ? 'sumido' : 'vivo',
    }
    if (a) pessoas[i] = nova
    else pessoas.push(nova)
  }

  let lugares = d.lugares
  let lugar = d.lugar
  const nome = t.lugar?.trim().slice(0, 80)
  if (nome) {
    const de = lugares.find((l) => normal(l.nome) === normal(d.lugar))
    const ja = lugares.find((l) => normal(l.nome) === normal(nome))
    lugar = ja?.nome ?? nome
    if (!ja) lugares = [...lugares, { nome, descricao: (t.lugar_descricao ?? '').trim().slice(0, 240), ...posicionar(lugares, de, t.direcao), ligacoes: de ? [de.nome] : [] }]
    else if (de && de !== ja && !ja.ligacoes.includes(de.nome) && !de.ligacoes.includes(ja.nome)) lugares = lugares.map((l) => (l === ja ? { ...l, ligacoes: [...l.ligacoes, de.nome] } : l))
  }

  const jogadas = cap.mensagens.filter((m) => m.autor === 'jogador').length
  return { diario: { lugar, momento: t.momento?.trim().slice(0, 120) || d.momento, missoes: missoes.slice(-80), pessoas: pessoas.slice(-80), lugares: lugares.slice(0, 80), avanco: andou ? jogadas : d.avanco }, plano, avisos, cumpriu }
}
