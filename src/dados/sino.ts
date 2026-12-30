import type { Atributo, Nomeado } from '../tipos'

/** "O Sino Afundado": aventura original do Vigésima. O guia orienta a IA; as cenas permitem jogar sem IA. */
export interface Escolha { texto: string; atributo: Atributo; pericia: string; cd: number; sucesso: string; falha: string; dano?: number; ganha?: Nomeado; ouro?: number }
export interface Cena { texto: string; escolhas: [Escolha, Escolha, Escolha] }
export interface CapituloSino { titulo: string; guia: string; resumo: string; cenas: Cena[] }

const e = (texto: string, atributo: Atributo, pericia: string, cd: number, sucesso: string, falha: string, extra: Partial<Escolha> = {}): Escolha =>
  ({ texto, atributo, pericia, cd, sucesso, falha, ...extra })

export const PREMISSA = `Porto Cinzal é uma vila de pescadores presa no gelo de um mar do norte. Há onze noites, um sino toca debaixo do mar congelado. Quem o escuta dormindo acorda sem lembrar de alguém que ama, e a pessoa esquecida começa a perder a voz, depois o rosto, até virar um Mudo: uma figura sem feições que vaga pelo gelo apagando lampiões.
A verdade: há duzentos anos, a cidade de Velha Cinzal afundou. Para salvá-la da fome, sua regente, Maravel Coss, fundiu um sino que guardava nomes e o ofereceu ao mar. O sino mantém os afogados "vivos" enquanto receber nomes novos. O faroleiro Osric Venn o acordou de propósito: a filha dele, Lia, se afogou no gelo, e o sino prometeu devolvê-la.
Personagens: Ilda Marrom, acendedora de lampiões, idosa, prática, anota tudo num caderno para não esquecer. Téo, menino de nove anos que a própria mãe já não reconhece. Brasa, dona da estalagem Arpão Torto e mãe de Téo. Osric Venn, faroleiro culto e exausto. Lia, eco gentil da menina afogada. Maravel Coss, a Regente, que acredita estar fazendo o certo.
Tom: frio, melancólico, com calor humano. Perigo real, mas quase todos podem ser convencidos.`

export const CAPITULOS_SINO: CapituloSino[] = [
  {
    titulo: 'A noite sem nomes',
    guia: 'O personagem chega a Porto Cinzal ao anoitecer e se abriga na estalagem Arpão Torto. O sino toca. De manhã, Brasa não reconhece o filho Téo. Ilda Marrom é a única que entende o padrão, graças ao caderno. Um Mudo ronda a vila. O capítulo termina quando o personagem descobre que os lampiões mantêm os Mudos longe e que a origem está na direção do farol.',
    resumo: 'Em Porto Cinzal, um sino sob o gelo rouba lembranças. Brasa esqueceu o filho, Téo. Ilda Marrom mostrou que os esquecidos viram Mudos, que a luz os afasta e que tudo aponta para o velho farol.',
    cenas: [
      {
        texto: 'A neve apaga suas pegadas quase no mesmo instante em que você as deixa. À frente, Porto Cinzal: vinte telhados tortos, um cais e barcos presos num mar que congelou no meio de uma onda.\n\nNa estalagem Arpão Torto, a dona, Brasa, serve caldo a um menino de nove anos e o chama de "meu Téo". Todos falam baixo. Todos olham para a janela.\n\nEntão, debaixo do mar, um sino toca. Uma vez só. As conversas param.',
        escolhas: [
          e('Perguntar a Brasa o que foi aquilo', 'car', 'Persuasão', 11, 'Brasa enxuga as mãos devagar. "Onze noites. Quem dorme durante o toque acorda faltando um pedaço." Ela põe algodão e cera na sua mão. "Não durma sem isto."', 'Brasa quebra um prato e finge que foi o frio. "Foi o gelo rachando." Ninguém no salão acredita, e agora ninguém quer falar com você.', { ganha: { nome: 'Cera para os ouvidos', descricao: 'Abafa o toque do sino.' } }),
          e('Observar quem no salão reage ao som', 'sab', 'Percepção', 12, 'Só uma pessoa não se assustou: uma senhora com cheiro de óleo de lampião, que anota a hora em um caderno gasto. Ela percebe seu olhar e inclina a cabeça.', 'Há medo demais em rostos demais. Quando você termina de olhar, uma cadeira perto da porta está vazia, ainda balançando.'),
          e('Sair e procurar a origem do toque', 'con', 'Sobrevivência', 13, 'O vento corta, mas você aguenta tempo suficiente. O som veio de baixo, na direção de um farol apagado. E no gelo há marcas de pés descalços.', 'O frio vence. Você volta com os dedos roxos e a impressão de que alguém caminhava ao seu lado.', { dano: 2 }),
        ],
      },
      {
        texto: 'A manhã chega sem sol. Você acorda com uma voz de criança no andar de baixo.\n\n"Mãe, para. Não tem graça."\n\nBrasa segura uma vassoura entre ela e Téo. Está educada, e isso é o pior. "Menino, eu já disse que não conheço você. Onde estão seus pais?"\n\nA voz de Téo falha no meio da resposta, como uma vela com pouco ar.',
        escolhas: [
          e('Acalmar Brasa e provar que Téo é filho dela', 'car', 'Persuasão', 13, 'Você aponta a parede: riscos de altura, ano após ano, com a letra dela. Brasa toca o último risco e chora sem saber por quê. "Fique", ela diz ao menino. A voz dele volta um pouco.', 'Cada prova a assusta mais. Ela tranca a cozinha. Téo segura a sua manga, e a mão dele está gelada demais.'),
          e('Examinar o menino', 'sab', 'Medicina', 12, 'Não é doença. Onde havia uma pinta no queixo, a pele está lisa. Ele está sendo apagado, aos poucos, e o calor da lareira parece atrasar isso.', 'Pulso fraco, pele fria. Nada que você conheça. Quando você solta a mão dele, a sua demora a esquentar.', { dano: 1 }),
          e('Procurar um padrão entre os esquecidos', 'int', 'Investigação', 12, 'Quatro casas, quatro esquecidos. Todos moravam onde o lampião da rua apagou primeiro. Alguém já marcou essas portas com giz: um I e um M.', 'As histórias se contradizem. É difícil investigar uma falta de que ninguém lembra. Mas há uma marca de giz em quatro portas.'),
        ],
      },
      {
        texto: 'As marcas levam a Ilda Marrom, a acendedora de lampiões. A casa dela tem luz em cada canto. Ela abre o caderno na sua frente: nomes, datas, portas.\n\n"Eu escrevo todo mundo. Assim, quando eu esquecer, o papel lembra."\n\nO lampião da rua apaga. Depois o seguinte. Uma figura para diante da janela. Onde devia haver um rosto, há só pele lisa.\n\n"Um Mudo", diz Ilda. "Esse era meu vizinho."',
        escolhas: [
          e('Correr e reacender o lampião da rua', 'des', 'Acrobacia', 13, 'Você passa por baixo do braço da criatura e a chama pega de primeira. O Mudo recua com as mãos na frente do nada que é seu rosto. A luz dói nele. Agora você sabe como mantê-los longe.', 'A chama pega na terceira tentativa, depois que dedos gelados fecham no seu ombro. A luz o solta de você, mas o frio fica.', { dano: 3, ganha: { nome: 'Lampião de Ilda', descricao: 'Luz firme que afasta os Mudos.' } }),
          e('Chamar o vizinho pelo nome escrito no caderno', 'car', 'Persuasão', 14, '"Anselmo Pratt", você lê. A figura para. Por um segundo há a sombra de um nariz, de uma boca. Ele aponta para o farol e vai embora chorando sem olhos.', 'Você lê o nome errado. A figura bate no vidro, que trinca, e só a lareira a mantém do lado de fora.', { dano: 2 }),
          e('Barrar a porta com o próprio corpo', 'for', 'Atletismo', 13, 'A porta geme, mas você não. Depois de um minuto comprido, a pressão some e os passos se afastam na direção do farol.', 'A porta cede um palmo, e um braço sem calor entra por ali. Ilda o afasta com o lampião.', { dano: 3 }),
        ],
      },
    ],
  },
  {
    titulo: 'A estrada dos lampiões apagados',
    guia: 'Viagem de Porto Cinzal ao farol pela antiga estrada costeira, com o caderno de Ilda. Perigos: gelo fino, nevasca, Mudos em grupo. Téo segue o personagem escondido. Num abrigo, há cartas de Osric para a filha Lia. O capítulo termina à porta do farol, com a revelação de que Osric acordou o sino.',
    resumo: 'Na travessia até o farol, Téo seguiu escondido. Cartas achadas num abrigo revelaram que o faroleiro Osric Venn acordou o sino para reaver a filha afogada, Lia.',
    cenas: [
      {
        texto: 'Ilda entrega um lampião e o caderno. "Doze postes até o farol. Eu acendia todos. Agora não passo do terceiro."\n\nA estrada acompanha o mar congelado. No sexto poste, o gelo avançou sobre o caminho: cinquenta passos de vidro cinza, com água preta se mexendo embaixo.\n\nAtrás de você, alguém espirra.',
        escolhas: [
          e('Descobrir quem está seguindo você', 'sab', 'Percepção', 11, 'Um monte de neve com botas grandes demais: Téo. "Se eu ficar lá, eu sumo", ele diz. É verdade, e vocês dois sabem. Ele conhece um caminho pelas pedras.', 'Você se vira rápido demais e escorrega. Téo sai de trás de um poste e ajuda você a levantar, sério como um adulto.', { dano: 1 }),
          e('Atravessar o gelo lendo as rachaduras', 'int', 'Natureza', 13, 'Branco aguenta, cinza avisa, preto mata. Você traça uma linha torta e segura. Pequenos passos repetem os seus: Téo veio atrás.', 'O gelo canta e abre. Você sai da água por pouco, puxando o ar aos pedaços. Quem estende a mão é Téo, que o seguia.', { dano: 4 }),
          e('Escalar o barranco e contornar', 'for', 'Atletismo', 12, 'Pedra congelada, dedos firmes. Lá de cima você vê a estrada inteira, o farol e um menino de botas enormes tentando segui-lo. Você joga a corda.', 'Metade do barranco desce com você. Téo, que vinha escondido, aponta uma trilha mais fácil. Agora.', { dano: 3 }),
        ],
      },
      {
        texto: 'A nevasca chega de lado. Há um abrigo de pescadores no nono poste: quatro paredes, um fogão e dezenas de cartas presas na madeira com anzóis.\n\nTodas começam igual: "Minha Lia".\n\nLá fora, vultos param em volta do abrigo. Cinco. Oito. Esperando a sua luz acabar.',
        escolhas: [
          e('Ler as cartas em busca de respostas', 'int', 'Investigação', 12, 'A letra é de Osric Venn, o faroleiro. A filha dele caiu no gelo há um ano. A última carta diz: "O sino me respondeu. Ele devolve um, se eu der muitos." Você guarda a carta.', 'O vento arranca metade das folhas. Sobra uma frase: "que me perdoem os que eu não conheço". A assinatura é de Osric, o faroleiro.', { ganha: { nome: 'Carta de Osric', descricao: 'A confissão de um pai desesperado.' } }),
          e('Manter o fogo vivo até o vento passar', 'con', 'Sobrevivência', 13, 'Você queima a mesa, o banco e a porta do armário, nessa ordem. Ao amanhecer, os vultos se foram. Atrás do armário havia uma carta: Osric, o faroleiro, acordou o sino pela filha.', 'O fogo dura menos que a noite. Você passa as últimas horas de pé, girando a brasa no ar. Numa carta chamuscada, um nome: Osric, o faroleiro.', { dano: 3 }),
          e('Contar uma história para Téo não ter medo', 'car', 'Atuação', 11, 'Você inventa um herói que tem o nome dele. Téo repete o próprio nome cada vez mais alto, e lá fora os vultos se afastam, como se doesse ouvir. Nomes têm força aqui.', 'Você esquece o final. Téo inventa um pior e dorme mesmo assim, segurando uma carta assinada por Osric, o faroleiro.'),
        ],
      },
      {
        texto: 'Décimo segundo poste. O farol está à frente, mas algo está errado: a torre que sobe tem só três metros. O resto continua para baixo, dentro do gelo, com janelas acesas até onde a vista alcança.\n\nTrês Mudos guardam a porta. Um deles veste um casaco de criança.',
        escolhas: [
          e('Distrair os três e abrir caminho', 'des', 'Furtividade', 13, 'Você rola o lampião pela encosta. Eles seguem a luz com uma mistura de medo e saudade. A porta está destrancada. Por dentro, alguém escreveu: "Entre, Lia".', 'O gelo estala sob a sua bota. Você corre, eles também. A porta fecha com um pedaço da sua capa do lado de fora e um arranhão frio nas costas.', { dano: 4 }),
          e('Ler em voz alta todos os nomes do caderno', 'car', 'Persuasão', 14, 'Nome após nome, até que os três baixam a cabeça. O menor levanta a mão e abre a porta para você. No caderno, uma linha brilha de leve: ainda dá tempo.', 'Você acerta dois. O terceiro avança. Téo grita um nome que ninguém escreveu, e a figura para, tremendo, tempo bastante para vocês passarem.', { dano: 3 }),
          e('Avançar com a luz erguida', 'for', 'Intimidação', 13, 'Você não corre. Cada passo empurra a escuridão para trás, e os três com ela. A porta se abre com um chute.', 'O vento apaga a chama a dois passos da porta. Os últimos dois você vence no ombro e no grito.', { dano: 4 }),
        ],
      },
    ],
  },
  {
    titulo: 'O farol de cabeça para baixo',
    guia: 'O farol desce em vez de subir. Cada andar guarda lembranças roubadas em frascos de vidro. Osric Venn está no fundo, cuidando do eco de Lia. Ele não é mau: está exausto e envergonhado. Pode ser convencido, vencido ou enganado. Termina quando o caminho para Velha Cinzal se abre, com ou sem a ajuda dele.',
    resumo: 'O farol invertido guardava lembranças roubadas em vidro. No fundo, Osric cuidava do eco da filha. Lia contou que quem toca o sino é Maravel Coss, a Regente, e o caminho para a cidade afundada se abriu.',
    cenas: [
      {
        texto: 'A escada desce em espiral. Nas paredes há prateleiras, e nelas, centenas de frascos com uma luz morna dentro. Você chega perto de um e ouve a risada de alguém que nunca conheceu.\n\nTéo para diante de um frasco com cheiro de caldo quente. "Essa é a minha mãe."\n\nUm fio quase invisível liga os frascos entre si.',
        escolhas: [
          e('Desarmar o fio e pegar o frasco', 'des', 'Prestidigitação', 13, 'Você prende o fio com um grampo e respira. Téo abraça o frasco. A pinta volta ao queixo dele.', 'O fio canta. Os frascos vizinhos estouram, e por um instante você sente a tristeza de vinte pessoas de uma vez. Mas o de Téo está inteiro.', { dano: 3, ganha: { nome: 'Lembrança de Brasa', descricao: 'Um frasco morno. Cheira a caldo e a casa.' } }),
          e('Estudar a magia que prende as lembranças', 'int', 'Arcanismo', 13, 'Não é prisão, é empréstimo. As lembranças querem voltar, e é o sino que as segura. Se ele parar, tudo volta. Você solta o frasco de Téo com uma palavra.', 'Você segue o desenho das runas até ele começar a seguir você. Quando desvia os olhos, falta uma manhã inteira da sua infância.', { dano: 2, ganha: { nome: 'Lembrança de Brasa', descricao: 'Um frasco morno. Cheira a caldo e a casa.' } }),
          e('Sentir se há perigo em tocar nos frascos', 'sab', 'Intuição', 12, 'Os frascos não oferecem perigo. O que há de errado é o silêncio: alguém lá embaixo prendeu a respiração para ouvir vocês. Você corta o fio e pega o frasco.', 'Você decide que é seguro meio segundo antes de não ser. O choque joga você três degraus abaixo, com o frasco nos braços.', { dano: 3, ganha: { nome: 'Lembrança de Brasa', descricao: 'Um frasco morno. Cheira a caldo e a casa.' } }),
        ],
      },
      {
        texto: 'No último andar, a lâmpada do farol gira ao contrário e joga sombra em vez de luz. Um homem magro está sentado ao lado de uma cama vazia, contando uma história.\n\nSó que a cama não está totalmente vazia. Quando a sombra passa, há uma menina ali.\n\n"Fale baixo", diz Osric Venn. "Ela acabou de lembrar da cor do mar."',
        escolhas: [
          e('Falar com ele como quem também já perdeu alguém', 'car', 'Persuasão', 14, 'Osric ouve. Olha para Téo, para o queixo de Téo, e entende o preço com um rosto na frente. "Eu nunca pus nomes neles", ele sussurra. "Era mais fácil."', '"Você não sabe nada sobre isso." Ele puxa a alavanca, e a sombra passa por você como água de inverno.', { dano: 3 }),
          e('Alcançar a alavanca da lâmpada antes dele', 'des', 'Acrobacia', 14, 'Você chega primeiro. A lâmpada para, e pela primeira vez em um ano há silêncio. Osric desaba na cadeira, quase aliviado.', 'Ele é mais rápido do que parece. A alavanca acerta suas costelas, e os dois param, chocados com o que ele fez.', { dano: 4 }),
          e('Perguntar à menina o que ela quer', 'sab', 'Intuição', 13, 'Ninguém tinha perguntado. "Eu quero que o papai durma", diz Lia. Osric cobre o rosto com as mãos.', 'Ela abre a boca, e sai o som do sino. Os frascos tremem até o alto da torre. Demora para seu ouvido parar de sangrar.', { dano: 3 }),
        ],
      },
      {
        texto: 'Lia aponta para o chão. Debaixo do vidro grosso há ruas, telhados e uma praça. Uma cidade inteira sob o gelo, com luz nas janelas.\n\n"É a moça da coroa que toca", ela diz. "Maravel. Ela acha que está cuidando de todo mundo."\n\nO sino começa a balançar lá embaixo. O próximo toque vem aí, e a escotilha está presa pelo gelo.',
        escolhas: [
          e('Quebrar o gelo da escotilha', 'for', 'Atletismo', 13, 'Três golpes. No quarto, o gelo se abre em estrela e um ar morno, impossível, sobe da cidade.', 'O gelo cede de uma vez, com você em cima. A queda é longa o bastante para pensar nela.', { dano: 4 }),
          e('Convencer Osric a usar a chave do farol', 'car', 'Persuasão', 13, 'Osric tira a chave do pescoço. "Eu desceria com você, mas alguém precisa ficar com ela até o fim." Ele aperta sua mão. A escotilha se abre sem ruído.', 'Ele hesita demais. O sino toca, e o mundo fica branco por um momento. Quando volta, a chave está na sua mão e Osric olha para você sem saber quem é.', { dano: 2, ganha: { nome: 'Chave do farol', descricao: 'Ferro antigo, com o cabo em forma de sino.' } }),
          e('Encontrar o mecanismo escondido', 'int', 'Investigação', 13, 'Um dos frascos é falso. Atrás dele há uma roda de bronze, e a escotilha gira como se tivesse sido engraxada ontem.', 'Você encontra o mecanismo com o pé. A escotilha abre embaixo de você, sem perguntar se estava pronto.', { dano: 3 }),
        ],
      },
    ],
  },
  {
    titulo: 'A cidade sob o gelo',
    guia: 'Velha Cinzal repete sempre a mesma noite de festa. Os afogados são gentis e não sabem que morreram. Quem come ou aceita um nome ali começa a ficar. É preciso atravessar a festa, descobrir a origem do sino e chegar à torre. Aliado possível: Bento, o sineiro, que desconfia da verdade.',
    resumo: 'Velha Cinzal vive presa na mesma noite de festa, com moradores que não sabem que se afogaram. Bento, o sineiro, revelou que o sino se cala se ouvir o nome de quem o fundiu. Maravel aguarda na torre.',
    cenas: [
      {
        texto: 'Música. Bandeirinhas. Uma praça cheia de gente bem vestida, com os cabelos flutuando devagar, como se ainda houvesse água.\n\n"Chegou visita!", alguém grita, com alegria de verdade. Uma moça lhe estende um prato fumegante. "Coma. Qual é o seu nome? Vamos colocar no livro da festa."\n\nTéo puxa sua manga. Ninguém ali projeta sombra.',
        escolhas: [
          e('Inventar um nome e entrar na festa', 'car', 'Enganação', 13, 'Você dá o nome de um cavalo que já teve. Ela anota com capricho. Pelo resto da noite todos o cumprimentam assim, e nenhuma lembrança sua some.', 'Você gagueja a primeira sílaba do nome verdadeiro. Basta. Algo pequeno se solta de você e vai parar na página.', { dano: 3 }),
          e('Recusar com educação e atravessar dançando', 'des', 'Acrobacia', 12, 'Um giro, uma mesura, um passo para o lado. Quando a música termina, você está do outro lado da praça e ainda foi aplaudido.', 'Você pisa em um pé que não está ali. O frio sobe pela perna, e os sorrisos em volta duram um segundo a mais que o normal.', { dano: 3 }),
          e('Procurar alguém que não esteja sorrindo', 'sab', 'Percepção', 12, 'Um velho com mãos de corda, encostado no poço, olha as próprias mãos sem sombra. Ele vê que você viu. "Até que enfim", diz.', 'Todos sorriem. Todos. Quando você percebe que também está sorrindo, precisa morder a língua para parar.', { dano: 2 }),
        ],
      },
      {
        texto: 'O velho se chama Bento, o sineiro. "Toco esse sino toda noite. Sempre é a mesma noite. Eu conto os degraus para não ficar louco."\n\nEle mostra o livro da festa. As primeiras páginas têm duzentos anos. Na primeira linha, alguém riscou um nome com tanta força que rasgou o papel.\n\n"O sino guarda todos os nomes, menos um. Acho que ele tem medo desse."',
        escolhas: [
          e('Decifrar o nome riscado', 'int', 'História', 14, 'Contra a luz do lampião, o sulco da pena ainda fala: Maravel Coss. A Regente fundiu o sino e tirou o próprio nome dele. Quem não está no sino não pode ser esquecida, nem descansar.', 'O papel se desfaz nos seus dedos. Sobra um "Mar" e um "ss". Bento completa, assustado: "Maravel Coss. A Regente. Como eu sabia disso?"'),
          e('Contar a Bento a verdade sobre a cidade', 'car', 'Persuasão', 13, 'Ele fica quieto por um bom tempo. "Eu lembro da água", diz por fim. E entrega o badalo de reserva. "O sino se cala se ouvir o nome de quem o fez: Maravel Coss."', 'Bento tampa os ouvidos, e as luzes da rua piscam. A cidade não gosta da palavra "afogados". Um lampião cai em você, e só então ele murmura: "Maravel Coss. Procure por ela."', { dano: 3, ganha: { nome: 'Badalo de bronze', descricao: 'Peça do sino. Pesa mais do que deveria.' } }),
          e('Buscar na capela os registros da fundição', 'sab', 'Religião', 13, 'Atrás do altar há um molde de sino e uma prece: "Que eu carregue todos, e ninguém me carregue. Maravel Coss." É quase bonito.', 'A capela se enche de água por três segundos, como há duzentos anos. Você sai tossindo, com uma placa na mão: "Maravel Coss, regente".', { dano: 4 }),
        ],
      },
      {
        texto: 'A torre do sino é o único lugar sem música. A escada tem duzentos degraus, um para cada ano, e em cada um há alguém sentado, muito calmo, estendendo a mão.\n\n"Descanse um pouco", dizem. "Já fez bastante."\n\nVocê está, de fato, muito cansado.',
        escolhas: [
          e('Subir sem parar, um degrau de cada vez', 'con', 'Atletismo', 13, 'Você conta em voz alta, como Bento. No duzentos, suas pernas tremem, mas são suas.', 'No cento e quarenta, você se senta. Só um instante. Téo dá um tapa na sua cara e pede desculpas chorando. Vocês sobem o resto juntos.', { dano: 4 }),
          e('Lembrar por que você começou esta jornada', 'sab', 'Intuição', 13, 'Você repete para si o motivo que o trouxe até aqui. As mãos recuam, uma a uma, com respeito.', 'O motivo vem pela metade, e a metade que falta dói. Você sobe assim mesmo, de raiva.', { dano: 3 }),
          e('Dizer o nome de cada um ao passar', 'int', 'História', 14, 'Você leu o livro da festa, e a memória ajuda. A cada nome, alguém se levanta e abre espaço. Quando chega ao topo, há uma fila inteira atrás de você.', 'Você erra o quinto nome, e a mão dele fecha no seu tornozelo. Leva um tempo para se soltar.', { dano: 4 }),
        ],
      },
    ],
  },
  {
    titulo: 'O último toque',
    guia: 'Confronto com Maravel Coss no alto da torre. Ela não quer o mal de ninguém: quer que ninguém morra. Desfechos possíveis: convencê-la a gravar o próprio nome e encerrar tudo; destruir o sino; o personagem oferecer o próprio nome. Todos os desfechos têm custo. Feche com o retorno a Porto Cinzal, o reencontro de Brasa e Téo e um epílogo sobre a motivação do personagem.',
    resumo: 'No alto da torre, Maravel Coss ouviu o próprio nome e o sino se calou. As lembranças voltaram a Porto Cinzal, Brasa reconheceu Téo e a cidade afundada enfim descansou.',
    cenas: [
      {
        texto: 'O sino é maior que uma casa, coberto de nomes do topo à borda. Diante dele, uma mulher de coroa simples lustra o bronze com a própria manga.\n\n"Você é a primeira visita que chega aqui em cima", diz Maravel Coss. "Todos lá embaixo estão felizes. Ninguém tem fome. Ninguém enterra um filho. Diga-me, com sinceridade: o que eu fiz de errado?"',
        escolhas: [
          e('Trazer Téo para a frente e contar o que ele perdeu', 'car', 'Persuasão', 14, 'Maravel se abaixa até a altura do menino. "Quem esqueceu você?" "Minha mãe." O pano cai da mão dela.', '"Uma mãe, contra uma cidade inteira", ela diz, triste. O bronze vibra e joga você contra a parede.', { dano: 4 }),
          e('Argumentar que uma noite repetida não é vida', 'int', 'História', 14, '"Diga uma coisa nova que aconteceu aqui em duzentos anos", você pede. Ela abre a boca. Não encontra nada.', '"Vocês, os vivos, dão valor demais ao amanhã." Ela toca o sino com um dedo, e seus joelhos dobram.', { dano: 4 }),
          e('Chegar perto do sino enquanto ela fala', 'des', 'Furtividade', 14, 'Você encosta a mão no bronze. Entre milhares de nomes há um espaço liso, do tamanho exato de mais um.', 'Ela não se vira. "Não toque." O frio do bronze sobe pelo seu braço até o ombro.', { dano: 4 }),
        ],
      },
      {
        texto: 'O sino começa a se mover sozinho. Lá em cima, na vila, é noite, e todos dormem.\n\n"Se ele não tocar, eles se vão", diz Maravel. "Todos eles. Você vai carregar isso?"\n\nPela escada sobe a gente da festa, em silêncio. Bento está à frente. Ele segura o badalo do sino com as duas mãos, e o sino o arrasta.',
        escolhas: [
          e('Segurar o badalo ao lado de Bento', 'for', 'Atletismo', 15, 'Você, Bento e depois mais dez, vinte mãos sem sombra. O sino range e para no ar. É a própria cidade que o segura.', 'Ele arrasta vocês dois pelo piso e bate de leve. Só de leve. Você sente alguma coisa rasgar no ombro, mas não solta.', { dano: 5 }),
          e('Pedir aos moradores que digam o que querem', 'car', 'Persuasão', 14, '"Estou cansada, senhora", diz a moça do prato. "Eu também", diz outro. É um murmúrio, depois um coro. Maravel leva a mão ao peito.', 'Ninguém responde. Eles olham para ela, como sempre fizeram. O sino ganha impulso, e o ar bate em você como uma porta.', { dano: 4 }),
          e('Travar o mecanismo do sino', 'des', 'Prestidigitação', 14, 'Uma cunha, uma corda, um nó que você aprendeu há muito tempo. O eixo trava com um estalo que faz a torre inteira suspirar.', 'O nó aguenta, a corda não. A ponta solta chicoteia seu rosto, mas o sino perdeu metade da força.', { dano: 4 }),
        ],
      },
      {
        texto: 'Só resta um momento. O sino pende, imóvel, com aquele espaço vazio entre os nomes.\n\nMaravel olha para o espaço também. "Eu o deixei em branco", diz baixo. "Alguém precisava ficar acordada."\n\nEla parece muito jovem, de repente. E muito cansada.',
        escolhas: [
          e('Dizer o nome dela e oferecer descanso', 'car', 'Persuasão', 13, '"Maravel Coss", você diz. "Você já cuidou de todos. Agora pode dormir." Ela mesma grava as letras. O sino toca uma última vez, e o som é suave como neve caindo.', 'Sua voz falha, mas Bento diz o nome por você, e depois a cidade inteira: Maravel Coss. Ela fecha os olhos. O bronze racha de cima a baixo, e o estilhaço que o acerta é quase uma carícia.', { dano: 3 }),
          e('Gravar o nome no bronze com as próprias mãos', 'for', 'Atletismo', 14, 'Letra por letra. No último "s", o sino suspira e se abre como uma flor. Maravel sorri para você antes de sumir.', 'O bronze queima de tão frio. Você termina o nome com os dedos dormentes, e o sino se parte com um gemido.', { dano: 4 }),
          e('Quebrar o sino de uma vez', 'for', 'Atletismo', 15, 'Um golpe no espaço vazio, o único ponto fraco. A rachadura corre por todos os nomes e os liberta, um por um, como pássaros.', 'São precisos quatro golpes, e cada um volta pelos seus braços. No último, o sino cai, e a torre treme com ele.', { dano: 5 }),
        ],
      },
    ],
  },
]

export const EPILOGO = 'Você acorda sobre o gelo, com o céu clareando. Rachaduras correm pelo mar, e desta vez é só a primavera.\n\nEm Porto Cinzal, uma porta se abre com força. Brasa corre pela neve de avental e meias, gritando um nome. Téo solta a sua mão e corre também.\n\nIlda acende o último lampião, embora já seja dia, e escreve uma linha nova no caderno. É o seu nome. "Para ninguém esquecer", ela diz.'

const GENERICO: Record<Atributo, [string, string]> = {
  for: ['Seu corpo responde na hora certa. O obstáculo cede antes de você.', 'Você põe toda a força nisso, e a força volta contra você.'],
  des: ['Um movimento limpo, sem desperdício. Quando notam, já aconteceu.', 'Por um palmo. Seu pé escorrega e o momento passa.'],
  con: ['Dói, mas você já aguentou pior. Você continua de pé.', 'O frio entra fundo, e você perde um tempo precioso se recompondo.'],
  int: ['As peças se encaixam. Você entende o que está vendo e usa isso.', 'A lógica parecia boa. O lugar não segue a sua lógica.'],
  sab: ['Seu instinto acerta. Você nota o detalhe que muda tudo.', 'Os sinais estavam ali. Você os leu ao contrário.'],
  car: ['Suas palavras encontram o lugar certo. Alguém baixa a guarda.', 'O silêncio depois da sua frase diz tudo.'],
}
export const generico = (a: Atributo, sucesso: boolean) => GENERICO[a][sucesso ? 0 : 1]
