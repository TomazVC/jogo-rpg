/** Lê um livro em Markdown importado pelo jogador. O texto nunca sai do navegador dele, exceto os trechos enviados à IA que ele conectou. */
export interface Secao { titulo: string; caminho: string; texto: string }
export interface CapituloLivro { titulo: string; secoes: Secao[] }
export interface Livro {
  id: string
  titulo: string
  tipo: 'aventura' | 'regras'
  introducao: Secao[]
  capitulos: CapituloLivro[]
  apendices: Secao[]
  tamanho: number
}

/** Aventuras criadas pela IA viajam dentro do arquivo da campanha. Livros importados, não. */
export const feitoPorIA = (id: string) => id.startsWith('ia:')

const LIMITE_SECAO = 5000

export function lerLivro(nomeArquivo: string, md: string, tipo: Livro['tipo']): Omit<Livro, 'id'> {
  const introducao: Secao[] = []
  const capitulos: CapituloLivro[] = []
  const apendices: Secao[] = []
  let destino = introducao
  const trilha: string[] = []
  let atual: Secao | null = null
  let linhas: string[] = []

  const fechar = () => {
    const texto = linhas.join('\n').replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim()
    if (atual && texto) {
      for (let i = 0; i < texto.length; i += LIMITE_SECAO) destino.push({ ...atual, texto: texto.slice(i, i + LIMITE_SECAO) })
    }
    linhas = []
  }

  for (const linha of md.split(/\r?\n/)) {
    const m = /^(#{1,4})\s+(.+?)\s*#*$/.exec(linha)
    if (!m) { linhas.push(linha); continue }
    fechar()
    const nivel = m[1].length
    const titulo = m[2].replace(/[*_`]/g, '').trim()
    const cap = nivel === 1 && /^(?:chapter|cap[ií]tulo|part|parte)\s+[\divxlc]+\s*[:.–—-]?\s*(.*)$/i.exec(titulo)
    if (cap) {
      const c: CapituloLivro = { titulo: cap[1] || titulo, secoes: [] }
      capitulos.push(c)
      destino = c.secoes
    } else if (nivel === 1 && /^(appendix|ap[eê]ndice)/i.test(titulo)) destino = apendices
    trilha.length = nivel - 1
    trilha[nivel - 1] = titulo
    atual = { titulo, caminho: trilha.filter(Boolean).join(' > '), texto: '' }
  }
  fechar()

  const uteis = capitulos.filter((c) => c.secoes.length)
  return {
    titulo: nomeArquivo.replace(/\.(md|markdown|txt)$/i, '').replace(/_ /g, ': ').replace(/_/g, ' ').trim(),
    tipo, introducao, apendices, tamanho: md.length,
    capitulos: uteis.length ? uteis : introducao.length ? [{ titulo: 'A aventura', secoes: introducao }] : [],
  }
}

const palavras = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]{3,}/g) ?? []

/** Busca por relevância simples (BM25 reduzido), com peso maior para o título da seção. */
export function buscar(secoes: Secao[], termos: string[], limite: number): Secao[] {
  const consulta = [...new Set(termos.flatMap(palavras))]
  if (!consulta.length || !secoes.length) return []
  const docs = secoes.map((s) => {
    const conta = new Map<string, number>()
    const ps = palavras(s.texto)
    for (const p of ps) conta.set(p, (conta.get(p) ?? 0) + 1)
    return { s, conta, n: ps.length, titulo: new Set(palavras(s.caminho)) }
  })
  const media = docs.reduce((a, d) => a + d.n, 0) / docs.length || 1
  const idf = new Map(consulta.map((q) => {
    const df = docs.filter((d) => d.conta.has(q) || d.titulo.has(q)).length
    return [q, Math.log(1 + (docs.length - df + 0.5) / (df + 0.5))]
  }))
  const ordenadas = docs
    .map((d) => ({
      s: d.s,
      nota: consulta.reduce((a, q) => {
        const f = d.conta.get(q) ?? 0
        return a + idf.get(q)! * ((f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.n) / media)) + (d.titulo.has(q) ? 2 : 0))
      }, 0),
    }))
    .filter((x) => x.nota > 0)
    .sort((a, b) => b.nota - a.nota)
  return caber(ordenadas.map((x) => x.s), limite)
}

/** As seções com estes títulos, seguidas do que está dentro delas. */
export function porTitulo(secoes: Secao[], titulos: string[]): Secao[] {
  const alvo = titulos.map((t) => palavras(t).join(' ')).filter(Boolean)
  const nome = (x: string) => palavras(x).join(' ')
  return alvo.flatMap((t) => {
    const proprias = secoes.filter((x) => nome(x.titulo) === t)
    return [...proprias, ...secoes.filter((x) => !proprias.includes(x) && x.caminho.split(' > ').some((y) => nome(y) === t))]
  }).filter((x, i, todas) => todas.indexOf(x) === i)
}

export function caber(secoes: Secao[], limite: number): Secao[] {
  const saida: Secao[] = []
  let soma = 0
  for (const s of secoes) {
    if (soma + s.texto.length > limite) continue
    soma += s.texto.length
    saida.push(s)
  }
  return saida
}
