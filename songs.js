/* ==========================================================
   songs.js — Lista de músicas do jogo "Qual é a Música?"

   As músicas tocam NA ORDEM em que aparecem neste arquivo.

   O áudio vem das prévias oficiais de 30 segundos do iTunes
   (Apple). O jogo encontra a prévia sozinho usando o título
   e o artista, então o mínimo necessário é title + artist.

   Observação: usamos uma variável global (const SONGS) em vez
   de "export" para o jogo também funcionar ao abrir o
   index.html direto do computador.

   Campos de cada música:
   - id        : número único (1, 2, 3...)
   - title     : nome da música (também usado na busca no iTunes)
   - artist    : artista ou banda (também usado na busca)
   - answer    : texto completo da resposta
   - imageUrl  : (opcional) imagem da resposta. Se ficar vazio
                 (""), o jogo usa a capa do álbum do iTunes.
   - itunesId  : (opcional) número da faixa no iTunes. Use se a
                 busca automática pegar a versão errada.
                 Está no link da Apple Music/iTunes, depois de "?i=".
   - previewUrl: (opcional) endereço direto de um arquivo de áudio.
                 Se preenchido, ignora a busca no iTunes.
   ========================================================== */

const SONGS = [
  {
    id: 1,
    title: "Take On Me",
    artist: "a-ha",
    answer: "Take On Me - a-ha",
    imageUrl: ""
  },
  {
    id: 2,
    title: "Billie Jean",
    artist: "Michael Jackson",
    answer: "Billie Jean - Michael Jackson",
    imageUrl: ""
  },
  {
    id: 3,
    title: "Bohemian Rhapsody",
    artist: "Queen",
    answer: "Bohemian Rhapsody - Queen",
    imageUrl: ""
  },
  {
    id: 4,
    title: "Smells Like Teen Spirit",
    artist: "Nirvana",
    answer: "Smells Like Teen Spirit - Nirvana",
    imageUrl: ""
  },
  {
    id: 5,
    title: "Despacito",
    artist: "Luis Fonsi",
    answer: "Despacito - Luis Fonsi ft. Daddy Yankee",
    imageUrl: ""
  }
];
