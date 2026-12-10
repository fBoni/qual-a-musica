/* ==========================================================
   songs.js — Lista de músicas do jogo "Qual é a Música?"

   Observação: em vez de "export", usamos uma variável global
   (const SONGS). Assim o jogo também funciona ao abrir o
   index.html direto do computador (módulos ES não funcionam
   com file:// por causa do CORS).

   Campos de cada música:
   - id            : número único (1, 2, 3...)
   - youtubeId     : o código do vídeo no YouTube
                     (youtube.com/watch?v=ESTE_CODIGO)
   - startSeconds  : segundo do vídeo onde o trecho começa
   - title         : nome da música (aparece só na resposta)
   - artist        : artista ou banda (aparece só na resposta)
   - imageUrl      : imagem exibida na resposta (capa do álbum etc.)
   - answer        : texto completo da resposta (usado como
                     descrição da imagem para leitores de tela)

   DICA: o apresentador pode ajustar o ponto de início durante
   o jogo; startSeconds é só o valor inicial sugerido.
   ========================================================== */

const SONGS = [
  {
    id: 1,
    youtubeId: "daZmXrgEIOU",
    startSeconds: 5,
    title: "Sandy & Junior",
    artist: "Imortal",
    imageUrl: "https://img.youtube.com/vi/daZmXrgEIOU/hqdefault.jpg",
    answer: "Imortal - Sandy & Junior"
  },
  {
    id: 2,
    youtubeId: "fT2JO_uIEcg",
    startSeconds: 60,
    title: "Eva",
    artist: "Rádio Taxi",
    imageUrl: "https://img.youtube.com/vi/fT2JO_uIEcg/hqdefault.jpg",
    answer: "Eva - Rádio Taxi"
  },
  {
    id: 3,
    youtubeId: "b_2Wzu0q7f4",
    startSeconds: 50,
    title: "O Astronauta de Mármore",
    artist: "Nenhum de Nós",
    imageUrl: "https://img.youtube.com/vi/b_2Wzu0q7f4/hqdefault.jpg",
    answer: "O Astronauta de Mármore - Nenhum de Nós"
  },
  {
    id: 4,
    youtubeId: "BkWJik6QjeQ",
    startSeconds: 20,
    title: "Vamos para Baleia",
    artist: "Nissim Ourfali",
    imageUrl: "https://img.youtube.com/vi/BkWJik6QjeQ/hqdefault.jpg",
    answer: "Take On Me - a-ha"
  },
  {
    id: 5,
    youtubeId: "sb-2_VSsefQ",
    startSeconds: 15,
    title: "Festa no Apê",
    artist: "Latino",
    imageUrl: "https://img.youtube.com/vi/sb-2_VSsefQ/hqdefault.jpg",
    answer: "Festa no Apê - Latino"
  }
];
