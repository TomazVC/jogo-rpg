// Gera os ícones dos aplicativos a partir de public/logo.svg. Rode quando o logo mudar.
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const logo = await readFile('public/logo.svg')
const FUNDO = '#303455'
const desenhar = (lado, ocupa, fundo = { r: 0, g: 0, b: 0, alpha: 0 }) => {
  const dentro = Math.round(lado * ocupa), borda = Math.floor((lado - dentro) / 2)
  return sharp(logo, { density: 1200 }).resize(dentro, dentro).extend({ top: borda, left: borda, bottom: lado - dentro - borda, right: lado - dentro - borda, background: fundo }).flatten(fundo.alpha === 0 ? false : { background: fundo }).png()
}
await desenhar(512, 0.96).toFile('build/icon.png')
for (const [nome, escala] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const pasta = `android/app/src/main/res/mipmap-${nome}`
  await desenhar(108 * escala, 0.56).toFile(`${pasta}/ic_launcher_foreground.png`)
  for (const n of ['ic_launcher', 'ic_launcher_round']) await desenhar(48 * escala, 0.72, FUNDO).toFile(`${pasta}/${n}.png`)
}
