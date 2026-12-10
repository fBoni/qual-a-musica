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
    youtubeId: "fJ9rUzIMcZQ",
    startSeconds: 49,
    title: "Bohemian Rhapsody",
    artist: "Queen",
    imageUrl: "https://img.youtube.com/vi/fJ9rUzIMcZQ/hqdefault.jpg",
    answer: "Bohemian Rhapsody - Queen"
  },
  {
    id: 2,
    youtubeId: "Zi_XLOBDo_Y",
    startSeconds: 60,
    title: "Billie Jean",
    artist: "Michael Jackson",
    imageUrl: "https://img.youtube.com/vi/Zi_XLOBDo_Y/hqdefault.jpg",
    answer: "Billie Jean - Michael Jackson"
  },
  {
    id: 3,
    youtubeId: "kJQP7kiw5Fk",
    startSeconds: 50,
    title: "Despacito",
    artist: "Luis Fonsi ft. Daddy Yankee",
    imageUrl: "https://img.youtube.com/vi/kJQP7kiw5Fk/hqdefault.jpg",
    answer: "Despacito - Luis Fonsi ft. Daddy Yankee"
  },
  {
    id: 4,
    youtubeId: "djV11Xbc914",
    startSeconds: 20,
    title: "Take On Me",
    artist: "a-ha",
    imageUrl: "https://img.youtube.com/vi/djV11Xbc914/hqdefault.jpg",
    answer: "Take On Me - a-ha"
  },
  {
    id: 5,
    youtubeId: "hTWKbfoikeg",
    startSeconds: 15,
    title: "Smells Like Teen Spirit",
    artist: "Nirvana",
    imageUrl: "https://img.youtube.com/vi/hTWKbfoikeg/hqdefault.jpg",
    answer: "Smells Like Teen Spirit - Nirvana"
  }
];
