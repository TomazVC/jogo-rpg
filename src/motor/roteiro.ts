import type { Atributo, Campanha, Opcao, Rolagem, Turno } from '../tipos'
import { CAPITULOS_SINO, EPILOGO, generico } from '../dados/sino'
import { PERICIAS, capituloAtual } from './regras'

/** Mestre de bolso: conduz a aventura incluída sem IA, a partir das cenas escritas. */
const vazio: Turno = {
  narracao: '', opcoes: [], pv: 0, ouro: 0, itens_ganhos: [], itens_perdidos: [], companheiros: [], memorias: [],
  capitulo_concluido: false, resumo_capitulo: '', busca: [],
}

const cenasDe = (c: Campanha) => CAPITULOS_SINO[Math.min(capituloAtual(c).n, CAPITULOS_SINO.length) - 1]
const opcoesDe = (c: Campanha, cena: number): Opcao[] =>
  cenasDe(c).cenas[cena].escolhas.map(({ texto, atributo, pericia, cd }) => ({ texto, atributo, pericia, cd }))

export function abrirCena(c: Campanha): Turno {
  const cena = Math.min(c.cena, cenasDe(c).cenas.length - 1)
  const comTurma = c.companheiros.length && capituloAtual(c).n === 1 && cena === 0
    ? `\n\n${c.companheiros.map((x) => x.nome).join(', ')} ${c.companheiros.length > 1 ? 'estão' : 'está'} ao seu lado.` : ''
  return { ...vazio, narracao: cenasDe(c).cenas[cena].texto + comTurma, opcoes: opcoesDe(c, cena) }
}

export function resolverCena(c: Campanha, acao: string, r: Rolagem): { turno: Turno; cena: number } {
  const cap = cenasDe(c)
  const i = Math.min(c.cena, cap.cenas.length - 1)
  const escolha = cap.cenas[i].escolhas.find((x) => x.texto === acao)
  const desfecho = escolha ? (r.sucesso ? escolha.sucesso : escolha.falha) : generico(r.atributo, r.sucesso)
  const dano = r.sucesso ? 0 : (escolha?.dano ?? 2) + (r.d20 === 1 ? 1 : 0)
  const caiu = c.personagem.pv - dano <= 0
  const ultimo = i === cap.cenas.length - 1
  const final = ultimo && capituloAtual(c).n >= CAPITULOS_SINO.length

  const turno: Turno = {
    ...vazio, pv: -dano,
    ouro: r.sucesso ? (escolha?.ouro ?? 0) : 0,
    itens_ganhos: escolha?.ganha && !c.personagem.itens.some((x) => x.nome === escolha.ganha!.nome) ? [escolha.ganha] : [],
    narracao: desfecho,
  }
  // Quem cai fica na mesma cena: se sobreviver, a história retoma dela.
  if (caiu) return { turno: { ...turno, itens_ganhos: [], narracao: `${desfecho}\n\nSuas pernas cedem. O frio parece macio, e isso é um mau sinal.` }, cena: i }
  if (ultimo) return { turno: { ...turno, narracao: final ? `${desfecho}\n\n${EPILOGO}` : desfecho, capitulo_concluido: true, resumo_capitulo: cap.resumo }, cena: i }
  return { turno: { ...turno, narracao: `${desfecho}\n\n${cap.cenas[i + 1].texto}`, opcoes: opcoesDe(c, i + 1) }, cena: i + 1 }
}

const VERBOS: [string, RegExp][] = [
  ['Furtividade', /escond|furtiv|silenci|sorrateir|sem ser vist/], ['Prestidigitação', /roub|furt|bols|fechadura|tranca|desarm/],
  ['Acrobacia', /salt|pul|esquiv|desvi|equilibr|corr/], ['Intimidação', /amea|intimid|assust|grit/],
  ['Enganação', /ment|engan|disfar|fing|blef/], ['Atuação', /cant|danc|toc[ao]|atu[ao]|historia/],
  ['Persuasão', /convenc|fal[ao]|pe[cd]|negoci|convers|pergunt|acalm/], ['Investigação', /investig|procur|examin|revist|analis/],
  ['Arcanismo', /magi|feitic|runa|encant|conjur/], ['História', /lembr|record|histor/], ['Medicina', /cur[ao]|curar|trat|ferid|socorr/],
  ['Lidar com Animais', /animal|lobo|cavalo|fera/], ['Sobrevivência', /rastr|abrig|fogo|fogueira|cac[ao]/],
  ['Intuição', /sent|intui|desconfi|verdade/], ['Religião', /rez|orac|deus|sagrad/],
  ['Percepção', /olh|observ|escut|ouv|espi/], ['Atletismo', /empurr|escal|levant|arromb|quebr|atac|lut|golpe|segur|nad|forc/],
]

/** Entende uma ação escrita à mão sem usar IA. */
export function interpretarSemIA(texto: string): Opcao {
  const t = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const pericia = VERBOS.find(([, re]) => new RegExp(`\\b(?:${re.source})`).test(t))?.[0] ?? 'Percepção'
  return { texto, pericia, atributo: PERICIAS[pericia] as Atributo, cd: 13 }
}
