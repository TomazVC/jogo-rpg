import type { Campanha, Companheiro, Opcao, Rascunho, Rolagem, Tracos } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { interpretar, narrar, planejar, resumir, titulosCapitulos } from '../ia/mestre'
import { CAPITULOS_SINO } from '../dados/sino'
import { tracosDeTexto } from './tracos'
import { narrarCombateSemIA, resolverRodada } from './combate'
import { diarioVazio } from './diario'
import { abrirCapitulo, aplicarTurno, capituloAtual, novoId, pvInicial, registrarAcao, rolar } from './regras'
import { abrirCena, interpretarSemIA, resolverCena } from './roteiro'
import { type Livro, feitoPorIA } from './livro'

export const SINO = { id: 'sino-afundado', titulo: 'O Sino Afundado' }

export function criarCampanha(r: Rascunho, livro: Livro | null, tracos: Tracos): Campanha {
  const classe = r.classe!
  const pvMax = pvInicial(classe.atributos, classe.dado)
  const companheiros: Companheiro[] = r.grupo === 'solo' ? [] : r.companheiros.map((x) => ({
    id: x.id, tipo: r.grupo === 'animal' ? 'animal' : 'aventureiro', nome: x.nome.trim(), descricao: x.descricao.trim(),
    pv: 9, pvMax: 9, tracos: tracosDeTexto(x.descricao), retrato: x.retrato, laco: 3,
  }))
  const base: Campanha = {
    id: novoId(), nome: r.nome.trim(), aventuraId: r.aventuraId, aventuraTitulo: livro?.titulo ?? SINO.titulo,
    criadaEm: Date.now(), jogadaEm: Date.now(), grupo: r.grupo ?? 'solo', companheiros,
    personagem: {
      nome: r.personagemNome.trim(), descricao: r.descricao.trim(), motivacao: r.motivacao.trim(), classe, atributos: classe.atributos,
      nivel: 1, pv: pvMax, pvMax, ouro: 10, itens: [...classe.itens], tracos, retrato: r.retrato,
    },
    capitulos: [], opcoes: [], memorias: [], busca: [], secoes: [], diario: diarioVazio(), combate: null, ambiente: 'silencio', cena: 0, morte: { sucessos: 0, falhas: 0 }, situacao: 'jogando',
  }
  return abrirCapitulo(base, titulosCapitulos(r.aventuraId, livro)[0])
}

export const ultimoCapitulo = (c: Campanha, livro: Livro | null) =>
  capituloAtual(c).n >= (c.aventuraId === SINO.id ? CAPITULOS_SINO.length : livro?.capitulos.length ?? 0)

export class FaltaConexao extends Error {}
export class FaltaLivro extends Error {}

export function modoDe(c: Campanha, con: Conexao | null, livro: Livro | null): 'ia' | 'roteiro' | 'sem-ia' | 'sem-livro' {
  if (c.aventuraId === SINO.id) return con ? 'ia' : 'roteiro'
  return !livro ? 'sem-livro' : con ? 'ia' : 'sem-ia'
}

/** Resolve a escolha do jogador: em combate, o jogo calcula a rodada inteira. */
export function agir(c: Campanha, o: Opcao): { campanha: Campanha; rolagem?: Rolagem } {
  if (c.combate) return resolverRodada(c, o)
  const rolagem = rolar(c.personagem, o)
  return { campanha: registrarAcao(c, o.texto, rolagem, o.busca), rolagem }
}

/** Pede ao mestre a resposta para o estado atual: abertura de capítulo ou consequência da última ação. */
export async function responder(c: Campanha, con: Conexao | null, livro: Livro | null, regras: Livro[], aoNarrar?: (t: string) => void): Promise<Campanha> {
  const modo = modoDe(c, con, livro)
  if (modo === 'sem-livro') throw new FaltaLivro('Importe de novo o arquivo desta aventura para continuar.')
  if (modo === 'sem-ia') throw new FaltaConexao('Conecte sua IA em Configurações para continuar esta aventura.')
  if (modo === 'ia') {
    // Capítulos de livro são grandes: antes da primeira cena, o mestre escolhe as missões que levam ao fim.
    if (livro && !feitoPorIA(livro.id) && !capituloAtual(c).plano) {
      const plano = await planejar(con!, livro, capituloAtual(c))
      c = { ...c, capitulos: [...c.capitulos.slice(0, -1), { ...capituloAtual(c), plano }] }
    }
    // O resumo do começo do capítulo é feito ao lado da narração. Se falhar, fica para a próxima jogada.
    const [turno, historia] = await Promise.all([narrar(con!, c, livro, regras, aoNarrar), resumir(con!, capituloAtual(c)).catch(() => capituloAtual(c).historia)])
    if (historia) c = { ...c, capitulos: [...c.capitulos.slice(0, -1), { ...capituloAtual(c), historia }] }
    const nova = aplicarTurno(c, turno)
    // Mantém as cenas escritas perto do ponto da história, caso o jogador desconecte a IA depois.
    const turnos = capituloAtual(nova).mensagens.filter((m) => m.autor === 'jogador').length
    return { ...nova, cena: Math.min(2, Math.floor(turnos / 4)) }
  }
  const ultima = capituloAtual(c).mensagens.at(-1)
  if (ultima?.eventos) return aplicarTurno(c, narrarCombateSemIA(c, ultima.eventos))
  if (ultima?.autor !== 'jogador' || !ultima.rolagem) return aplicarTurno(c, abrirCena(c))
  const { turno, cena } = resolverCena(c, ultima.texto, ultima.rolagem)
  return { ...aplicarTurno(c, turno), cena }
}

export const entender = (c: Campanha, con: Conexao | null, texto: string): Promise<Opcao> =>
  con ? interpretar(con, c, texto) : Promise.resolve(interpretarSemIA(texto))
