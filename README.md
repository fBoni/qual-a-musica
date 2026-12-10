# Qual é a Música?

Quiz musical para reuniões online (Google Meet, Zoom etc.). O apresentador compartilha a tela **com áudio**, toca um trecho de 15 segundos e os participantes tentam adivinhar a música.

100% estático: HTML + CSS + JavaScript puro. Sem backend, sem npm, sem build.

## Arquivos

| Arquivo      | Para que serve                                  |
|--------------|-------------------------------------------------|
| `index.html` | Estrutura das telas                             |
| `style.css`  | Visual (tema escuro, tipografia grande)         |
| `app.js`     | Lógica do jogo e player do YouTube              |
| `songs.js`   | **Lista de músicas** (o arquivo que você edita) |

## Como jogar

1. **Iniciar** → escolha quantas músicas quer jogar (as músicas são sorteadas).
2. Clique em **Tocar 15 segundos**. O trecho toca e pausa sozinho.
3. Use **Tocar novamente** quantas vezes quiser.
4. Se quiser, mude o campo **Começar em (segundos)** (ou use −5 / +5) para tocar outra parte da música.
5. Clique em **Revelar resposta** para ver título, artista e imagem.
6. Clique em **Próxima música**. No final aparece **Fim!** e você pode jogar de novo.
7. **Pular** passa para a próxima música sem mostrar a resposta.

Nada avança sozinho: toda troca de tela é por clique do apresentador.

## Como adicionar músicas (`songs.js`)

Cada música é um objeto dentro do array `SONGS`:

```js
{
  id: 6,                          // número único
  youtubeId: "dQw4w9WgXcQ",       // código do vídeo no YouTube
  startSeconds: 42,               // segundo onde o trecho começa
  title: "Never Gonna Give You Up",
  artist: "Rick Astley",
  imageUrl: "https://...",        // capa do álbum ou outra imagem
  answer: "Never Gonna Give You Up - Rick Astley"
}
```

- **youtubeId**: é o que vem depois de `v=` no endereço. Em `https://www.youtube.com/watch?v=dQw4w9WgXcQ`, o código é `dQw4w9WgXcQ`.
- **startSeconds**: escolha um trecho reconhecível (geralmente o refrão). Durante o jogo o apresentador ainda pode ajustar.
- **imageUrl**: nos exemplos usamos a miniatura do próprio vídeo (`https://img.youtube.com/vi/CODIGO/hqdefault.jpg`). Para usar a capa do álbum, coloque o endereço de uma imagem pública.
- **answer**: texto completo da resposta, usado como descrição da imagem para leitores de tela.
- Lembre da vírgula entre os objetos.

> Por que não `export`? O jogo usa uma variável global (`const SONGS`) para funcionar também ao abrir o `index.html` direto do computador, já que módulos ES não funcionam com `file://`.

**Confira os vídeos antes da reunião.** Alguns vídeos não permitem ser tocados em outros sites (o jogo mostra um aviso e você pode pular). Se isso acontecer, troque por outra versão da música. Os `youtubeId` e `startSeconds` dos exemplos são pontos de partida, então vale testar cada um.

## Como rodar localmente

**Opção 1 — servidor local (recomendado):**

```bash
# dentro da pasta do projeto
python3 -m http.server 8000
```

Depois abra <http://localhost:8000>.

**Opção 2 — abrir o arquivo:** dê dois cliques em `index.html`. Funciona na maioria dos casos, mas alguns navegadores fazem o YouTube recusar vídeos incorporados em páginas `file://` (erro 153). Se acontecer, use a Opção 1 ou publique no GitHub Pages.

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub e envie estes arquivos para a **raiz** da branch `main`.
2. No repositório, abra **Settings → Pages**.
3. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
4. Em **Branch**, selecione **`main`** e a pasta **`/ (root)`**, e clique em **Save**.
5. Aguarde alguns minutos. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Compartilhando o áudio na reunião

O áudio sai do navegador, então é preciso compartilhar o som da aba:

- **Google Meet:** clique em **Apresentar agora → Uma guia** (Chrome), escolha a aba do jogo e deixe marcada a opção **Compartilhar áudio da guia** (também aparece como "Compartilhar som da aba").
- **Zoom:** em **Compartilhar tela**, selecione a janela ou aba do jogo e marque **Compartilhar som** (e, se quiser, **Otimizar para vídeo**).

Faça um teste antes: peça a alguém para confirmar que está ouvindo.

## Avisos importantes

- **O player do YouTube precisa ficar visível.** Os termos do YouTube exigem isso, e o jogo mantém o player sempre na tela da rodada. Não tente baixar ou extrair o áudio.
- **Spoilers:** o player do YouTube mostra título e imagem do clipe. Por isso a opção **"Cobrir a imagem do vídeo"** (ligada por padrão) põe uma cortina por cima do player durante a pergunta. O áudio continua normal. Se preferir manter o player totalmente descoberto, desmarque a opção na tela de configuração.
- **Anúncios:** o YouTube pode exibir um anúncio antes de alguns vídeos. Se isso acontecer, o trecho de 15 segundos só começa quando a música realmente tocar.
- **Internet:** o jogo precisa de conexão para carregar o player do YouTube.

## Solução de problemas

| Problema | O que fazer |
|----------|-------------|
| Botão de tocar fica desabilitado | O player ainda está carregando. Se não resolver, verifique a conexão e recarregue a página. |
| "Este vídeo não pôde ser reproduzido" | O vídeo bloqueia incorporação ou foi removido. Use **Pular** e troque o `youtubeId`. |
| Ninguém ouve o som | Reabra o compartilhamento e marque a opção de compartilhar áudio da guia/som. |
| Erro 153 ao abrir o arquivo direto | Use `python3 -m http.server` ou o GitHub Pages. |
