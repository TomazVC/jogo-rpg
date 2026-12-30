<p align="center"><img src="public/logo.svg" width="96" alt=""></p>
<h1 align="center">Vigésima</h1>
<p align="center">Um RPG de fantasia em forma de conversa. O jogo é o mestre, você é o jogador e o d20 decide.</p>

## Como se joga

1. Crie uma campanha e escolha a aventura.
2. Descreva seu personagem e quem viaja com ele: até 3 companheiros, um animal ou ninguém.
3. Escolha uma das 12 classes ou descreva a sua para o mestre criar.
4. Conte sua motivação e comece.

A cada cena, o jogo oferece 3 decisões com o atributo, o bônus e a chance de sucesso. Você também pode escrever o que quiser. O dado rola, a história anda, e cada capítulo concluído fica guardado para reler.

## Aventuras

- **O Sino Afundado**: aventura original, com 5 capítulos, incluída no jogo. Funciona até sem IA, com cenas escritas.
- **A sua**: importe um livro seu em `.md`. O jogo separa os capítulos por títulos como `# Chapter 1: ...` ou `# Capítulo 1: ...`. O arquivo fica no seu navegador, e só os trechos úteis para a cena vão para a IA que você conectou.

Nenhum livro de terceiros faz parte deste repositório. Não envie os seus para cá.

## Conectar a IA

Em **Configurações**, cole uma chave de API do [Claude](https://platform.claude.com/settings/keys) ou da [OpenAI](https://platform.openai.com/api-keys). O uso é cobrado na sua conta. A chave fica no seu navegador e vai direto para o serviço escolhido, sem servidor no meio. Assinaturas do Claude e do ChatGPT não funcionam aqui. A pintura de retratos por IA precisa da OpenAI; sem ela, o jogo desenha o retrato a partir da descrição, ou você envia uma imagem.

## Seus dados

Campanhas, retratos e livros ficam no navegador (IndexedDB). Limpar os dados do site apaga tudo, então exporte em JSON o que quiser guardar. O arquivo exportado não leva a chave nem o texto dos livros.

## Rodar

Precisa do Node 22 ou mais novo.

```bash
npm install
npm run dev
npm test
npm run build
```

## Publicar na Vercel

Importe este repositório em [vercel.com/new](https://vercel.com/new) e clique em Deploy. O `vercel.json` já define a compilação e os cabeçalhos de segurança. Não há variáveis de ambiente.

## Por dentro

| Pasta | O que tem |
|---|---|
| `src/motor` | Regras, dado, leitura de livros, salvamento e testes |
| `src/ia` | Conexão com Claude e OpenAI e instruções do mestre |
| `src/dados` | Classes e a aventura original |
| `src/telas`, `src/ui` | Telas, dado 3D e retratos |

## Créditos

Este jogo usa termos do System Reference Document 5.2 ("SRD 5.2"), da Wizards of the Coast LLC, disponível em https://www.dndbeyond.com/srd sob a licença [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/legalcode). Projeto de fã, sem vínculo com a Wizards of the Coast. Fontes: Grenze Gotisch, Alegreya e Alegreya Sans (SIL OFL).
