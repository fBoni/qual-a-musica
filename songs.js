/* ==========================================================
   songs.js — TUDO o que muda de um jogo para outro fica aqui.

   Este arquivo tem 3 partes:
     1) JOGO          → regras, pergunta bônus e desafio final
     2) SONGS         → as músicas do jogo (tocam NA ORDEM da lista)
     3) MUSICAS_TESTE → músicas do botão "Testar o som"

   Observação: usamos variáveis globais (const) em vez de "export"
   para o jogo também funcionar ao abrir o index.html direto do
   computador.
   ========================================================== */


/* ==========================================================
   1) JOGO — textos e pontuação das telas extras
   ========================================================== */
const JOGO = {

  /* Só uma anotação sua para lembrar a temática (não aparece no jogo). */
  tema: "Versões brasileiras de músicas estrangeiras",

  /* PLACAR (marcado pelo apresentador durante o jogo)
     - pontosMusica       : quem acertou o nome da música
     - pontosArtista      : pontos EXTRAS por acertar também o artista
     - mostrarDuranteJogo : true  = botão "Placar" visível durante o jogo
                            false = ranking só aparece na tela final (suspense)
     Os pontos da pergunta bônus e do desafio final vêm de
     bonus.pontos e desafio.pontosPorAcerto, logo abaixo. */
  placar: {
    pontosMusica: 1,
    pontosArtista: 1,
    mostrarDuranteJogo: true
  },

  /* TELA DE REGRAS
     Cada texto vira uma regra numerada.
     Deixe a lista vazia ([]) para pular a tela de regras. */
  regras: [
    "Serão tocados 30 segundos de cada música.",
    "Quem souber o nome da música ganha 1 ponto.",
    "Quem acertar também o nome do artista ganha 1 ponto extra.",
    "Prestem bastante atenção nas músicas: no final haverá uma pergunta extra e um desafio final."
  ],

  /* PERGUNTA BÔNUS (aparece depois da última música)
     - rotulo   : título pequeno no canto da tela
     - pergunta : o que aparece na tela da pergunta
     - resposta : o que aparece quando o apresentador clica em "Revelar resposta"
     - pontos   : pontos de quem acertar
     Troque tudo por "null" (bonus: null) para não ter pergunta bônus. */
  bonus: {
    rotulo: "Pergunta bônus",
    pergunta: "O que todas as músicas tocadas têm em comum?",
    resposta: "São todas versões brasileiras de músicas estrangeiras.",
    pontos: 10
  },

  /* DESAFIO FINAL (aparece depois da pergunta bônus)
     - rotulo                   : título pequeno no canto da tela
     - pergunta                 : o que aparece na tela do desafio
     - pontosPorAcerto          : pontos para cada acerto
     - mostrarMusicasNaPergunta : true  = lista as músicas tocadas na tela da pergunta
                                  false = mostra só a pergunta
     A REVELAÇÃO do desafio lista, para cada música, o campo "original"
     (título e artista) que está em SONGS, logo abaixo.
     Use "desafio: null" para não ter desafio final. */
  desafio: {
    rotulo: "Desafio final",
    pergunta: "Quem são os artistas das versões originais de cada música?",
    pontosPorAcerto: 5,
    mostrarMusicasNaPergunta: true
  }
};


/* ==========================================================
   2) SONGS — as músicas do jogo (tocam na ordem da lista)

   Campos de cada música:
   - id        : número único (1, 2, 3...)
   - title     : nome da música (também usado na busca no iTunes)
   - artist    : artista ou banda (também usado na busca)
   - answer    : texto completo da resposta (descrição da imagem
                 para leitores de tela)
   - original  : (para o desafio final) { title, artist } da música
                 original. Se faltar, a música não entra no desafio.
   - imageUrl  : (opcional) imagem da resposta. Vazio ("") = usa a
                 capa do álbum do iTunes.
   - itunesId  : (opcional) número da faixa no iTunes. Use se a busca
                 automática pegar a versão errada (está no link da
                 Apple Music, depois de "?i=").
   - previewUrl: (opcional) endereço direto de um arquivo de áudio.
                 Se preenchido, ignora a busca no iTunes.
   ========================================================== */
const SONGS = [
  {
    id: 1,
    title: "Imortal",
    artist: "Sandy & Junior",
    answer: "Imortal - Sandy & Junior",
    original: { title: "Immortality", artist: "Céline Dion e Bee Gees" },
    imageUrl: ""
  },
  {
    id: 2,
    title: "Eva",
    artist: "Rádio Táxi",
    answer: "Eva - Rádio Táxi",
    original: { title: "Eva", artist: "Umberto Tozzi" },
    imageUrl: ""
  },
  {
    id: 3,
    title: "Astronauta de Mármore",
    artist: "Nenhum de Nós",
    answer: "Astronauta de Mármore - Nenhum de Nós",
    original: { title: "Starman", artist: "David Bowie" },
    imageUrl: ""
  },
  {
    id: 4,
    title: "Pare o Casamento",
    artist: "Wanderléa",
    answer: "Pare o Casamento - Wanderléa",
    original: { title: "Stop the Wedding", artist: "Etta James" },
    imageUrl: ""
  },
  {
    id: 5,
    title: "De Música Ligeira",
    artist: "Os Paralamas do Sucesso",
    answer: "De Música Ligeira - Os Paralamas do Sucesso",
    original: { title: "De Música Ligera", artist: "Soda Stereo" },
    imageUrl: ""
  }
];


/* ==========================================================
   3) MUSICAS_TESTE — usadas só no botão "Testar o som"

   O jogo sorteia uma delas. Músicas que estejam em SONGS (ou que
   sejam o "original" de alguma música de SONGS) são ignoradas
   automaticamente, para não dar spoiler.
   Só precisam de title e artist.
   ========================================================== */
const MUSICAS_TESTE = [
  { title: "Happy", artist: "Pharrell Williams" },
  { title: "Uptown Funk", artist: "Mark Ronson" },
  { title: "Shape of You", artist: "Ed Sheeran" },
  { title: "Blinding Lights", artist: "The Weeknd" },
  { title: "Dance Monkey", artist: "Tones and I" },
  { title: "Waka Waka (This Time for Africa)", artist: "Shakira" }
];
