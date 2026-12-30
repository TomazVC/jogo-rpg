<p align="center"><img src="public/logo.svg" width="96" alt=""></p>
<h1 align="center">Vigésima</h1>
<p align="center">Um RPG de fantasia em forma de conversa. O jogo é o mestre, você é o jogador e o d20 decide.</p>

## Como se joga

1. Crie uma campanha e escolha a aventura.
2. Descreva seu personagem e quem viaja com ele: até 3 companheiros, um animal ou ninguém.
3. Escolha uma das 12 classes ou descreva a sua para o mestre criar.
4. Conte sua motivação e comece.

A cada cena, o jogo oferece 3 decisões com o atributo, o bônus e a chance de sucesso. Você também pode escrever o que quiser. O dado rola, a história anda, e cada capítulo concluído fica guardado para reler.

## O que a IA faz

Com uma conta conectada, a IA narra a aventura inteira, com o texto aparecendo enquanto é escrito, propõe as decisões e julga as ações que você escreve. Na criação, cada campo tem um botão para criar do zero ou melhorar o que você escreveu, com desfazer. Ela também cria classes, aventuras e os retratos do personagem e de quem viaja com ele.

O mestre joga com memória e regras:

- **Diário**: lugar, hora, missões, pistas e pessoas vão em todo pedido. Cada pessoa mantém o jeito de falar e o que pensa de você, e quem morre continua morto.
- **Missões do capítulo**: em um livro importado, o mestre lê o capítulo e escolhe as missões centrais. O capítulo só termina quando elas forem resolvidas, e não por tempo.
- **Busca no idioma do livro**: a ação em português vira termos em inglês quando o livro está em inglês.
- **Resumo contínuo**: o que sai da conversa recente vira resumo, sem se perder.
- **Revisão**: a cena é conferida antes de aparecer. Se um morto fala ou surge um item que você não tem, ela é refeita.
- **Combate**: iniciativa, golpes e vida são calculados pelo jogo. A IA só narra.

O que é feito não se desfaz: não há como voltar uma jogada.

## Durante o jogo

A conversa fica só com a leitura, os rostos de quem fala, as opções e o dado. Toque em **Ficha** para abrir as telas ilustradas: atributos e habilidades, **Mochila**, **Grupo** (companheiros e pessoas conhecidas, com o laço de cada um), **Missões**, **Capítulos** e **Mapa**, que se desenha com os lugares visitados. As cores mudam entre dia e noite. Ao voltar depois de um tempo, o jogo relembra as últimas cenas. Em **Leitura e som** ficam o tamanho da letra, a velocidade do texto, a voz que lê a narração (a do próprio aparelho) e os sons do dado e do ambiente.

## Aventuras

- **O Sino Afundado**: aventura original, com 5 capítulos, incluída no jogo. Funciona até sem IA, com cenas escritas.
- **Criada com IA**: conte uma ideia, ou nenhuma, e a IA escreve 5 capítulos. Você só vê o título e a premissa. Ela acompanha a campanha exportada.
- **A sua**: importe um livro seu em `.md`. O jogo separa os capítulos por títulos como `# Chapter 1: ...` ou `# Capítulo 1: ...`. O arquivo fica no seu navegador, e só os trechos úteis para a cena vão para a IA que você conectou.

Nenhum livro de terceiros faz parte deste repositório. Não envie os seus para cá.

## Onde jogar

| | Como abrir | IA |
|---|---|---|
| **Site** | [vigesima-nu.vercel.app](https://vigesima-nu.vercel.app) | Chave de API do Claude ou da OpenAI |
| **Windows** | [Baixar o instalador](https://github.com/TomazVC/jogo-rpg/releases/latest/download/Vigesima-Windows.exe) | Plano do ChatGPT ou chave de API |
| **Android 8 ou mais novo** | [Baixar o APK](https://github.com/TomazVC/jogo-rpg/releases/latest/download/Vigesima-Android.apk) | Plano do ChatGPT ou chave de API |

No Windows, o aviso de aplicativo desconhecido aparece porque o instalador não tem certificado pago: clique em **Mais informações** e **Executar assim mesmo**. No celular, abra o APK e permita a instalação por essa fonte. Para atualizar, use o botão **Atualizar** que aparece no início ou em **Configurações**. No Windows, o jogo se atualiza e abre de novo sozinho. No Android, o sistema pede para confirmar. As campanhas continuam no lugar. Quem tem a versão 1.2 ou anterior precisa instalar a 1.3 à mão uma vez.

## Conectar a IA

Tudo fica em **Configurações** e é opcional: sem IA, a aventura incluída funciona com cenas escritas.

- **Entrar com o ChatGPT** (aplicativos): usa o limite do seu plano Plus ou Pro, sem chave. Segue o [guia da OpenAI para aplicativos abertos que rodam no aparelho](https://developers.openai.com/siwc/token-sharing-open-source). Em sites hospedados, a OpenAI só libera isso com aprovação prévia, por isso o botão não existe no site.
- **Chave de API** do [Claude](https://platform.claude.com/settings/keys) ou da [OpenAI](https://platform.openai.com/api-keys): cobrada por uso. A Anthropic [não permite](https://code.claude.com/docs/en/legal-and-compliance) usar a assinatura do Claude em outros aplicativos.

A conexão vai direto do seu aparelho para o serviço escolhido, sem servidor no meio. No site, a chave fica no navegador. Nos aplicativos, chave e login ficam cifrados pelo sistema (DPAPI no Windows, Keystore no Android).

Os retratos seguem o guia de arte do jogo, "Painterly Storybook Fantasy", que fica inteiro em `src/ia/retrato.ts` e entra em todo pedido de imagem. Quando a descrição combina com um rosto da coleção, ele aparece sozinho, sem repetir na mesma campanha. Para os outros, use **Criar retrato**:

- Com uma chave da OpenAI (a mesma do mestre ou uma só para imagens, em **Configurações**), o jogo pinta na hora, com a arte do jogo como referência.
- Sem chave, ele copia o pedido pronto e abre o ChatGPT. Traga a imagem de volta colando ou escolhendo o arquivo, e o jogo tira o fundo liso. Nem o plano do ChatGPT nem o Claude geram imagens em outros aplicativos.

## Seus dados

Campanhas, retratos e livros ficam no navegador ou no aplicativo (IndexedDB). Site, computador e celular não se falam: leve uma campanha de um para outro em **Ficha**, **Capítulos**, com enviar ou exportar, e use **Importar** do outro lado. Se ela já existir lá, avança até a jogada mais recente e nunca volta atrás. Os aplicativos gravam sozinhos uma cópia por campanha em `Documentos/Vigesima`, a cada jogada. No Android 8 e 9, ela fica na pasta do próprio jogo. O site não consegue fazer isso, então exporte de vez em quando. Cada jogada é salva na hora, e a campanha continua de onde parou mesmo se o jogo fechar durante uma narração. O arquivo exportado não leva a chave nem o texto dos livros importados.

## Rodar

Precisa do Node 22 ou mais novo.

```bash
npm install
npm run dev
npm test
npm run build

npm run app:windows   # instalador em saida/
npm run app:android   # prepara android/; compile com o Gradle ou o Android Studio
```

## Publicar na Vercel

Importe este repositório em [vercel.com/new](https://vercel.com/new) e clique em Deploy. O `vercel.json` já define a compilação e os cabeçalhos de segurança. Não há variáveis de ambiente.

## Publicar os aplicativos

1. Mude `version` no `package.json` e envie uma etiqueta com o mesmo número, como `v1.2.0`. O GitHub compila, testa e cria uma pré-versão com o instalador e o APK sem assinatura.
2. Assine o APK no seu computador com `scripts/Assinar.java`, a biblioteca [apksig](https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/9.5.3/apksig-9.5.3.jar) e a sua chave. Ela nunca entra no repositório. O celular só aceita atualizações assinadas com a mesma chave.
3. Envie o arquivo como `Vigesima-Android.apk` no ramo `apk-assinado`, criado a partir da etiqueta. O GitHub testa e libera a versão para todos.

## Por dentro

| Pasta | O que tem |
|---|---|
| `src/motor` | Regras, combate, diário, revisão, leitura de livros, salvamento e testes |
| `src/ia` | Conexão com Claude e OpenAI e instruções do mestre |
| `src/dados` | Classes e a aventura original |
| `src/telas`, `src/ui` | Telas, dado 3D e retratos. Os rostos e itens da coleção ficam em `src/ui/elenco.ts` |
| `src/arte` | Ilustrações e ícones |
| `src/app` | Ponte entre o jogo e os aplicativos |
| `electron`, `android` | Aplicativos de Windows e Android |

## Créditos

Código e aventura original sob a [licença MIT](LICENSE).

Este jogo usa termos do System Reference Document 5.2 ("SRD 5.2"), da Wizards of the Coast LLC, disponível em https://www.dndbeyond.com/srd sob a licença [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/legalcode). Projeto de fã, sem vínculo com a Wizards of the Coast. Fontes: Cinzel e Source Sans 3 (SIL OFL).
