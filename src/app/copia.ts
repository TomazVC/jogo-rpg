import type { Campanha } from '../tipos'
import { livros } from '../motor/armazem'
import { exportar } from '../motor/arquivo'
import { ponte } from './ponte'

export const nomeArquivo = (c: Campanha) => `${c.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60) || 'campanha'}.json`
/** Cada campanha tem um arquivo só, sempre com a última jogada. */
const nomeCopia = (c: Campanha) => nomeArquivo(c).replace('.json', `-${c.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toLowerCase() || 'x'}.json`)

export const textoDe = async (c: Campanha) => exportar(c, await livros.ler(c.aventuraId).catch(() => null))

const esperas = new Map<string, ReturnType<typeof setTimeout>>()
/** Só os aplicativos conseguem gravar sozinhos fora do jogo. Uma falha aqui nunca atrapalha a partida. */
export function agendarCopia(c: Campanha) {
  if (!ponte?.guardarCopia) return
  clearTimeout(esperas.get(c.id))
  esperas.set(c.id, setTimeout(() => { void textoDe(c).then((t) => ponte!.guardarCopia!(nomeCopia(c), t)).catch(() => {}) }, 1200))
}
export function apagarCopia(c: Campanha) {
  clearTimeout(esperas.get(c.id))
  void ponte?.guardarCopia?.(nomeCopia(c), null).catch(() => {})
}

/** Guarda um arquivo onde a pessoa escolher. */
export async function baixar(c: Campanha) {
  const texto = await textoDe(c), nome = nomeArquivo(c)
  if (ponte?.salvarArquivo) { await ponte.salvarArquivo(nome, texto); return }
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const arquivoDe = (texto: string, nome: string) => new File([texto], nome, { type: 'application/json' })
export const podeEnviar = () => !!ponte?.compartilhar || (!ponte && !!navigator.canShare?.({ files: [arquivoDe('{}', 'x.json')] }))
/** Abre a tela de compartilhar do aparelho: Quick Share, Drive, e-mail, WhatsApp. */
export async function enviar(c: Campanha) {
  const texto = await textoDe(c), nome = nomeArquivo(c)
  if (ponte?.compartilhar) return ponte.compartilhar(nome, texto)
  await navigator.share({ files: [arquivoDe(texto, nome)] }).catch((e: Error) => { if (e.name !== 'AbortError') throw e })
}
