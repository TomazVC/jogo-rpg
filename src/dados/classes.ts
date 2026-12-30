import type { Atributo, Classe, Nomeado } from '../tipos'
import { ATRIBUTOS } from '../tipos'
import { equilibrar, novoId } from '../motor/regras'

type Linha = [id: string, nome: string, dado: number, ordem: string, pericias: string[], descricao: string, positivos: string[], negativos: string[], habilidades: [string, string][], itens: [string, string][]]

const LINHAS: Linha[] = [
  ['barbaro', 'Bárbaro', 12, 'for con des sab car int', ['Atletismo', 'Intimidação', 'Sobrevivência'],
    'Luta com o corpo inteiro e deixa a raiva decidir quando parar.',
    ['Aguenta mais golpes que qualquer um', 'Força para arrombar, erguer e quebrar', 'Sente-se em casa na natureza'],
    ['Sutileza não é o seu forte', 'Pouco preparo para magia e estudo', 'A fúria pode assustar aliados'],
    [['Fúria', 'Entra em um estado feroz que aumenta a força e abafa a dor.'], ['Sentido de Perigo', 'Percebe armadilhas e ataques um instante antes.'], ['Golpe Imprudente', 'Ataca sem defesa para acertar com tudo.']],
    [['Machado grande', 'Pesado, com a lâmina marcada de uso.'], ['Manto de pele', 'Quente e com cheiro de fumaça.'], ['Ração de viagem', 'Comida seca para alguns dias.']]],
  ['bardo', 'Bardo', 8, 'car des sab con int for', ['Atuação', 'Persuasão', 'Enganação'],
    'Transforma palavra e música em magia, e quase toda porta em convite.',
    ['Convence, encanta e distrai', 'Sabe um pouco de tudo', 'Inspira quem está por perto'],
    ['Frágil em luta corpo a corpo', 'Chama atenção quando não devia', 'Pouca força física'],
    [['Inspiração', 'Uma frase ou melodia que dá coragem a um aliado.'], ['Palavra Cortante', 'Um insulto mágico que faz o inimigo vacilar.'], ['Canção de Cura', 'Fecha feridas leves com uma melodia.']],
    [['Alaúde', 'Afinado, apesar da estrada.'], ['Florete', 'Fino, rápido e elegante.'], ['Roupa de gala', 'Para entrar onde não foi convidado.']]],
  ['clerigo', 'Clérigo', 8, 'sab con for car int des', ['Medicina', 'Religião', 'Intuição'],
    'Carrega a força de uma divindade nas mãos: cura, protege e expulsa trevas.',
    ['Cura ferimentos', 'Firme contra mortos-vivos', 'Bem protegido por armadura'],
    ['Preso aos votos da sua fé', 'Lento e barulhento', 'Ataque à distância limitado'],
    [['Toque de Cura', 'Restaura a vida de quem está ferido.'], ['Expulsar Mortos-Vivos', 'Uma luz sagrada que afasta o que não deveria andar.'], ['Bênção', 'Guia a mão dos aliados por alguns instantes.']],
    [['Maça', 'Simples e confiável.'], ['Símbolo sagrado', 'Fica morno quando há perigo.'], ['Escudo', 'Traz o emblema da sua fé.']]],
  ['druida', 'Druida', 8, 'sab con des int car for', ['Natureza', 'Lidar com Animais', 'Sobrevivência'],
    'Fala pela terra, pelos bichos e pelo tempo, e às vezes vira um deles.',
    ['Assume a forma de animais', 'Entende feras e plantas', 'Sobrevive em qualquer ermo'],
    ['Desconfortável em cidades', 'Evita armaduras de metal', 'Ligado demais ao equilíbrio natural'],
    [['Forma Selvagem', 'Transforma-se em um animal que já viu.'], ['Voz das Feras', 'Conversa com animais.'], ['Raízes Vivas', 'Faz plantas prenderem os inimigos.']],
    [['Cajado de carvalho', 'Ainda brota na primavera.'], ['Bolsa de ervas', 'Para chás, curas e venenos leves.'], ['Foice pequena', 'Corta planta e corda.']]],
  ['guerreiro', 'Guerreiro', 10, 'for con des sab int car', ['Atletismo', 'Intimidação', 'Percepção'],
    'Treinou até a arma virar parte do braço. Confiável em qualquer briga.',
    ['Domina todas as armas', 'Resistente e bem protegido', 'Recupera o fôlego em combate'],
    ['Sem magia própria', 'Resolve melhor lutando que falando', 'Armadura atrapalha a furtividade'],
    [['Retomar Fôlego', 'Recupera parte da vida no meio da luta.'], ['Surto de Ação', 'Faz em um instante o trabalho de dois.'], ['Postura Defensiva', 'Protege quem está ao lado.']],
    [['Espada longa', 'Equilibrada e bem afiada.'], ['Escudo', 'Marcado por batalhas antigas.'], ['Cota de malha', 'Pesada, mas já salvou sua vida.']]],
  ['monge', 'Monge', 8, 'des sab con for int car', ['Acrobacia', 'Furtividade', 'Intuição'],
    'Corpo e mente em disciplina total. A arma é o próprio movimento.',
    ['Rápido e ágil', 'Luta bem de mãos vazias', 'Mente difícil de abalar'],
    ['Usa pouca proteção', 'Depende de concentração', 'Tem poucos bens'],
    [['Rajada de Golpes', 'Vários ataques em uma só respiração.'], ['Passo do Vento', 'Salta e corre além do normal.'], ['Mente Quieta', 'Resiste ao medo e à ilusão.']],
    [['Bastão', 'Liso de tanto treino.'], ['Contas de meditação', 'Uma para cada promessa.'], ['Dardos', 'Leves e silenciosos.']]],
  ['paladino', 'Paladino', 10, 'for car con sab int des', ['Persuasão', 'Religião', 'Atletismo'],
    'Um juramento o move, e esse juramento tem poder de verdade.',
    ['Golpes carregados de luz', 'Presença que inspira confiança', 'Cura com as mãos'],
    ['Quebrar o juramento custa caro', 'Previsível para inimigos espertos', 'Péssimo em passar despercebido'],
    [['Golpe Divino', 'Soma luz sagrada à força da arma.'], ['Imposição de Mãos', 'Cura ferimentos e doenças.'], ['Sentir o Mal', 'Percebe presenças profanas.']],
    [['Martelo de guerra', 'Gravado com o seu juramento.'], ['Escudo', 'Polido toda manhã.'], ['Armadura pesada', 'Brilha até no escuro.']]],
  ['patrulheiro', 'Patrulheiro', 10, 'des sab con for int car', ['Sobrevivência', 'Percepção', 'Furtividade'],
    'Lê pegadas como quem lê um livro e raramente erra a flecha.',
    ['Rastreia quase tudo', 'Mortal à distância', 'Prepara-se bem para viagens'],
    ['Reservado demais em sociedade', 'Menos eficaz em lugares apertados', 'Magia limitada'],
    [['Marca do Caçador', 'Escolhe um alvo e não o perde mais.'], ['Olhos do Ermo', 'Nota rastros e perigos na natureza.'], ['Tiro Certeiro', 'Uma flecha calma, no ponto fraco.']],
    [['Arco longo', 'Madeira escura, corda nova.'], ['Aljava', 'Vinte flechas.'], ['Capa de viagem', 'Some entre as árvores.']]],
  ['ladino', 'Ladino', 8, 'des int car sab con for', ['Furtividade', 'Prestidigitação', 'Investigação'],
    'Entra sem bater, sai sem ser visto e leva o que veio buscar.',
    ['Mestre em se esconder', 'Abre trancas e desarma armadilhas', 'Ataque fatal pelas costas'],
    ['Frágil em luta aberta', 'Ganha desconfiança com facilidade', 'Pouca força bruta'],
    [['Ataque Furtivo', 'Golpe preciso em quem está distraído.'], ['Ação Ardilosa', 'Some, corre ou recua num piscar de olhos.'], ['Gíria das Ruas', 'Reconhece sinais e códigos do submundo.']],
    [['Adagas gêmeas', 'Uma na mão, outra escondida.'], ['Ferramentas de ladrão', 'Gazuas em um estojo de couro.'], ['Capuz escuro', 'Esconde o rosto e a intenção.']]],
  ['feiticeiro', 'Feiticeiro', 6, 'car con des sab int for', ['Arcanismo', 'Enganação', 'Intimidação'],
    'A magia nasceu no sangue. Nem sempre pede licença para sair.',
    ['Magia poderosa e instintiva', 'Molda feitiços na hora', 'Presença marcante'],
    ['Muito frágil', 'A magia às vezes escapa do controle', 'Conhece poucos feitiços'],
    [['Chama Interior', 'Lança fogo com um gesto.'], ['Moldar Magia', 'Estica, dobra ou silencia um feitiço.'], ['Pele Arcana', 'Uma camada de energia que desvia golpes.']],
    [['Cristal bruto', 'Vibra perto de magia.'], ['Adaga', 'Para quando a magia falha.'], ['Manto bordado', 'Os fios mudam de cor com o humor.']]],
  ['bruxo', 'Bruxo', 8, 'car con sab int des for', ['Arcanismo', 'Enganação', 'Religião'],
    'Fez um pacto com algo antigo. O poder veio. A conta também virá.',
    ['Ataque mágico constante', 'Conhece segredos proibidos', 'Enxerga na escuridão mágica'],
    ['Deve favores ao seu patrono', 'Poucos feitiços fortes por vez', 'Mal visto por religiosos'],
    [['Rajada Sombria', 'Um raio de energia que nunca se esgota.'], ['Sussurro do Patrono', 'Pede uma resposta. Talvez goste dela.'], ['Maldição', 'Marca um inimigo com má sorte.']],
    [['Tomo do pacto', 'Algumas páginas se escrevem sozinhas.'], ['Bastão entalhado', 'Frio ao toque.'], ['Amuleto', 'O olho no centro parece piscar.']]],
  ['mago', 'Mago', 6, 'int con des sab car for', ['Arcanismo', 'História', 'Investigação'],
    'Estudou por anos o que outros chamam de impossível. Anotou tudo.',
    ['Magia para quase toda situação', 'Grande conhecimento', 'Identifica objetos mágicos'],
    ['O mais frágil do grupo', 'Precisa do seu grimório', 'Fraco em esforço físico'],
    [['Dardo Arcano', 'Projéteis de luz que não erram.'], ['Escudo Mágico', 'Uma barreira no último segundo.'], ['Ler Magia', 'Entende runas e encantamentos.']],
    [['Grimório', 'Suas anotações, e algumas que não são suas.'], ['Cajado', 'Apoio e foco para feitiços.'], ['Tinta e pena', 'Sempre com você.']]],
]

const par = ([nome, descricao]: [string, string]): Nomeado => ({ nome, descricao })
const porOrdem = (ordem: string) => equilibrar(Object.fromEntries((ordem.split(' ') as Atributo[]).map((a, i) => [a, 6 - i])))

export const CLASSES: Classe[] = LINHAS.map(([id, nome, dado, ordem, pericias, descricao, positivos, negativos, habilidades, itens]) => ({
  id, nome, dado, pericias, descricao, positivos, negativos, atributos: porOrdem(ordem), habilidades: habilidades.map(par), itens: itens.map(par),
}))

const PISTAS: [string, RegExp][] = [
  ['barbaro', /f[uú]ria|raiva|selvagem|machado|brut|tribo/i], ['bardo', /m[uú]sic|cant|dan[cç]|poe|palco|artist/i],
  ['clerigo', /deus|f[eé]\b|sagrad|cura|templo|sacerdo/i], ['druida', /natureza|planta|floresta|animal|terra|raiz/i],
  ['guerreiro', /espada|soldad|guerr|escudo|armadura|lan[cç]a/i], ['monge', /punho|medita|disciplina|artes marciais|corpo/i],
  ['paladino', /juramento|honra|justi[cç]a|luz|her[oó]i/i], ['patrulheiro', /arco|flecha|ca[cç]a|rastr|atira/i],
  ['ladino', /sombra|roub|ladr|furtiv|adaga|assassin|espi[aã]/i], ['feiticeiro', /sangue|fogo|raio|gelo|tempestade|dom\b/i],
  ['bruxo', /pacto|dem[oô]nio|maldi|morte|entidade|sombri/i], ['mago', /magia|livro|estud|runa|feiti|alquim|engenh|m[aá]quina/i],
]

/** Sem IA conectada, mistura as duas classes que mais combinam com a descrição. `volta` muda a combinação a cada nova tentativa. */
export function criarClasseSemIA(pedido: string, volta = 0): Classe {
  const notas = PISTAS.map(([id, re], i) => ({ id, i, nota: (pedido.match(new RegExp(re.source, 'gi')) ?? []).length }))
    .sort((a, b) => b.nota - a.nota || a.i - b.i)
  const base = CLASSES.find((c) => c.id === notas[0].id)!
  const outra = CLASSES.find((c) => c.id === notas[1 + (volta % 11)].id)!
  const soma = Object.fromEntries(ATRIBUTOS.map((a) => [a, base.atributos[a] * 2 + outra.atributos[a]]))
  return {
    id: novoId(),
    nome: `${base.nome} ${['Errante', 'do Limiar', 'das Cinzas', 'do Véu', 'da Aurora', 'Sem Bandeira'][volta % 6]}`,
    descricao: `${base.descricao} Também aprendeu o caminho de ${outra.nome.toLowerCase()}.`,
    dado: Math.min(base.dado, outra.dado) === base.dado ? base.dado : Math.max(8, outra.dado),
    atributos: equilibrar(soma),
    pericias: [...new Set([base.pericias[0], outra.pericias[0], base.pericias[1], outra.pericias[1]])].slice(0, 3),
    positivos: [base.positivos[0], outra.positivos[0], base.positivos[1]],
    negativos: [base.negativos[0], outra.negativos[0], base.negativos[1]],
    habilidades: [base.habilidades[0], outra.habilidades[0], base.habilidades[1]],
    itens: [base.itens[0], outra.itens[0], base.itens[2]],
  }
}
