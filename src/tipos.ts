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

export interface Opcao { texto: string; atributo: Atributo; pericia: string | null; cd: number }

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
}

export interface Capitulo {
  n: number
  titulo: string
  concluido: boolean
  resumo: string
  mensagens: Mensagem[]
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
  grupo: Grupo
  personagem: Personagem
  companheiros: Companheiro[]
  capitulos: Capitulo[]
  opcoes: Opcao[]
  memorias: string[]
  busca: string[]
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
  companheiros: { nome: string; pv: number }[]
  memorias: string[]
  capitulo_concluido: boolean
  resumo_capitulo: string
  busca: string[]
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
