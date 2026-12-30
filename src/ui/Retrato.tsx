import { useId } from 'react'
import type { Tracos } from '../tipos'

const PELE = { clara: ['#f0c3a0', '#a9695a'], media: ['#cf9464', '#7b4536'], escura: ['#8f5a3c', '#40221f'], verde: ['#8fa566', '#3f4f3a'], vermelha: ['#cf5e4c', '#64202f'], azul: ['#6d93ad', '#27405a'], cinza: ['#a3a3a8', '#4c4b58'] }
const CABELO = { preto: ['#3a3040', '#120d18'], castanho: ['#7d4b2e', '#2f1a17'], loiro: ['#e6bd6c', '#7d5530'], ruivo: ['#cf5f2c', '#5e1f1a'], grisalho: ['#a7a2a2', '#4b474f'], branco: ['#ece6dc', '#84808c'], azul: ['#5689b0', '#1d2f55'] }
const OLHO = { castanhos: '#8a5228', azuis: '#6fb7dd', verdes: '#77b56a', dourados: '#f3b73f', vermelhos: '#ee4b3a', cinzentos: '#b5bfc7' }
const PELAGEM = { lobo: ['#9a9aa2', '#3a3944', '#e4ddd2'], raposa: ['#d56b2c', '#5d2218', '#f4e3cd'], felino: ['#c28a48', '#4f2c1f', '#f0dcb9'], urso: ['#7b5138', '#2c1a18', '#b98d66'], ave: ['#6b5a50', '#221b24', '#d8c4a2'] }

function Traje({ tipo, u }: { tipo: Tracos['traje']; u: string }) {
  const corpo = 'M28 440C32 350 74 318 142 300l58 34 58-34c68 18 110 50 114 140z'
  if (tipo === 'placas') return (
    <g>
      <path d={corpo} fill={`url(#${u}aco)`} />
      <path d="M142 300l58 40 58-40 6 22-64 48-64-48z" fill="#2b2f3d" />
      <path d="M22 440c-6-70 18-116 78-126 28 14 40 52 34 126z" fill={`url(#${u}aco)`} stroke="#1a1c28" strokeWidth="3" />
      <path d="M378 440c6-70-18-116-78-126-28 14-40 52-34 126z" fill={`url(#${u}aco)`} stroke="#1a1c28" strokeWidth="3" />
      <path d="M26 402c26-20 74-22 106-6M24 370c26-20 70-24 104-10M374 402c-26-20-74-22-106-6M376 370c-26-20-70-24-104-10" stroke="#1a1c28" strokeWidth="3" fill="none" opacity=".7" />
      <path d="M36 356c14-24 34-34 58-38M364 356c-14-24-34-34-58-38" stroke="#ffd9a0" strokeWidth="4" fill="none" opacity=".55" strokeLinecap="round" />
      <path d="M200 372l16 22-16 26-16-26z" fill="#e7a14c" stroke="#4b2018" strokeWidth="2" />
    </g>
  )
  if (tipo === 'manto') return (
    <g>
      <path d={corpo} fill={`url(#${u}manto)`} />
      <path d="M138 296c-20 30-10 90 40 144h-70C84 380 96 320 138 296zM262 296c20 30 10 90-40 144h70c24-60 12-120-30-144z" fill="#1d1130" opacity=".65" />
      <path d="M140 298c-16 34-2 92 44 142M260 298c16 34 2 92-44 142" stroke="#e7a14c" strokeWidth="5" fill="none" />
      <path d="M150 306l50 64 50-64" stroke="#c9b2e0" strokeWidth="2" fill="none" opacity=".5" />
      <circle cx="200" cy="376" r="13" fill="#7ad6c4" stroke="#e7a14c" strokeWidth="4" />
    </g>
  )
  if (tipo === 'peles') return (
    <g>
      <path d={corpo} fill="#4a2f28" />
      {Array.from({ length: 34 }, (_, i) => {
        const a = (i % 17) / 16, l = i < 17
        const x = l ? 26 + a * 150 : 374 - a * 150, y = 372 - Math.sin(a * 1.45) * 74 + (i % 3) * 7
        return <path key={i} d={`M${x - 17} ${y}q${l ? 5 : 12} 34 ${l ? 7 : 25} 58q${l ? 14 : -4} -24 ${l ? 27 : 9} -58z`} fill={['#8a6a55', '#6d4f40', '#a38670'][i % 3]} />
      })}
      <path d="M150 322l100 118M168 318l98 116" stroke="#24141a" strokeWidth="9" />
    </g>
  )
  return (
    <g>
      <path d={corpo} fill={`url(#${u}couro)`} />
      <path d="M142 300l-22-8 26 66 54 40 54-40 26-66-22 8-58 52z" fill="#2c1b24" />
      <path d="M92 318l124 122M112 312l124 122" stroke="#22131a" strokeWidth="6" />
      <path d="M60 350c20-16 40-24 66-30M340 350c-20-16-40-24-66-30" stroke="#ffce91" strokeWidth="3" strokeDasharray="7 6" fill="none" opacity=".5" />
      <rect x="156" y="372" width="24" height="24" rx="3" transform="rotate(44 168 384)" fill="none" stroke="#e7a14c" strokeWidth="5" />
    </g>
  )
}

function Pessoa({ t, u }: { t: Tracos; u: string }) {
  const largo = { humano: 59, elfo: 53, anao: 67, pequenino: 60, orc: 66, infernal: 56, draconico: 60 }[t.especie]
  const queixo = { humano: 34, elfo: 22, anao: 50, pequenino: 38, orc: 56, infernal: 27, draconico: 40 }[t.especie]
  const E = 200 - largo, D = 200 + largo
  const rosto = `M${E} 166C${E - 2} 92 ${D + 2} 92 ${D} 166C${D} 212 ${200 + queixo + 12} 244 ${200 + queixo * 0.5} 262Q200 272 ${200 - queixo * 0.5} 262C${200 - queixo - 12} 244 ${E} 212 ${E} 166Z`
  const [pc, pe] = PELE[t.pele]
  const [cc] = CABELO[t.corCabelo]
  const olhoX = largo * 0.45
  const orelha = t.especie === 'elfo' || t.especie === 'infernal' ? 'ponta' : t.especie === 'orc' ? 'orc' : 'comum'
  const draco = t.especie === 'draconico'
  const comCabelo = t.cabelo !== 'raspado' && !draco
  const cab = `url(#${u}cab)`

  return (
    <g>
      {t.capuz && <path d="M200 44C100 46 82 150 92 236c4 40-10 62-34 92l142 40 142-40c-24-30-38-52-34-92 10-86-8-190-108-192z" fill="#1c1422" />}
      {comCabelo && t.cabelo === 'longo' && <path d={`M200 74C${E - 34} 72 ${E - 28} 170 ${E - 22} 230c4 44-8 74-22 100 40 12 70 6 84-12h${2 * largo - 80}c14 18 44 24 84 12-14-26-26-56-22-100C${D + 28} 170 ${D + 34} 72 200 74z`} fill={cab} />}
      {comCabelo && t.cabelo === 'crespo' && <g fill={cab}>{Array.from({ length: 22 }, (_, i) => { const a = Math.PI * (0.92 + (i / 21) * 1.16); return <circle key={i} cx={200 + Math.cos(a) * (largo + 14)} cy={160 + Math.sin(a) * 72} r={27 + (i % 3) * 4} /> })}</g>}
      {comCabelo && t.cabelo === 'trancas' && [-1, 1].flatMap((l) => [0, 1, 2].map((i) => (
        <g key={`${l}${i}`} stroke={cab} fill="none" strokeLinecap="round">
          <path d={`M${200 + l * (largo - 6 + i * 7)} ${140 + i * 8}q${l * (16 + i * 6)} 90 ${l * (4 + i * 12)} ${190 - i * 18}`} strokeWidth="15" />
          <path d={`M${200 + l * (largo - 6 + i * 7)} ${140 + i * 8}q${l * (16 + i * 6)} 90 ${l * (4 + i * 12)} ${190 - i * 18}`} stroke="#0d0812" strokeOpacity=".45" strokeWidth="15" strokeDasharray="2 11" strokeLinecap="butt" />
        </g>)))}

      <path d={`M${200 - 36} 226L${200 - 44} 312Q200 356 ${200 + 44} 312L${200 + 36} 226Z`} fill={pe} />
      <path d="M166 304q34 34 68 0l-4 22q-30 24-60 0z" fill={pc} opacity=".45" />
      <Traje tipo={t.traje} u={u} />

      {!draco && [-1, 1].map((l) => {
        const x = 200 + l * (largo - 4)
        const d = orelha === 'ponta' ? `M${x} 162q${l * 26} -20 ${l * 46} -52q${l * 6} 52 ${-l * -8 - l * 46 + l * 2} 88z` : orelha === 'orc' ? `M${x} 164q${l * 22} -14 ${l * 36} -26q0 40 ${-l * 36} 62z` : `M${x} 160q${l * 20} -10 ${l * 17} 14q${-l * 3} 24 ${-l * 17} 28z`
        return <path key={l} d={d} fill={l < 0 ? pc : pe} stroke={pe} strokeWidth="2" />
      })}
      {(t.especie === 'infernal' || draco) && [-1, 1].map((l) => (
        <path key={l} d={`M${200 + l * 26} 118C${200 + l * 40} 70 ${200 + l * 88} 66 ${200 + l * 92} 24C${200 + l * 116} 72 ${200 + l * 96} 116 ${200 + l * 54} 132Z`} fill={`url(#${u}chifre)`} stroke="#1c1016" strokeWidth="2" />
      ))}

      <clipPath id={`${u}rosto`}><path d={rosto} /></clipPath>
      <path d={rosto} fill={`url(#${u}pele)`} />
      <g clipPath={`url(#${u}rosto)`}>
        <path d="M200 80h100v210H206c10-30 2-46 8-64s-6-44-6-60z" fill={pe} opacity=".5" />
        <ellipse cx={200 - largo * 0.55} cy="214" rx="24" ry="17" fill="#ffb873" opacity=".28" />
        <ellipse cx="200" cy="262" rx="40" ry="15" fill="#ffbf7a" opacity=".3" />
        <path d={`M${E} 150q${largo} -26 ${largo * 2} 0v18q-${largo} -14 -${largo * 2} 0z`} fill={pe} opacity=".35" />
        {t.barba === 'curta' && <path d={`M${E - 4} 196q16 26 ${largo - 22} 24q26 -12 52 0q${largo - 30} 4 ${largo - 18} -24v90H${E - 4}z`} fill={cab} opacity=".82" />}
        {draco && Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${E + 8 + (i % 6) * 21 + (Math.floor(i / 6) % 2) * 10} ${112 + Math.floor(i / 6) * 32}q10 13 20 0`} stroke={pe} strokeWidth="3" fill="none" opacity=".55" />)}
      </g>

      {[-1, 1].map((l) => {
        const x = 200 + l * olhoX
        return (
          <g key={l}>
            <ellipse cx={x} cy="177" rx="19" ry="12" fill={pe} opacity=".6" />
            <path d={`M${x - 14} 179q14 -13 28 0q-14 9 -28 0z`} fill="#f2e6d6" />
            <circle cx={x} cy="177.5" r="6.4" fill={OLHO[t.olhos]} />
            {draco ? <ellipse cx={x} cy="177.5" rx="1.6" ry="5.6" fill="#120a10" /> : <circle cx={x} cy="177.5" r="3" fill="#120a10" />}
            <circle cx={x - 2.4} cy="180" r="1.6" fill="#fff5df" />
            <path d={`M${x - 16} 179q16 -16 32 -1`} stroke="#1e1016" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            {!draco && <path d={`M${x - l * 15} 163q${l * 14} -9 ${l * 33} ${t.especie === 'infernal' ? -9 : -1}`} stroke={t.cabelo === 'raspado' ? pe : cc} strokeWidth={t.especie === 'orc' || t.especie === 'anao' ? 8 : 5.5} fill="none" strokeLinecap="round" />}
          </g>
        )
      })}
      {draco ? (
        <g>
          <path d="M183 172h34q35 40 30 74q-47 44 -94 0q-5 -34 30 -74z" fill={pc} stroke={pe} strokeWidth="3" />
          <path d="M190 180h20l8 40h-36z" fill="#ffd8a8" opacity=".22" />
          <path d="M172 230q8 -9 14 2M228 230q-8 -9 -14 2" stroke="#1c1016" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M152 242q48 26 96 0" stroke="#1c1016" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M164 247l5 13 6-9zM236 247l-5 13-6-9z" fill="#f4e8cc" />
          <path d="M200 84l12 30-12 24-12-24zM200 128l8 20-8 16-8-16z" fill={pc} stroke={pe} strokeWidth="2" />
          {[-1, 1].map((l) => <g key={l}><path d={`M${200 + l * 10} 168L${200 + l * 58} 146l${l * 8} 12L${200 + l * 14} 178z`} fill={pe} /><path d={`M${200 + l * 56} 176l${l * 46} -22 ${-l * 12} 30 ${l * 20} 14 ${-l * 32} 12 ${l * 8} 24 ${-l * 38} -14z`} fill={pc} stroke={pe} strokeWidth="3" /></g>)}
        </g>
      ) : (
        <g>
          <path d="M203 170q3 22 12 34q-4 9 -15 8q-9 0 -12 -6" stroke={pe} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M197 172q-3 20 -6 30" stroke="#ffd8a8" strokeWidth="4" opacity=".35" fill="none" strokeLinecap="round" />
          <path d="M180 234q20 7 40 -1" stroke="#421a22" strokeWidth="3.6" fill="none" strokeLinecap="round" />
          <path d="M186 240q14 7 28 0" stroke="#e08c74" strokeWidth="4" opacity=".5" fill="none" strokeLinecap="round" />
          {t.especie === 'orc' && <path d="M174 238l5 -21 8 20zM226 238l-5 -21 -8 20z" fill="#f0e2c0" stroke="#4d3a2c" strokeWidth="1.5" />}
        </g>
      )}
      {t.barba === 'longa' && !draco && (
        <g>
          <path d={`M${E + 1} 186q8 34 38 34q29 -16 ${2 * largo - 78} 0q30 0 38 -34q12 60 -8 104q-20 48 -${largo - 9} 66q-${largo - 26} -18 -${largo - 9} -66q-20 -44 -8 -104z`} fill={cab} />
          <path d="M178 240q22 9 44 0q-22 14 -44 0z" fill="#3a141c" />
          <path d="M170 256q6 44 22 80M200 254v92M230 256q-6 44 -22 80M150 236q4 40 18 66M250 236q-4 40 -18 66" stroke="#0d0812" strokeWidth="3" opacity=".35" fill="none" />
        </g>
      )}
      {comCabelo && (t.cabelo === 'crespo'
        ? <g fill={cab}>{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={E + 4 + i * (largo * 2 - 8) / 8} cy={122 - Math.sin((i / 8) * Math.PI) * 24} r="21" />)}</g>
        : <g>
            <path d={t.cabelo === 'curto'
              ? `M${E - 7} 178C${E - 20} 100 ${E + 20} 74 196 72C${D - 8} 66 ${D + 22} 104 ${D + 7} 178q-6 -26 -14 -40q-22 -4 -40 -20q-30 24 -${largo * 2 - 50} 18q-9 16 -${11} 42z`
              : `M${E - 9} 206C${E - 24} 104 ${E + 18} 72 200 70C${D - 18} 72 ${D + 24} 104 ${D + 9} 206q-2 -52 -26 -72q-26 -8 -40 -28q-14 22 -46 32q-22 20 -${largo * 2 - 76} 68z`} fill={cab} />
            <path d={`M${E + 6} 132Q${E + 24} 92 196 84M${E + 30} 126q20 -26 50 -32M${D - 10} 128Q${D - 14} 98 214 84`} stroke={cc} strokeWidth="3" fill="none" opacity=".6" strokeLinecap="round" />
          </g>)}
      {t.cicatriz && <path d={`M${200 - olhoX - 8} 148l12 26M${200 - olhoX + 6} 188l9 26`} stroke="#ffd2bd" strokeWidth="4" strokeLinecap="round" opacity=".85" />}
      {t.capuz && <path d={`M200 44C112 46 88 140 98 240c2 34 22 62 50 78C124 262 116 100 200 96c84 4 76 166 52 222 28-16 48-44 50-78 10-100-14-194-102-196z`} fill={`url(#${u}manto)`} />}
      <path d={`M${E - 1} 190C${E} 216 ${200 - queixo - 12} 244 ${200 - queixo * 0.5} 261`} stroke="#ffc684" strokeWidth="4" fill="none" opacity=".7" strokeLinecap="round" />
    </g>
  )
}

function Bicho({ tipo, olhos, u }: { tipo: Tracos['animal']; olhos: string; u: string }) {
  const [c, e, claro] = PELAGEM[tipo]
  const pelo = `url(#${u}pelo)`
  if (tipo === 'ave') return (
    <g>
      <path d="M70 440C60 330 100 280 140 230h120c40 50 80 100 70 210z" fill={pelo} />
      {Array.from({ length: 28 }, (_, i) => <path key={i} d={`M${108 + (i % 7) * 27 + (Math.floor(i / 7) % 2) * 12} ${306 + Math.floor(i / 7) * 34}q13 26 26 0`} stroke={claro} strokeWidth="4" fill="none" opacity=".4" />)}
      <path d="M200 84c-72 0-94 58-88 112 6 50 46 82 88 82s82-32 88-82c6-54-16-112-88-112z" fill={pelo} />
      <path d="M200 150c-20-26-70-22-72 24-2 40 40 62 72 66 32-4 74-26 72-66-2-46-52-50-72-24z" fill={claro} />
      {[-1, 1].map((l) => <g key={l}><circle cx={200 + l * 36} cy="178" r="21" fill={e} /><circle cx={200 + l * 36} cy="178" r="17" fill={olhos} /><circle cx={200 + l * 36} cy="178" r="9" fill="#120a10" /><circle cx={200 + l * 36 - 5} cy="184" r="3" fill="#fff" /><path d={`M${200 + l * 10} 150L${200 + l * 74} 126`} stroke={e} strokeWidth="13" strokeLinecap="round" /></g>)}
      <path d="M184 186q16 -14 32 0q2 26 -16 46q-18 -20 -16 -46z" fill="#e7a14c" stroke="#4b2018" strokeWidth="3" />
    </g>
  )
  const urso = tipo === 'urso', gato = tipo === 'felino'
  const foc = urso ? 46 : gato ? 36 : 28
  return (
    <g>
      <path d="M58 440C62 340 98 280 136 236h128c38 44 74 104 78 204z" fill={pelo} />
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${84 + (i % 11) * 22} ${300 + Math.floor(i / 11) * 52 - Math.sin(((i % 11) / 10) * Math.PI) * 22}l12 50 14 -50z`} fill={i % 2 ? c : claro} opacity={i % 2 ? 0.7 : 0.35} />)}
      {[-1, 1].map((l) => urso
        ? <g key={l}><circle cx={200 + l * 74} cy="104" r="31" fill={pelo} /><circle cx={200 + l * 74} cy="106" r="17" fill={e} /></g>
        : <g key={l}><path d={`M${200 + l * 28} 118L${200 + l * (gato ? 84 : 78)} ${gato ? 62 : 28}L${200 + l * 98} 160Z`} fill={pelo} /><path d={`M${200 + l * 48} 116L${200 + l * (gato ? 80 : 76)} ${gato ? 80 : 56}L${200 + l * 86} 144Z`} fill={e} /></g>)}
      <path d={urso ? 'M200 82C120 82 88 140 96 200c6 48 52 84 104 84s98-36 104-84c8-60-24-118-104-118z' : 'M200 92C136 92 96 132 90 190l24 14-8 22 34 8c14 28 34 46 60 50 26-4 46-22 60-50l34-8-8-22 24-14C304 132 264 92 200 92z'} fill={pelo} />
      {!urso && !gato && <path d="M96 196c30-10 60 0 78 26l26 58c-28-6-46-24-60-46l-34-8 8-22zM304 196c-30-10-60 0-78 26l-26 58c28-6 46-24 60-46l34-8-8-22z" fill={claro} opacity=".9" />}
      {gato && <path d="M150 226L84 214M150 236L82 240M250 226L316 214M250 236L318 240" stroke={claro} strokeWidth="2.5" strokeLinecap="round" />}
      {gato && <path d="M200 96v34M182 98l6 30M218 98l-6 30M110 176l30 6M290 176l-30 6" stroke={e} strokeWidth="6" strokeLinecap="round" />}
      <path d={`M${200 - foc} 206Q200 ${gato ? 178 : 164} ${200 + foc} 206Q${200 + foc + 5} 258 200 270Q${200 - foc - 5} 258 ${200 - foc} 206Z`} fill={urso || gato ? claro : c} />
      {[-1, 1].map((l) => <g key={l}><path d={`M${200 + l * 24} 180q${l * 16} -20 ${l * 38} -10q${-l * 12} 18 ${-l * 38} 10z`} fill="#150c12" /><circle cx={200 + l * 42} cy="173" r="7" fill={olhos} /><circle cx={200 + l * 42} cy="173" r="3" fill="#120a10" /><circle cx={200 + l * 42 - 2} cy="176" r="1.6" fill="#fff" /></g>)}
      <path d="M182 216q18 -10 36 0q-2 16 -18 20q-16 -4 -18 -20z" fill="#1a1016" />
      <path d="M188 218q8 -4 14 -2" stroke="#ffd9a0" strokeWidth="3" opacity=".6" strokeLinecap="round" fill="none" />
      <path d="M200 236v12M200 248q-12 12 -24 4M200 248q12 12 24 4" stroke="#1a1016" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
}

export function Retrato({ tracos: t, imagem, nome, animal = false }: { tracos: Tracos; imagem?: string; nome: string; animal?: boolean }) {
  const u = `r${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  if (imagem) return <img className="retrato" src={imagem} alt={`Retrato de ${nome}`} />
  const pele = PELE[t.pele], cab = CABELO[t.corCabelo], pelo = PELAGEM[t.animal]
  const grad = (id: string, a: string, b: string) => <linearGradient id={u + id} x1="0.2" y1="1" x2="0.8" y2="0"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
  return (
    <svg className="retrato" viewBox="0 0 400 440" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Retrato de ${nome}`}>
      <defs>
        <radialGradient id={`${u}fundo`} cx=".32" cy=".95" r="1.1"><stop offset="0" stopColor="#a8502f" /><stop offset=".42" stopColor="#4a1f3a" /><stop offset="1" stopColor="#10212c" /></radialGradient>
        {grad('pele', pele[0], pele[1])}{grad('cab', cab[0], cab[1])}{grad('pelo', pelo[0], pelo[1])}
        {grad('aco', '#a9adb8', '#343a4c')}{grad('manto', '#6a3f86', '#251638')}{grad('couro', '#8a5638', '#33202a')}{grad('chifre', '#cdb591', '#33242a')}
        <filter id={`${u}tinta`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="r" />
          <feDisplacementMap in="SourceGraphic" in2="r" scale="7" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency=".02 .3" numOctaves="2" seed="9" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .66  .34 0 0 0 -.13" />
          <feComposite in2="d" operator="in" result="p" />
          <feMerge><feMergeNode in="d" /><feMergeNode in="p" /></feMerge>
        </filter>
      </defs>
      <rect width="400" height="440" fill={`url(#${u}fundo)`} />
      <g filter={`url(#${u}tinta)`}>
        <path d="M-20 300Q90 210 60 60T250 -20L-20 -20ZM420 340Q320 260 360 120T300 -20H420Z" fill="#0c1a24" opacity=".35" />
        {animal ? <Bicho tipo={t.animal} olhos={OLHO[t.olhos === 'castanhos' ? 'dourados' : t.olhos]} u={u} /> : <Pessoa t={t} u={u} />}
      </g>
    </svg>
  )
}
