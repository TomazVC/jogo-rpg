export const ATRIBUTOS = ['for', 'des', 'con', 'int', 'sab', 'car'] as const
export type Atributo = (typeof ATRIBUTOS)[number]
export type Atributos = Record<Atributo, number>

export interface Nomeado { nome: string; descricao: string }

export interface Classe {
  id: string
  nome: string
  descricao: string
  positivos: string[]
  negativos: string[]
  atributos: Atributos
  dado: number
  pericias: string[]
  habilidades: Nomeado[]
  itens: Nomeado[]
}

export const ESPECIES = ['humano', 'elfo', 'anao', 'pequenino', 'orc', 'infernal', 'draconico'] as const
export const CABELOS = ['curto', 'longo', 'trancas', 'raspado', 'crespo'] as const
export const BARBAS = ['nenhuma', 'curta', 'longa'] as const
export const IDADES = ['jovem', 'adulto', 'velho'] as const
export const FEICOES = ['suave', 'forte'] as const
export const TRAJES = ['placas', 'couro', 'manto', 'peles'] as const
export const ANIMAIS = ['lobo', 'raposa', 'felino', 'urso', 'ave'] as const
export const PELES = ['clara', 'media', 'escura', 'verde', 'vermelha', 'azul', 'cinza'] as const
export const CORES_CABELO = ['preto', 'castanho', 'loiro', 'ruivo', 'grisalho', 'branco', 'azul'] as const
export const CORES_OLHOS = ['castanhos', 'azuis', 'verdes', 'dourados', 'vermelhos', 'cinzentos'] as const

export interface Tracos {
  especie: (typeof ESPECIES)[number]
  pele: (typeof PELES)[number]
  cabelo: (typeof CABELOS)[number]
  corCabelo: (typeof CORES_CABELO)[number]
  olhos: (typeof CORES_OLHOS)[number]
  barba: (typeof BARBAS)[number]
  traje: (typeof TRAJES)[number]
  idade: (typeof IDADES)[number]
  feicao: (typeof FEICOES)[number]
  capuz: boolean
  cicatriz: boolean
  animal: (typeof ANIMAIS)[number]
}

export interface Companheiro {
  id: string
  tipo: 'aventureiro' | 'animal'
  nome: string
  descricao: string
  pv: number
  pvMax: number
  tracos: Tracos
  retrato?: string
  /** De 1, hostil, a 5, leal. */
  laco?: number
}

export interface Personagem {
  nome: string
  descricao: string
  motivacao: string
  classe: Classe
  atributos: Atributos
  nivel: number
  pv: number
  pvMax: number
  ouro: number
  itens: Nomeado[]
  tracos: Tracos
  retrato?: string
}

export interface Opcao {
  texto: string
  atributo: Atributo
  pericia: string | null
  cd: number
  /** Palavras da ação no idioma do livro, para achar o trecho certo. */
  busca?: string[]
  acao?: 'atacar' | 'defender' | 'fugir' | 'manobra'
  alvo?: string
}

export interface Missao { titulo: string; objetivo: string; situacao: 'ativa' | 'concluida' | 'falhou' }
export interface Pessoa { nome: string; descricao: string; fala: string; relacao: string; situacao: 'vivo' | 'morto' | 'sumido'; lugar: string; retrato?: string; /** De 1, hostil, a 5, leal. */ laco?: number }
export interface Lugar { nome: string; descricao: string; x: number; y: number; ligacoes: string[] }

/** O que o mestre sabe do mundo a cada cena. O jogo guarda, a IA só propõe mudanças. */
export interface Diario {
  lugar: string
  momento: string
  missoes: Missao[]
  pessoas: Pessoa[]
  lugares: Lugar[]
  /** Quantas jogadas o capítulo tinha quando uma missão andou pela última vez. */
  avanco: number
}

/** As missões que levam um capítulo de livro importado até o fim. */
export interface Plano { objetivo: string; missoes: { titulo: string; secoes: string[]; feita: boolean }[]; necessarias: number }

export const FORCAS = ['fraco', 'comum', 'forte', 'chefe'] as const
export type Forca = (typeof FORCAS)[number]
export interface Inimigo { id: string; nome: string; forca: Forca; pv: number; pvMax: number; ca: number; ataque: number; dano: number; extra: number }
export interface Combate { rodada: number; inimigos: Inimigo[] }

export const AMBIENTES = ['silencio', 'vento', 'floresta', 'caverna', 'agua', 'fogueira', 'cidade', 'tensao'] as const
export type Ambiente = (typeof AMBIENTES)[number]

export interface Rolagem {
  d20: number
  bonus: number
  total: number
  cd: number
  sucesso: boolean
  critico: boolean
  atributo: Atributo
  pericia: string | null
}

export interface Mensagem {
  id: string
  autor: 'mestre' | 'jogador'
  texto: string
  rolagem?: Rolagem
  avisos?: string[]
  /** Em 1 ou 2 frases: é o que o mestre e o jogador relembram depois. */
  resumo?: string
  /** O que o jogo calculou nesta rodada de combate. */
  eventos?: string[]
  /** Quem diz cada fala, com as primeiras palavras dela. */
  falas?: Fala[]
}

export interface Fala { quem: string; inicio: string }

export interface Capitulo {
  n: number
  titulo: string
  concluido: boolean
  resumo: string
  mensagens: Mensagem[]
  plano?: Plano
  /** O começo do capítulo já resumido, até a mensagem de número `ate`. */
  historia?: { texto: string; ate: number }
}

export type Grupo = 'solo' | 'companheiros' | 'animal'
export type Situacao = 'jogando' | 'subir-nivel' | 'entre-capitulos' | 'fim' | 'morto'

export interface Campanha {
  id: string
  nome: string
  aventuraId: string
  aventuraTitulo: string
  criadaEm: number
  jogadaEm: number
  /** Sobe a cada gravação: uma cópia antiga nunca substitui uma mais nova. */
  rev?: number
  grupo: Grupo
  personagem: Personagem
  companheiros: Companheiro[]
  capitulos: Capitulo[]
  opcoes: Opcao[]
  memorias: string[]
  busca: string[]
  secoes: string[]
  diario: Diario
  combate: Combate | null
  ambiente: Ambiente
  cena: number
  morte: { sucessos: number; falhas: number }
  situacao: Situacao
}

/** O que o mestre (IA ou roteiro) devolve a cada turno. */
export interface Turno {
  narracao: string
  opcoes: Opcao[]
  pv: number
  ouro: number
  itens_ganhos: Nomeado[]
  itens_perdidos: string[]
  companheiros: { nome: string; pv: number; laco?: number }[]
  memorias: string[]
  capitulo_concluido: boolean
  resumo_capitulo: string
  busca: string[]
  resumo?: string
  falas?: Fala[]
  itens_usados?: string[]
  lugar?: string
  lugar_descricao?: string
  direcao?: string
  momento?: string
  missoes?: { titulo: string; objetivo: string; situacao: Missao['situacao']; plano: number }[]
  pessoas?: Omit<Pessoa, 'retrato'>[]
  inimigos?: { nome: string; forca: Forca; quantidade: number }[]
  secoes?: string[]
  ambiente?: Ambiente
}

export interface Rascunho {
  id: string
  passo: number
  nome: string
  aventuraId: string
  personagemNome: string
  descricao: string
  grupo: Grupo | null
  companheiros: { id: string; nome: string; descricao: string; retrato?: string }[]
  classe: Classe | null
  pedidoClasse: string
  motivacao: string
  tracos: Tracos | null
  tracosDe: string
  retrato?: string
}
