# Qual é a Música?

Quiz musical para reuniões online (Google Meet, Zoom etc.). O apresentador compartilha a tela **com áudio**, toca a prévia de uma música e os participantes tentam adivinhar.

100% estático: HTML + CSS + JavaScript puro. Sem backend, sem npm, sem build.

O áudio vem das **prévias oficiais do iTunes (Apple)**, com cerca de 30 segundos. Nada é baixado ou extraído: o navegador toca o arquivo de prévia que a própria Apple disponibiliza.

## Arquivos

| Arquivo      | Para que serve                                                   |
|--------------|------------------------------------------------------------------|
| `index.html` | Estrutura das telas                                              |
| `style.css`  | Visual (tema escuro, tipografia grande)                          |
| `app.js`     | Lógica do jogo e busca das prévias no iTunes                     |
| `songs.js`   | **Tudo o que muda de um jogo para outro** (único arquivo a editar) |

## Fluxo do jogo

```
Tela inicial ──> (opcional) Teste de som
     │
     ▼
Configuração ──> Regras ──> Música 1 ... Música N (pergunta e resposta)
                                   │
                                   ▼
                  Pergunta bônus ──> Revelação do bônus
                                   │
                                   ▼
                  Desafio final  ──> Revelação do desafio
                                   │
                                   ▼
                                  Fim!
```

Nada avança sozinho: toda troca de tela é por clique do apresentador.

- **Testar o som** (tela inicial): toca uma música sorteada para todos confirmarem que estão ouvindo. Nunca sorteia uma música do jogo do dia nem o original de alguma delas.
- **Regras**: lista numerada com os textos de `JOGO.regras`.
- **Músicas**: tocam **na ordem em que estão em `songs.js`**, sem sorteio. Se você escolher menos músicas do que a lista tem, o jogo usa as primeiras.
- **Pergunta bônus**: mostra a pergunta; o botão **Revelar resposta** abre a tela com a resposta e os pontos.
- **Desafio final**: mostra a pergunta (e a lista das músicas tocadas); o botão **Revelar resposta** mostra só o título e o artista de cada original, sem tocar nada.

## Como configurar um jogo (`songs.js`)

O arquivo tem três partes. Para montar um jogo novo, basta editar o `songs.js`.

### 1) `JOGO`: regras, pergunta bônus e desafio final

```js
const JOGO = {
  tema: "Versões brasileiras de músicas estrangeiras", // só uma anotação sua

  regras: [
    "Serão tocados 30 segundos de cada música.",
    "Quem souber o nome da música ganha 1 ponto.",
    "Quem acertar também o nome do artista ganha 1 ponto extra.",
    "Prestem bastante atenção nas músicas: no final haverá uma pergunta extra e um desafio final."
  ],

  bonus: {
    rotulo: "Pergunta bônus",
    pergunta: "O que todas as músicas tocadas têm em comum?",
    resposta: "São todas versões brasileiras de músicas estrangeiras.",
    pontos: 10
  },

  desafio: {
    rotulo: "Desafio final",
    pergunta: "Quem são os artistas das versões originais de cada música?",
    pontosPorAcerto: 5,
    mostrarMusicasNaPergunta: true
  }
};
```

| Campo | O que faz |
|-------|-----------|
| `regras` | Cada texto vira uma regra numerada. Lista vazia (`[]`) pula a tela de regras. |
| `bonus.pergunta` / `bonus.resposta` | Texto da pergunta e da revelação. |
| `bonus.pontos` | Pontos exibidos ("Vale 10 pontos" na pergunta e "+10 pontos" na revelação). |
| `desafio.pergunta` | Texto da pergunta do desafio. |
| `desafio.pontosPorAcerto` | Pontos por acerto ("5 pontos por acerto"). |
| `desafio.mostrarMusicasNaPergunta` | `true` lista as músicas tocadas na tela da pergunta; `false` mostra só a pergunta. |
| `bonus: null` ou `desafio: null` | Remove essa etapa do jogo. |

Os pontos nas `regras` são texto livre. Se mudar os números em `bonus` ou `desafio`, ajuste as regras também.

### 2) `SONGS`: as músicas (tocam na ordem da lista)

```js
{
  id: 1,
  title: "À Sua Maneira",
  artist: "Capital Inicial",
  answer: "À Sua Maneira - Capital Inicial",
  original: { title: "De Música Ligera", artist: "Soda Stereo" },
  imageUrl: ""
}
```

| Campo         | Obrigatório | O que faz |
|---------------|-------------|-----------|
| `id`          | sim         | Número único. |
| `title`       | sim         | Nome da música. Também é usado para buscar a prévia no iTunes. |
| `artist`      | sim         | Artista ou banda. Também usado na busca. |
| `answer`      | sim         | Texto completo da resposta (descrição da imagem para leitores de tela). |
| `original`    | para o desafio | `{ title, artist }` da música original. Aparece na revelação do desafio final. Músicas sem `original` ficam fora do desafio. |
| `imageUrl`    | não         | Imagem da resposta. Vazio (`""`) usa a capa do álbum vinda do iTunes. |
| `itunesId`    | não         | Número da faixa no iTunes. Use se a busca automática pegar a versão errada. |
| `previewUrl`  | não         | Endereço direto de um arquivo de áudio. Se preenchido, ignora o iTunes. |

Lembre da vírgula entre os objetos.

### 3) `MUSICAS_TESTE`: músicas do botão "Testar o som"

```js
const MUSICAS_TESTE = [
  { title: "Happy", artist: "Pharrell Williams" },
  { title: "Shape of You", artist: "Ed Sheeran" }
];
```

O jogo sorteia uma delas. Qualquer música que tenha o mesmo título de uma música de `SONGS` ou do `original` de alguma delas é ignorada automaticamente, e há uma segunda checagem depois da busca no iTunes. Mesmo assim, evite colocar aqui músicas do jogo do dia.

### Como o jogo encontra a prévia

1. Se existir `previewUrl`, usa esse endereço.
2. Senão, se existir `itunesId`, consulta essa faixa específica no iTunes.
3. Senão, busca por **título + artista** e escolhe o resultado que mais combina, evitando versões ao vivo, karaokê, covers e remixes.

### Se tocar a versão errada

Descubra o `itunesId` abrindo a música no Apple Music pelo navegador. No endereço aparece `?i=` seguido de um número:

```
https://music.apple.com/br/album/nome-do-album/123456789?i=987654321
                                                          └── use este número
```

Depois coloque no `songs.js`: `itunesId: 987654321`.

> Por que `const` em vez de `export`? O jogo usa variáveis globais para funcionar também ao abrir o `index.html` direto do computador, já que módulos ES não funcionam com `file://`.

## Limitações das prévias do iTunes

- **A duração e o trecho são definidos pela Apple** (cerca de 30 segundos). Não dá para escolher de onde a música começa.
- **Nem toda música tem prévia** em todos os países. O jogo usa a loja brasileira por padrão. Para mudar, edite `PAIS_ITUNES` no início do `app.js` (por exemplo, `'us'`).
- **É preciso internet** para buscar as prévias.
- A busca automática pode errar em músicas com nomes comuns. Nesse caso use o `itunesId`.
- As prévias existem para divulgar as músicas. Use o jogo de forma privada ou educativa, em reuniões entre conhecidos.
- Se o repositório for público, qualquer pessoa com o link pode abrir o `songs.js` e ver as respostas. Compartilhe só a tela, não o link.

## Como rodar localmente

**Opção 1 — abrir o arquivo:** dê dois cliques em `index.html`.

**Opção 2 — servidor local:**

```bash
# dentro da pasta do projeto
python3 -m http.server 8000
```

Depois abra <http://localhost:8000>.

## Como publicar no GitHub Pages

1. Crie um repositório público no GitHub e envie estes arquivos para a **raiz** da branch `main`.
2. No repositório, abra **Settings → Pages**.
3. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
4. Em **Branch**, selecione **`main`** e a pasta **`/ (root)`**, e clique em **Save**.
5. Aguarde alguns minutos. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

Para atualizar depois, envie os arquivos novos pelo GitHub (**Add file → Upload files**) e confirme a substituição.

## Compartilhando o áudio na reunião

O áudio sai do navegador, então é preciso compartilhar o som da aba:

- **Google Meet:** clique em **Apresentar agora → Uma guia** (Chrome), escolha a aba do jogo e deixe marcada a opção **Compartilhar áudio da guia** (também aparece como "Compartilhar som da aba").
- **Zoom:** em **Compartilhar tela**, selecione a janela ou aba do jogo e marque **Compartilhar som**.

Use o botão **Testar o som** da tela inicial antes de começar: peça para todos confirmarem no chat que estão ouvindo.

## Solução de problemas

| Problema | O que fazer |
|----------|-------------|
| Fica em "Buscando a prévia…" | Verifique a conexão e recarregue a página. |
| "Não encontrei uma prévia dessa música" | Confira título e artista, informe o `itunesId`, ou troque `PAIS_ITUNES`. |
| Toca outra versão da música | Informe o `itunesId` correto no `songs.js`. |
| "O navegador não deixou tocar o áudio" | Clique de novo no botão de tocar. |
| A música de teste não carrega | Clique em **Outra música**. |
| Ninguém ouve o som na reunião | Reabra o compartilhamento e marque a opção de compartilhar áudio da guia/som. |
| O desafio final não aparece | Confira se as músicas têm o campo `original` e se `JOGO.desafio` não é `null`. |
