import { useId } from 'react'
import type { Tracos } from '../tipos'

/** Traço de quadrinho de fantasia: contorno a nanquim, cor chapada, sombra de borda dura e hachura. */
const TINTA = '#1d1518'
type Par = [luz: string, sombra: string]
const PELE: Record<Tracos['pele'], Par> = { clara: ['#e2b592', '#bd8468'], media: ['#c08a62', '#93583f'], escura: ['#8a5a41', '#5c3529'], verde: ['#8f9c69', '#5f6d49'], vermelha: ['#b9604e', '#833a35'], azul: ['#7b98a6', '#506a7c'], cinza: ['#a2a09c', '#73716f'] }
const CABELO: Record<Tracos['corCabelo'], Par> = { preto: ['#433b3d', '#282225'], castanho: ['#7a5238', '#513324'], loiro: ['#c2a05c', '#8d6d38'], ruivo: ['#b0592f', '#7a371f'], grisalho: ['#a5a39d', '#716f6d'], branco: ['#dcd8cc', '#a5a198'], azul: ['#5d8099', '#3a566e'] }
const OLHO: Record<Tracos['olhos'], string> = { castanhos: '#7d5230', azuis: '#6d90ae', verdes: '#71896a', dourados: '#c9973f', vermelhos: '#b8432f', cinzentos: '#8d979b' }
const PELAGEM: Record<Tracos['animal'], [string, string, string]> = { lobo: ['#8f8f8e', '#626265', '#cfc9bb'], raposa: ['#b9683a', '#834325', '#e0d0b4'], felino: ['#b58d58', '#80602f', '#ded0ae'], urso: ['#75543e', '#4d3528', '#a68562'], ave: ['#7a6656', '#4f4139', '#cbb795'] }
const COURO: Par = ['#9a6038', '#6d4027'], ACO: Par = ['#8b8794', '#5f5c6b'], PANO: Par = ['#667a4c', '#465636'], LA: Par = ['#4d5a45', '#343e31'], METAL = '#c3a24f'

const tr = { stroke: TINTA, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const Forma = ({ d, cor, l = 3.4 }: { d: string; cor: string; l?: number }) => <path d={d} fill={cor} strokeWidth={l} {...tr} />
const Linha = ({ d, l = 2.4, cor = TINTA }: { d: string; l?: number; cor?: string }) => <path d={d} fill="none" strokeWidth={l} {...tr} stroke={cor} />
/** Riscos paralelos: n traços a partir de x,y, com passo (px,py) e comprimento (cx,cy). */
const risco = (x: number, y: number, n: number, px: number, py: number, cx: number, cy: number) =>
  Array.from({ length: n }, (_, i) => { const k = 1 - Math.abs(i / Math.max(1, n - 1) - 0.4) * 0.7; return `M${Math.round(x + px * i)} ${Math.round(y + py * i)}l${Math.round(cx * k)} ${Math.round(cy * k)}` }).join('')
const LADOS = [-1, 1]
/** Espelha um desenho feito para o lado direito. */
const Espelho = ({ children }: { children: React.ReactNode }) => <>{LADOS.map((l) => <g key={l} transform={l < 0 ? 'matrix(-1 0 0 1 400 0)' : undefined}>{children}</g>)}</>

function Traje({ tipo }: { tipo: Tracos['traje'] }) {
  const ombros = 'M-6 446C0 392 40 362 96 348L150 326 200 352 250 326 304 348C360 362 400 392 406 446Z'
  if (tipo === 'placas') return <g>
    <Forma d={ombros} cor={ACO[0]} />
    <Forma d="M146 300Q200 326 254 300L262 350Q200 382 138 350Z" cor={LA[0]} />
    <Linha d="M150 312q50 24 100 0M146 326q54 26 108 0M143 340q57 28 114 0" l={2} />
    <Linha d={risco(158, 308, 12, 8, 1, -2, 38)} l={1.4} />
    <Forma d="M112 372Q200 414 288 372L300 446H100Z" cor={ACO[0]} />
    <path d="M230 392Q264 386 288 372L300 446H244Z" fill={ACO[1]} />
    <Linha d="M124 392Q200 428 276 392M200 408v38" />
    {[136, 166, 200, 234, 264].map((x, i) => <circle key={x} cx={x} cy={[384, 394, 398, 394, 384][i]} r="3" fill={ACO[1]} stroke={TINTA} strokeWidth="1.6" />)}
    <Espelho><Forma d="M268 330C322 314 388 346 404 446H300C308 402 296 362 268 330Z" cor={ACO[0]} /><path d="M340 350C376 374 392 408 402 446H362C364 410 358 376 340 350Z" fill={ACO[1]} /><Linha d="M286 344C332 336 372 372 388 440M306 446C314 408 304 372 284 346" /><Linha d={risco(352, 366, 7, 6, 10, 14, 6)} l={1.8} /><Linha d="M322 352l12 8M318 366l18 10" l={1.6} cor="#c9c5cf" /></Espelho>
  </g>
  if (tipo === 'manto') return <g>
    <Forma d={ombros} cor={PANO[0]} />
    <Forma d="M156 312L200 372 244 312 262 446H138Z" cor="#6b4a34" /><Linha d="M200 372v74M176 388l24 14 24-14M172 410l28 16 28-16" l={2} />
    <Espelho><Forma d="M246 296C284 304 322 324 334 352 316 390 270 420 232 446L212 446C246 400 256 350 246 296Z" cor={PANO[0]} /><path d="M300 326C318 334 330 344 334 352 316 390 270 420 232 446L252 408C284 384 302 356 300 326Z" fill={PANO[1]} /><Linha d="M258 318c22 6 42 18 52 34M250 372c20-10 38-24 48-42" l={1.8} /><Linha d={risco(330, 372, 8, 7, 8, -6, 26)} l={1.8} /><Linha d="M272 326l5 8 6-5M290 336l5 8 6-5M304 350l3 9 7-3" l={2} cor="#2c3622" /></Espelho>
    <circle cx="200" cy="376" r="11" fill={METAL} stroke={TINTA} strokeWidth="3" /><path d="M194 374q6-6 11-2" stroke="#efdca0" strokeWidth="2" fill="none" />
  </g>
  if (tipo === 'peles') return <g>
    <Forma d={ombros} cor="#5a4032" />
    <Forma d="M160 326L200 366 240 326 252 446H148Z" cor={COURO[1]} /><Linha d="M164 368l72 26M236 368l-72 26M166 402l68 24M234 402l-68 24" l={3} />
    <Espelho>
      <Forma d="M240 300l18 6 6-10 14 16 14-8 8 18 18-4 4 18 20 2-2 18 20 8-8 16 18 14-14 10 12 20-18 2 4 20H302l-10-18-14 8-8-24-16 4 2-26-16 2 8-26-14-2 8-22-10-8Z" cor="#96795f" />
      <path d="M322 340l20 2-2 18 20 8-8 16 18 14-14 10 12 20-18 2 4 20H322l8-28-10-14 10-22-12-18Z" fill="#6d5443" />
      <Linha d="M262 322l8 16M284 332l6 18M276 356l10 16M302 350l6 20M298 384l10 18M322 372l6 20M320 408l8 18M340 398l6 18" l={2} />
    </Espelho>
  </g>
  return <g>
    <Forma d={ombros} cor={COURO[0]} />
    <Forma d="M150 302Q200 322 250 302L256 348Q200 376 144 348Z" cor="#5e5a5c" /><path d="M214 316Q234 312 250 302L256 348Q236 360 214 364Z" fill="#454145" /><Linha d="M147 318q53 24 106 0" l={2} />
    <Forma d="M122 362Q200 392 278 362L286 446H114Z" cor="#716a66" /><Linha d="M120 378q80 28 160 0M119 394q81 28 162 0M118 410q82 28 164 0M117 426q83 28 166 0" l={2.4} />
    {[150, 183, 217, 250].map((x, i) => <circle key={x} cx={x} cy={[404, 412, 412, 404][i]} r="3.6" fill="#b9b3a8" stroke={TINTA} strokeWidth="1.6" />)}
    <Espelho><Forma d="M262 340C318 332 380 362 402 446H288C296 404 286 368 262 340Z" cor={COURO[0]} /><path d="M344 360C374 384 390 412 402 446H352C358 416 356 386 344 360Z" fill={COURO[1]} /><Linha d="M282 354C324 352 364 384 382 440" /><Linha d={risco(350, 378, 6, 6, 10, 15, 5)} l={1.8} /><Linha d="M312 372l18 12M318 366l16 10M330 410l10-4M334 416l-2-14" l={1.6} /></Espelho>
    <Linha d="M128 446L150 372" l={14} /><Linha d="M128 446L150 372" l={8} cor="#a49a8c" />
    <circle cx="200" cy="350" r="9" fill="none" stroke={TINTA} strokeWidth="9" /><circle cx="200" cy="350" r="9" fill="none" stroke={COURO[0]} strokeWidth="4" />
  </g>
}

function Olho({ t, cor }: { t: Tracos; cor: Par }) {
  const suave = t.feicao === 'suave', velho = t.idade === 'velho'
  const draco = t.especie === 'draconico'
  return <g>
    <path d={suave ? 'M209 184Q226 164 254 176 256 192 236 200 218 200 209 184Z' : 'M208 184Q230 166 258 180 254 198 232 200 216 196 208 184Z'} fill={cor[1]} opacity=".55" />
    <path d={suave ? 'M213 189Q222 174 238 175 250 177 254 185 247 197 234 198 221 197 213 189Z' : 'M213 189Q224 179 238 180 249 182 253 188 245 196 233 197 221 196 213 189Z'} fill="#e6ddcf" />
    <circle cx="234" cy="187" r={suave ? 10 : 8} fill={OLHO[t.olhos]} stroke={TINTA} strokeWidth="1.8" />
    {draco ? <ellipse cx="234" cy="187" rx="2" ry="7.5" fill={TINTA} /> : <circle cx="234" cy="187.5" r={suave ? 4.4 : 3.6} fill={TINTA} />}
    <circle cx="230.500" cy="184" r="2" fill="#f7f1e4" />
    <path d={suave ? 'M210 190Q220 172 239 173 252 176 260 183L255 186Q248 180 238 179 223 179 210 190Z' : 'M209 190Q222 176 239 176 252 179 258 187L252 187Q247 183 237 183 222 183 209 190Z'} fill={TINTA} />
    {suave ? <Linha d="M254 181l7-5M255 184l7-1M219 171q17-9 34 2" l={2} /> : <Linha d="M215 175q18-9 38 3" l={2} />}
    <Linha d={suave ? 'M224 199q12 4 24-5' : 'M219 197q16 7 31-3'} l={1.8} />
    {(velho || !suave) && <Linha d={velho ? 'M217 205q16 8 34 0M222 212q12 5 24 0M262 186l10-5M263 191l12 0M262 196l10 5' : 'M222 206q12 5 24-1'} l={1.6} />}
  </g>
}

export function Pessoa({ t }: { t: Tracos }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '')
  const suave = t.feicao === 'suave', velho = t.idade === 'velho', draco = t.especie === 'draconico'
  const extra = { humano: 0, elfo: -5, anao: 9, pequenino: 2, orc: 9, infernal: -2, draconico: 4 }[t.especie]
  const w = (suave ? 69 : 75) + extra
  const maxilar = (suave ? 50 : 65) + extra, queixo = Math.max(9, (suave ? 13 : 28) + extra)
  const E = 200 - w, D = 200 + w
  const rosto = suave ? `M${E} 160C${E - 4} 70 ${D + 4} 70 ${D} 160C${D + 1} 206 ${D - 2} 232 ${200 + maxilar} 260C${200 + maxilar - 8} 278 ${200 + queixo + 14} 294 ${200 + queixo} 303Q200 314 ${200 - queixo} 303C${200 - queixo - 14} 294 ${200 - maxilar + 8} 278 ${200 - maxilar} 260C${E + 2} 232 ${E - 1} 206 ${E} 160Z` : `M${E} 160C${E - 4} 70 ${D + 4} 70 ${D} 160L${D - 2} 208Q${D - 5} 240 ${200 + maxilar} 260L${200 + queixo + 8} 296Q200 ${suave ? 316 : 320} ${200 - queixo - 8} 296L${200 - maxilar} 260Q${E + 5} 240 ${E + 2} 208Z`
  const pele = PELE[t.pele], cab = CABELO[t.corCabelo]
  const careca = t.cabelo === 'raspado' || draco
  const sobrancelha = t.cabelo === 'raspado' && !velho ? '#3a2a26' : cab[1]
  const ponta = t.especie === 'elfo' || t.especie === 'infernal'

  return <g>
    {t.capuz && <><Forma d="M200 26C88 26 66 150 78 236 82 284 62 318 40 356H360C338 318 318 284 322 236 334 150 312 26 200 26Z" cor={PANO[1]} /><Linha d={risco(88, 180, 8, 0, 18, 14, 8) + risco(312, 180, 8, 0, 18, -14, 8)} l={2} /></>}
    {!careca && t.cabelo === 'longo' && <><Forma d={`M200 62C${E - 40} 56 ${E - 36} 160 ${E - 30} 226 ${E - 28} 282 ${E - 46} 318 ${E - 30} 366L${E - 12} 350 ${E - 6} 380 ${E + 26} 352H${D - 26}L${D + 6} 380 ${D + 12} 350 ${D + 30} 366C${D + 46} 318 ${D + 28} 282 ${D + 30} 226 ${D + 36} 160 ${D + 40} 56 200 62Z`} cor={cab[1]} /><Linha d={`M${E - 18} 210q-4 70 -4 130M${E - 8} 230q-2 60 4 120M${D + 18} 210q4 70 4 130M${D + 8} 230q2 60 -4 120`} l={2} /></>}
    {!careca && t.cabelo === 'crespo' && <Forma d={`M200 34C160 22 126 42 112 66 86 74 78 102 84 124 68 146 74 176 88 192 84 214 98 232 ${E + 6} 236H${D - 6}C302 232 316 214 312 192 326 176 332 146 316 124 322 102 314 74 288 66 274 42 240 22 200 34Z`} cor={cab[0]} />}

    <Forma d={`M${200 - (suave ? 30 : 42)} 262L${200 - (suave ? 36 : 52)} 336Q200 376 ${200 + (suave ? 36 : 52)} 336L${200 + (suave ? 30 : 42)} 262Z`} cor={pele[0]} />
    <path d={`M${200 - (suave ? 30 : 42)} 278Q200 344 ${200 + (suave ? 30 : 42)} 278L${200 + (suave ? 34 : 50)} 334Q216 350 206 352 214 326 ${200 - (suave ? 32 : 45)} 300Z`} fill={pele[1]} />
    <Linha d={risco(suave ? 212 : 216, 318, 6, 4, -4, 6, 16)} l={1.7} />
    <Traje tipo={t.traje} />

    {!draco && <Espelho>
      <Forma d={ponta ? `M${D - 4} 176C${D + 16} 158 ${D + 34} 140 ${D + 50} 116 ${D + 50} 160 ${D + 30} 208 ${D - 6} 222Z` : t.especie === 'orc' ? `M${D - 4} 172C${D + 14} 160 ${D + 28} 156 ${D + 38} 146 ${D + 36} 186 ${D + 18} 214 ${D - 6} 224Z` : `M${D - 4} 176C${D + 10} 160 ${D + 24} 166 ${D + 21} 186 ${D + 19} 206 ${D + 8} 226 ${D - 6} 226Z`} cor={pele[0]} />
      <Linha d={ponta ? `M${D + 4} 182q22-14 34-42M${D + 3} 206q10-6 14-18` : `M${D + 3} 182q12-10 13 6q-2 10 -9 14M${D + 3} 194q6 2 5 10`} l={2} />
    </Espelho>}
    {(t.especie === 'infernal' || draco) && <Espelho><Forma d="M224 104C244 62 288 74 292 22 322 66 310 120 262 138Z" cor="#a5937a" /><path d="M292 22C322 66 310 120 262 138L254 130C296 104 300 66 292 22Z" fill="#75644f" /><Linha d="M240 88l20 24M256 78l22 26M272 68l24 18M284 54l20 8" l={2} /></Espelho>}

    <clipPath id={`${u}r`}><path d={rosto} /></clipPath>
    <path d={rosto} fill={pele[0]} />
    <g clipPath={`url(#${u}r)`}>
      <path d={`M${D + 6} 100V320H196Q232 312 ${200 + queixo} 288 ${200 + maxilar - 18} 262 ${D - 26} 236 ${D - 10} 200 ${D - 18} 160Z`} fill={pele[1]} />
      <path d={`M${E - 6} 60H${D + 6}V${careca ? 84 : 138}Q200 ${careca ? 74 : 112} ${E - 6} ${careca ? 84 : 138}Z`} fill={pele[1]} />
      <path d={`M${E + 14} 214q14 12 30 10q-8 16 -26 12z`} fill="#b5563f" opacity={suave ? 0.3 : 0.16} />
      {draco && <Linha d={Array.from({ length: 34 }, (_, i) => `M${E + 4 + (i % 6) * 25 + (Math.floor(i / 6) % 2) * 12} ${98 + Math.floor(i / 6) * 30}q11 14 22 0`).join('')} l={1.7} />}
      {t.barba === 'curta' && <><path d={`M${E} 206Q${E + 12} 246 156 252 176 236 200 238 224 236 244 252 ${D - 12} 246 ${D} 206V330H${E}Z`} fill={cab[0]} /><path d={`M${D} 206Q${D - 12} 246 244 252L236 330H${D}Z`} fill={cab[1]} /><Linha d={risco(E + 10, 238, 8, 8, 6, 5, 14) + risco(168, 280, 9, 8, 0, 1, 16) + risco(D - 10, 238, 8, -8, 6, -5, 14)} l={1.8} /></>}
    </g>
    <Linha d={rosto} l={3.8} />
    <Linha d={risco(D - 22, 222, 6, -4, 7, 13, -3)} l={1.8} />

    <Espelho><Olho t={t} cor={pele} /></Espelho>
    {!draco && <Espelho><path d={t.especie === 'infernal' ? 'M208 170Q236 160 266 142 262 160 210 178Z' : suave ? 'M210 163Q234 148 264 158 240 154 212 168Z' : velho || t.especie === 'anao' ? 'M206 168Q218 152 240 154L268 164 262 166 268 172 244 166 208 176Z' : 'M206 168Q234 150 266 162 242 162 208 175Z'} fill={sobrancelha} stroke={TINTA} strokeWidth="2" strokeLinejoin="round" /></Espelho>}
    {!suave && !draco && <Linha d="M196 160l-3 14M206 158l2 12" l={2} />}

    {draco ? <g>
      <Forma d="M176 190Q200 178 224 190C240 214 252 238 250 262 226 292 174 292 150 262 148 238 160 214 176 190Z" cor={pele[0]} /><path d="M212 188l12 2C240 214 252 238 250 262 238 278 222 284 206 285 226 262 224 220 212 188Z" fill={pele[1]} />
      <Linha d="M176 236q8 -10 14 3M224 236q-8 -10 -14 3" l={4} /><Linha d="M152 262q48 22 96 0" l={3.4} /><Forma d="M164 265l5 14 7-10zM236 265l-5 14-7-10z" cor="#e6ddc6" l={2} /><Linha d="M188 204h24M185 216h30M188 192l-4 -30M212 192l4 -30" l={2} />
    </g> : suave ? <g>
      <Linha d="M206 196q3 18 9 28" l={1.8} /><Linha d="M190 230q5 5 10 2q5 3 10 -2M212 222q5 4 1 10" l={2.4} />
      <path d="M180 256Q192 249 200 253 208 249 220 256 208 260 200 259 192 260 180 256Z" fill="#8f4238" /><path d="M182 257Q200 263 218 257 210 271 200 271 190 271 182 257Z" fill="#b96857" /><Linha d="M178 256q12 3 22 2q10 1 22 -2M193 277h13" l={2.2} /><path d="M193 265h9" stroke="#e0a08c" strokeWidth="2.4" strokeLinecap="round" />
    </g> : <g>
      <path d="M204 176L214 222Q222 230 214 238L200 240Q210 222 204 176Z" fill={pele[1]} /><path d="M195 188l-3 34" stroke="#f3d3b4" strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <Linha d="M207 178q3 26 10 42q7 8 -1 17q-6 2 -8 -2M184 234q-7 -5 -1 -14M185 236q8 -4 11 2q5 4 11 -1" l={2.6} /><Linha d={risco(205, 200, 5, 2, 6, 6, -3)} l={1.5} />
      <Linha d="M174 262q14 -5 26 -1q14 -4 27 2" l={3.2} /><Linha d="M184 273q16 6 31 -1M190 279l4 3M198 281l4 2" l={1.9} />
      {t.especie === 'orc' && <Forma d="M172 266l3 -24 10 21zM228 266l-3 -24 -10 21z" cor="#ddd2b4" l={2.2} />}
    </g>}
    {velho && <Linha d="M162 128q38 -9 76 0M170 116q30 -7 58 0M172 224q-10 14 -10 30M228 224q10 14 10 30" l={1.9} />}
    {!velho && !suave && !draco && <Linha d="M170 230q-7 10 -7 22M230 230q7 10 7 22" l={1.6} />}

    {t.barba === 'longa' && !draco && <g>
      <Forma d={`M${E + 1} 196Q${E + 8} 238 150 244 172 228 200 244 228 228 250 244 ${D - 8} 238 ${D - 1} 196C${D + 14} 250 ${D + 6} 300 272 334L264 326 258 366 244 352 232 394 216 372 200 412 184 372 168 394 156 352 142 366 136 326 128 334C${E - 6} 300 ${E - 14} 250 ${E + 1} 196Z`} cor={cab[0]} />
      <path d={`M${D - 1} 196C${D + 14} 250 ${D + 6} 300 272 334L264 326 258 366 244 352 232 394 216 372 212 382C232 330 262 280 ${D - 1} 196Z`} fill={cab[1]} />
      <path d="M176 258Q200 249 224 258 212 272 200 271 188 272 176 258Z" fill="#6d322b" stroke={TINTA} strokeWidth="2.6" /><path d="M186 265q14 6 28 0" stroke="#b96857" strokeWidth="4" fill="none" />
      <Linha d={`M150 246q18 -10 46 0M250 246q-18 -10 -46 0M${E + 12} 240q4 40 26 76M${E + 32} 256q4 40 20 84M172 282q2 40 6 84M200 284v104M228 282q-2 40 -6 84M${D - 32} 256q-4 40 -20 84M${D - 12} 240q-4 40 -26 76M186 290q2 30 4 54M214 290q-2 30 -4 54`} l={2} />
    </g>}
    {t.barba === 'curta' && !draco && <g><path d="M160 256Q178 238 200 246 222 238 240 256 220 252 200 256 180 252 160 256Z" fill={cab[0]} stroke={TINTA} strokeWidth="2.4" strokeLinejoin="round" /><Linha d="M172 250l-2 4M184 246l-1 6M216 246l1 6M228 250l2 4M196 280v14M205 280v14" l={1.6} /></g>}

    {t.cicatriz && <g><path d="M148 146l12 34M166 206l12 26" stroke={pele[1]} strokeWidth="7" strokeLinecap="round" /><Linha d="M148 146l12 34M166 206l12 26M146 160l12 -5M168 222l11 -5" l={2.2} /></g>}
    {!careca && t.cabelo === 'curto' && (suave ? <g>
      <Forma d={`M${E - 4} 246L${E - 12} 232 ${E - 24} 240 ${E - 22} 222 ${E - 40} 220 ${E - 30} 204C${E - 50} 180 ${E - 42} 112 ${E - 14} 82L${E - 22} 74 ${E - 2} 70C${E + 18} 44 168 32 206 36L214 26 222 36C262 34 ${D + 14} 56 ${D + 24} 92L${D + 38} 92 ${D + 32} 108C${D + 46} 142 ${D + 42} 186 ${D + 28} 206L${D + 40} 220 ${D + 22} 224 ${D + 22} 242 ${D + 10} 232 ${D + 2} 248Q${D + 14} 206 ${D - 6} 184Q${D - 2} 150 ${D - 24} 132 236 126 218 104 204 126 170 130 ${E + 18} 138 ${E + 4} 182Q${E - 14} 208 ${E - 4} 246Z`} cor={cab[0]} />
      <path d={`M218 104Q236 126 ${D - 24} 132 ${D - 2} 150 ${D - 6} 184Q${D + 14} 206 ${D + 2} 248L${D + 10} 232 ${D + 22} 242 ${D + 22} 224 ${D + 40} 220 ${D + 28} 206C${D + 42} 186 ${D + 46} 142 ${D + 32} 108 ${D + 6} 114 252 112 218 104Z`} fill={cab[1]} />
      <Linha d={`M218 104Q206 74 176 58M212 96Q186 76 150 72M206 108Q170 90 ${E + 4} 104M196 116Q156 106 ${E - 6} 140M224 100Q240 76 262 68M232 108Q256 92 ${D + 2} 92M244 118Q266 110 ${D + 12} 128M${E - 20} 126q-10 40 -2 72M${E - 8} 150q-10 40 -8 74M${D + 20} 130q10 40 2 72M${D + 8} 160q10 34 8 64M150 72Q160 54 180 46M250 76Q240 56 224 46`} l={2.2} />
    </g> : <g>
      <Forma d={`M${E - 2} 182L${E - 12} 160C${E - 24} 108 ${E - 6} 62 150 50L164 40 178 44 206 34 214 42 244 42 250 50C${D + 6} 62 ${D + 24} 108 ${D + 12} 160L${D + 2} 182 ${D - 4} 150Q${D - 8} 124 ${D - 24} 108 236 104 226 92 196 104 164 100 ${E + 14} 116 ${E + 6} 150Z`} cor={cab[0]} />
      <path d={`M226 92Q236 104 ${D - 24} 108 ${D - 8} 124 ${D - 4} 150L${D + 2} 182 ${D + 12} 160C${D + 20} 116 ${D + 8} 80 268 60 276 84 252 94 226 92Z`} fill={cab[1]} />
      <Linha d={`M164 100Q154 74 168 48M178 101Q172 72 188 46M194 100Q194 70 212 44M210 97Q216 72 234 48M226 92Q238 74 252 56M150 104Q134 84 144 60M${E + 14} 116Q${E} 98 ${E + 14} 78M${E + 6} 150Q${E - 10} 132 ${E - 8} 108M${D - 4} 150Q${D + 8} 132 ${D + 8} 108M${D - 20} 112Q${D - 8} 96 ${D - 12} 76`} l={2.2} />
    </g>)}
    {!careca && t.cabelo === 'longo' && <g>
      <Forma d={`M${E + 2} 236C${E - 28} 214 ${E - 34} 116 ${E - 8} 84 ${E + 14} 50 170 42 204 44 250 42 ${D + 8} 56 ${D + 14} 92 ${D + 34} 130 ${D + 26} 216 ${D - 2} 236 ${D + 8} 196 ${D - 4} 150 ${D - 26} 128 232 118 212 88 196 118 162 124 ${E + 10} 140 ${E - 4} 196 ${E + 2} 236Z`} cor={cab[0]} />
      <path d={`M212 88Q232 118 ${D - 26} 128 ${D - 4} 150 ${D + 4} 200L${D - 2} 236C${D + 26} 216 ${D + 34} 130 ${D + 14} 92 ${D - 2} 104 242 102 212 88Z`} fill={cab[1]} />
      <Linha d={`M212 88Q206 64 190 48M206 98Q176 72 146 66M200 108Q158 88 ${E} 104M188 116Q146 110 ${E - 12} 150M${E + 16} 146Q${E - 8} 170 ${E - 8} 216M218 92Q234 72 252 60M228 106Q256 90 ${D + 2} 90M244 120Q${D - 4} 116 ${D + 14} 146M${D - 12} 146Q${D + 12} 170 ${D + 10} 214`} l={2.2} />
    </g>}
    {!careca && t.cabelo === 'crespo' && <g>
      <Forma d={`M${E - 4} 196C${E - 20} 180 ${E - 12} 160 ${E + 2} 152 ${E - 4} 130 ${E + 18} 116 ${E + 34} 122 ${E + 40} 100 180 96 190 108 204 92 230 96 238 112 ${D - 24} 104 ${D - 4} 120 ${D - 4} 142 ${D + 14} 152 ${D + 16} 182 ${D + 4} 196L${D + 24} 120 260 60 200 46 140 60 ${E - 24} 120Z`} cor={cab[0]} l={0} />
      <Linha d={`M${E - 4} 196C${E - 20} 180 ${E - 12} 160 ${E + 2} 152 ${E - 4} 130 ${E + 18} 116 ${E + 34} 122 ${E + 40} 100 180 96 190 108 204 92 230 96 238 112 ${D - 24} 104 ${D - 4} 120 ${D - 4} 142 ${D + 14} 152 ${D + 16} 182 ${D + 4} 196`} />
      <Linha d="M112 92q12 -14 24 0q-2 12 -12 10M148 62q14 -12 24 2q-2 12 -14 8M190 66q12 -14 26 0q-4 12 -14 8M234 60q14 -8 22 6q-4 10 -14 6M272 86q14 -8 20 8q-6 10 -14 4M96 134q10 -14 20 0q-4 10 -12 6M286 130q14 -10 20 6q-6 10 -14 4M90 172q10 -12 18 2M294 172q12 -10 18 4M164 88q12 -10 20 4M222 86q12 -10 20 4" l={2.2} />
    </g>}
    {!careca && t.cabelo === 'trancas' && <g>
      <Forma d={`M${E - 2} 186C${E - 26} 150 ${E - 20} 88 150 60 180 40 236 42 260 62 ${D + 20} 88 ${D + 26} 150 ${D + 2} 186 ${D - 2} 146 ${D - 22} 124 238 110 200 90 162 110 ${E + 22} 124 ${E + 2} 146Z`} cor={cab[0]} />
      <Linha d={`M200 90V48M180 98Q172 70 176 52M160 108Q144 84 146 64M220 98Q228 70 224 52M240 108Q256 84 254 64M${E + 14} 134Q${E - 6} 116 ${E + 6} 88M${D - 14} 134Q${D + 6} 116 ${D - 6} 88`} l={2.4} />
      <Espelho>{[0, 1].map((k) => { const x = D + 2 + k * 15; return <g key={k}>{Array.from({ length: 7 - k }, (_, i) => <Forma key={i} d={`M${x} ${160 + k * 10 + i * 26}q17 4 ${14 - i} 16q-4 12 -14 12q-12 -2 -${14 - i} -14q0 -12 ${14 - i} -14z`} cor={cab[k]} l={2.6} />)}<Forma d={`M${x - 10} ${330 - k * 14}h20v9h-20z`} cor="#b9b6ae" l={2.4} /></g> })}</Espelho>
    </g>}
    {careca && !draco && <><Linha d="M146 124q10 -14 30 -19" l={3.4} cor="#f3d3b4" /><Linha d={`M${E + 8} 150q-2 -22 8 -38M${D - 8} 150q2 -22 -8 -38`} l={1.7} /></>}
    {t.capuz && <><Forma d="M200 26C92 28 72 150 88 240 92 280 112 310 146 332 112 262 102 78 200 74 298 78 288 262 254 332 288 310 308 280 312 240 328 150 308 28 200 26Z" cor={PANO[0]} /><path d="M200 26C308 28 328 150 312 240 308 280 288 310 254 332 288 262 298 78 200 74 270 60 296 90 200 26Z" fill={PANO[1]} /><Linha d="M200 74V28M160 84Q136 62 128 60M126 130Q106 124 92 126M112 190H84M118 246l-24 10M240 84Q264 62 272 60M274 130q20 -6 34 -4M288 190h28M282 246l24 10" l={2} /></>}
  </g>
}

/** Mecha de pelo: contorno em zigue-zague entre dois pontos. */
const pelo = (x: number, y: number, n: number, px: number, py: number, h: number) => Array.from({ length: n }, (_, i) => `M${Math.round(x + px * i)} ${Math.round(y + py * i)}l${i % 2 ? 4 : -3} ${h + (i % 3) * 4}`).join('')

export function Bicho({ t }: { t: Tracos }) {
  const [c, e, claro] = PELAGEM[t.animal]
  const olho = OLHO[t.olhos === 'castanhos' ? 'dourados' : t.olhos]
  if (t.animal === 'ave') return <g>
    <Forma d="M66 446C62 340 96 286 134 246H266C304 286 338 340 334 446Z" cor={c} /><path d="M266 246C304 286 338 340 334 446H262C288 370 286 300 266 246Z" fill={e} />
    <Linha d={Array.from({ length: 30 }, (_, i) => `M${92 + (i % 6) * 38 + (Math.floor(i / 6) % 2) * 18} ${290 + Math.floor(i / 6) * 32}q12 26 26 0`).join('')} l={2.2} />
    <Forma d="M200 66C122 66 96 128 102 186 108 240 154 276 200 278 246 276 292 240 298 186 304 128 278 66 200 66Z" cor={c} />
    <Forma d="M200 138C178 108 118 118 118 172 120 220 164 244 200 250 236 244 280 220 282 172 282 118 222 108 200 138Z" cor={claro} /><path d="M282 172C282 128 246 112 220 122 262 136 268 200 214 246 246 238 280 216 282 172Z" fill="#a8977a" />
    <Linha d={risco(126, 196, 9, 6, 6, 12, -6) + risco(274, 196, 9, -6, 6, -12, -6) + risco(160, 88, 11, 8, -1, 0, 16)} l={1.9} />
    <Espelho><circle cx="240" cy="176" r="24" fill={olho} stroke={TINTA} strokeWidth="5" /><circle cx="240" cy="176" r="11" fill={TINTA} /><circle cx="234" cy="169" r="4" fill="#f7f1e4" /><Forma d="M206 154C230 132 262 126 296 104 292 138 262 152 212 164Z" cor={e} /></Espelho>
    <Forma d="M184 186Q200 172 216 186 218 214 200 238 182 214 184 186Z" cor={METAL} /><path d="M206 180l10 6Q218 214 200 238 208 210 206 180Z" fill="#8d6d2f" /><Linha d="M192 194l3 5M208 194l-3 5" l={2.4} />
  </g>
  const urso = t.animal === 'urso', gato = t.animal === 'felino'
  const foc = urso ? 48 : gato ? 40 : 30
  return <g>
    <Forma d="M48 446L60 400 50 392 74 350 66 340 100 300 94 288 140 250H260L306 288 300 300 334 340 326 350 350 392 340 400 352 446Z" cor={c} /><path d="M260 250L306 288 300 300 334 340 326 350 350 392 340 400 352 446H280C300 380 292 310 260 250Z" fill={e} />
    <Forma d="M130 300L150 340 160 324 176 376 190 350 200 400 210 350 224 376 240 324 250 340 270 300 240 270H160Z" cor={claro} /><Linha d={pelo(90, 330, 5, -4, 22, 16) + pelo(118, 344, 5, -2, 20, 18) + pelo(300, 344, 5, 6, 20, 18) + pelo(276, 340, 5, 4, 22, 18) + pelo(168, 304, 9, 8, 0, 22)} l={2.2} />
    <Espelho>{urso
      ? <><circle cx="280" cy="100" r="33" fill={c} stroke={TINTA} strokeWidth="3.6" /><circle cx="281" cy="103" r="18" fill={e} stroke={TINTA} strokeWidth="2.4" /><Linha d="M272 98l4 12M282 94v14M290 98l-3 10" l={1.8} /></>
      : <><Forma d={gato ? 'M224 104L286 48Q306 96 300 156Z' : 'M222 110L280 18Q306 84 300 164Z'} cor={c} /><Forma d={gato ? 'M248 104L282 70Q292 104 288 136Z' : 'M246 104L276 50Q290 98 286 140Z'} cor={gato ? '#a8705a' : e} l={2.2} /><Linha d={risco(256, 98, 5, 6, 3, 8, -18)} l={1.9} /></>}</Espelho>
    <Forma d={urso ? 'M200 78C124 78 86 136 94 200L88 212 104 222 100 236 120 246C142 274 172 288 200 288S258 274 280 246L300 236 296 222 312 212 306 200C314 136 276 78 200 78Z' : 'M200 86C146 86 104 118 96 172L78 196 98 202 84 222 110 226 104 244 132 246C146 270 172 288 200 290 228 288 254 270 268 246L296 244 290 226 316 222 302 202 322 196 304 172C296 118 254 86 200 86Z'} cor={c} />
    <path d={urso ? 'M250 92C296 116 312 160 306 200L312 212 296 222 300 236 280 246C262 270 240 282 216 287 268 240 282 160 250 92Z' : 'M250 100C284 116 300 142 304 172L322 196 302 202 316 222 290 226 296 244 268 246C256 268 238 280 216 288 262 240 276 170 250 100Z'} fill={e} />
    {!urso && <Espelho><path d={gato ? 'M206 154Q230 140 260 152 262 166 232 168Z' : 'M212 236L230 200Q262 178 300 182L318 196 302 202 314 222 290 226 294 243 266 244Q240 272 214 278Z'} fill={claro} /></Espelho>}
    {gato && <Linha d="M200 90v36M184 92l5 32M216 92l-5 32M168 100l8 24M232 100l-8 24M100 176l28 6M104 196l26 2M300 176l-28 6M296 196l-26 2" l={5} />}
    <Linha d={urso ? pelo(150, 96, 13, 8, 0, 14) + pelo(112, 176, 4, 2, 18, 12) + pelo(286, 176, 4, -2, 18, 12) : gato ? '' : pelo(176, 100, 7, 8, 0, 22) + pelo(120, 200, 5, 6, 10, 16) + pelo(280, 200, 5, -6, 10, 16)} l={2} />
    <Forma d={`M${200 - foc} 208Q${200 - foc + 10} ${gato ? 188 : 176} 200 ${gato ? 188 : 176}T${200 + foc} 208Q${200 + foc + 8} 262 200 276Q${200 - foc - 8} 262 ${200 - foc} 208Z`} cor={urso || gato ? claro : c} l={2.6} /><path d={`M214 182Q${200 + foc - 2} 192 ${200 + foc} 208 ${200 + foc + 8} 262 206 275 230 232 214 182Z`} fill={urso || gato ? '#a8977a' : e} />
    <Espelho><path d="M218 184Q234 160 268 162 262 186 234 192Z" fill={TINTA} /><circle cx="244" cy="175" r="8.500" fill={olho} /><circle cx="244" cy="175" r="3.600" fill={TINTA} /><circle cx="240.500" cy="172" r="2" fill="#f7f1e4" /><Linha d={gato ? 'M222 158q20 -12 42 -4' : 'M212 172Q226 150 264 148'} l={3.4} /></Espelho>
    <Forma d="M178 214Q200 200 222 214 220 232 200 238 180 232 178 214Z" cor="#352a2c" /><path d="M188 215q8 -5 16 -2" stroke="#8d8485" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Linha d="M200 238v12M200 250q-12 13 -26 4M200 250q12 13 26 4" l={3.4} />
    {gato && <Linha d="M156 232L88 222M156 240L86 244M244 232L312 222M244 240L314 244" l={1.6} cor="#efe6d2" />}
  </g>
}
