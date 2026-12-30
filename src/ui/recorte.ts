export interface Caixa { x: number; y: number; w: number; h: number }

/**
 * Solta a figura de um fundo liso, apagando a partir das bordas, e devolve a caixa em volta dela.
 * Se o fundo não for liso, não mexe em nada e devolve null: a imagem segue inteira.
 */
export function soltarDoFundo(d: Uint8ClampedArray, w: number, h: number): Caixa | null {
  const alfa = (i: number) => d[i * 4 + 3]
  const borda: number[] = []
  for (let x = 0; x < w; x++) borda.push(x)
  // A base costuma tocar a figura, então as laterais contam só até dois terços da altura.
  for (let y = 1; y < h * 0.66; y++) borda.push(y * w, y * w + w - 1)
  const vazios = borda.filter((i) => alfa(i) < 20).length
  if (vazios < borda.length * 0.8) {
    const meio = (k: number) => borda.map((i) => d[i * 4 + k]).sort((a, b) => a - b)[borda.length >> 1]
    const cor = [meio(0), meio(1), meio(2)]
    const longe = (i: number) => Math.hypot(d[i * 4] - cor[0], d[i * 4 + 1] - cor[1], d[i * 4 + 2] - cor[2])
    if (borda.filter((i) => longe(i) < 24).length < borda.length * 0.9) return null
    const fora = new Uint8Array(w * h), fila: number[] = []
    const visitar = (i: number) => { if (!fora[i] && longe(i) < 30) { fora[i] = 1; fila.push(i) } }
    borda.forEach(visitar)
    for (let x = 0; x < w; x++) visitar((h - 1) * w + x)
    for (let i = fila.pop(); i !== undefined; i = fila.pop()) {
      const x = i % w
      if (x) visitar(i - 1)
      if (x < w - 1) visitar(i + 1)
      if (i >= w) visitar(i - w)
      if (i < w * (h - 1)) visitar(i + w)
    }
    const apagados = fora.reduce((a, x) => a + x, 0)
    if (apagados > w * h * 0.95) return null
    for (let i = 0; i < w * h; i++) {
      if (fora[i]) { d[i * 4 + 3] = 0; continue }
      // O contorno que ainda tem um pouco do fundo fica meio transparente.
      const x = i % w
      if ((x && fora[i - 1]) || (x < w - 1 && fora[i + 1]) || (i >= w && fora[i - w]) || (i < w * (h - 1) && fora[i + w])) d[i * 4 + 3] = Math.min(255, Math.round(longe(i) * 3))
    }
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let i = 0; i < w * h; i++) if (alfa(i) > 24) { const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}
