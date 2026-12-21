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
Configuração  (1ª tela: quantidade de músicas e participantes)
     │   "Continuar"
     ▼
Tela inicial ──> (opcional) Teste de som      ← a tela que aparece na reunião
     │   "Iniciar"
     ▼
Regras ──> Música 1 ... Música N (pergunta e resposta)
                          └─ marcação de quem acertou
                                   │
                                   ▼
                  Pergunta bônus ──> Revelação do bônus
                                   │
                                   ▼
                  Desafio final  ──> Revelação do desafio
                                   │
                                   ▼
                                  Fim! (ranking)
```

Nada avança sozinho: toda troca de tela é por clique do apresentador.

- **Configuração** (primeira tela): escolha a quantidade de músicas e cadastre os participantes **antes de entrar na reunião**. Ao clicar em **Continuar**, aparece a tela inicial "Qual é a Música?", que é a que você mostra aos participantes. Recarregar a página volta para a configuração.
- **Testar o som** (tela inicial): toca uma música sorteada para todos confirmarem que estão ouvindo. Nunca sorteia uma música do jogo do dia nem o original de alguma delas.
- **Regras**: lista numerada com os textos de `JOGO.regras`.
- **Músicas**: tocam **na ordem em que estão em `songs.js`**, sem sorteio. Se você escolher menos músicas do que a lista tem, o jogo usa as primeiras.
- **Pergunta bônus**: mostra a pergunta; o botão **Revelar resposta** abre a tela com a resposta e os pontos.
- **Desafio final**: mostra a pergunta (e a lista das músicas tocadas); o botão **Revelar resposta** mostra só o título e o artista de cada original, sem tocar nada.

## Placar de pontos

O apresentador cadastra os participantes e marca quem acertou. Tudo fica **só no navegador** de quem apresenta (`localStorage`): nada é enviado a servidor e não há sincronização entre dispositivos.

**1. Cadastro:** na tela de configuração (a primeira), digite os nomes e clique em **Adicionar** (ou tecle Enter). Os nomes ficam salvos para os próximos jogos. Sem participantes, o jogo roda sem placar.

**2. Marcação por música** (tela de resposta, "Quem acertou?"): toque no nome de cada pessoa.

| Toques | Marcação | Pontos (padrão) |
|--------|----------|-----------------|
| 1 | Acertou a música | +1 |
| 2 | Acertou música e artista | +2 |
| 3 | Limpa | 0 |

**3. Pergunta bônus:** na revelação, toque em quem acertou (+10 por padrão).

**4. Desafio final:** na revelação, use **+** e **−** para informar quantos artistas cada pessoa acertou (5 pontos por acerto, limitado ao número de músicas).

**5. Placar durante o jogo:** o botão **🏆 Placar** (canto superior direito) abre o ranking. Nele você também adiciona participantes que chegaram atrasados e remove nomes (toque em ✕ e confirme com um segundo toque).

**6. Fim do jogo:** ranking com medalhas (empates dividem a mesma posição) e o botão **Copiar resultado**, que gera um texto pronto para colar no chat:

```
🏆 Qual é a Música? — Resultado
🥇 Bruno — 35 pontos
🥈 Ana — 20 pontos
🥉 Carla — 10 pontos
```

**Correções sem risco:** a marcação é guardada por pessoa e por música, e não somada a cada toque. Tocar de novo, desfazer ou repetir uma música nunca conta pontos em duplicidade.

**Pontos salvos:** se você recarregar a página no meio do jogo, os nomes e as marcações continuam salvos. Ao reiniciar, a configuração avisa que há pontos salvos e oferece **Zerar pontos**. **Jogar novamente** (tela final) zera os pontos automaticamente e mantém os nomes.

**Mostrar ou esconder o ranking durante o jogo:** em `songs.js`, `JOGO.placar.mostrarDuranteJogo`. Com `false`, o botão Placar some e o ranking só aparece na tela final, para manter o suspense.

## Como configurar um jogo (`songs.js`)

O arquivo tem três partes. Para montar um jogo novo, basta editar o `songs.js`.

### 1) `JOGO`: regras, pergunta bônus e desafio final

```js
const JOGO = {
  tema: "Versões brasileiras de músicas estrangeiras", // só uma anotação sua

  placar: {
    pontosMusica: 1,          // acertou o nome da música
    pontosArtista: 1,         // pontos EXTRAS por acertar também o artista
    mostrarDuranteJogo: true  // false = ranking só na tela final
  },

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
| `placar.pontosMusica` / `placar.pontosArtista` | Pontos por acertar a música e pontos extras por acertar o artista (acertar os dois vale a soma). |
| `placar.mostrarDuranteJogo` | `true` mostra o botão Placar durante o jogo; `false` deixa o ranking só para a tela final. |
| `regras` | Cada texto vira uma regra numerada. Lista vazia (`[]`) pula a tela de regras. |
| `bonus.pergunta` / `bonus.resposta` | Texto da pergunta e da revelação. |
| `bonus.pontos` | Pontos exibidos ("Vale 10 pontos" na pergunta e "+10 pontos" na revelação). |
| `desafio.pergunta` | Texto da pergunta do desafio. |
| `desafio.pontosPorAcerto` | Pontos por acerto ("5 pontos por acerto"). |
| `desafio.mostrarMusicasNaPergunta` | `true` lista as músicas tocadas na tela da pergunta; `false` mostra só a pergunta. |
| `bonus: null` ou `desafio: null` | Remove essa etapa do jogo. |

Os pontos nas `regras` são texto livre. Se mudar os números em `placar`, `bonus` ou `desafio`, ajuste as regras também. O placar usa os números configurados, não o texto das regras.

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

Para não mostrar a configuração na reunião: configure o jogo, clique em **Continuar** e só então comece a compartilhar a aba. Use o botão **Testar o som** da tela inicial antes de começar e peça para todos confirmarem no chat que estão ouvindo.

## Segurança

O jogo não tem servidor, login nem chaves de API, então a superfície de ataque é pequena. Mesmo assim, o `index.html` traz algumas proteções:

- **Política de conteúdo (CSP):** a tag `<meta http-equiv="Content-Security-Policy">` no início do `index.html` só permite o que o jogo usa: os próprios arquivos, a API do iTunes (carregada como script JSONP), as fontes do Google e imagens e áudios por HTTPS. Qualquer outro script, estilo ou conexão é bloqueado pelo navegador. O valor `file:` nas regras é o que permite abrir o `index.html` direto do computador.
- **Sem `referrer`:** a tag `<meta name="referrer" content="no-referrer">` evita enviar o endereço da página ao iTunes e ao Google.
- **Endereços da API só em HTTPS:** a prévia e a capa vindas do iTunes só são usadas se forem `https://` (um `http://` é convertido). Outros tipos de endereço são recusados.
- **Textos sempre como texto:** títulos, artistas e nomes de participantes entram na página com `textContent`, nunca como HTML. O código não usa `innerHTML` nem `eval`.
- **Respostas atrasadas ignoradas:** se o iTunes responder depois do tempo limite, a resposta é descartada sem erro.

**Se algo parar de carregar** (áudio, capa ou fontes), abra o console do navegador (F12). Uma mensagem como `Refused to load ... violates the following Content Security Policy directive` mostra qual regra bloqueou e qual endereço. Para liberar um endereço, adicione o domínio à diretiva correspondente na tag da CSP. Se precisar desligar a proteção para testar, apague a linha `<meta http-equiv="Content-Security-Policy" ...>` do `index.html`.

**Limites que a CSP não resolve:**
- Em repositório público, o `songs.js` mostra as respostas a quem tiver o link. Compartilhe só a tela.
- O JSONP executa um script de `itunes.apple.com`. A CSP limita o carregamento a esse domínio, mas confia na Apple.
- Quem tiver acesso de escrita ao repositório controla o código. Ative a verificação em duas etapas na conta do GitHub.
- O GitHub Pages não permite cabeçalhos HTTP, então não há proteção contra a página ser embutida em outro site (`frame-ancestors`). Isso não expõe nada sensível neste jogo.

## Solução de problemas

| Problema | O que fazer |
|----------|-------------|
| Fica em "Buscando a prévia…" | Verifique a conexão e recarregue a página. |
| "Não encontrei uma prévia dessa música" | Confira título e artista, informe o `itunesId`, ou troque `PAIS_ITUNES`. |
| Toca outra versão da música | Informe o `itunesId` correto no `songs.js`. |
| "O navegador não deixou tocar o áudio" | Clique de novo no botão de tocar. |
| A música de teste não carrega | Clique em **Outra música**. |
| Áudio, capa ou fontes não carregam depois de atualizar | Veja o console (F12). Pode ser a CSP bloqueando um endereço; veja a seção Segurança. |
| Ninguém ouve o som na reunião | Reabra o compartilhamento e marque a opção de compartilhar áudio da guia/som. |
| Os pontos sumiram | O placar fica salvo no navegador usado para apresentar. Em outra máquina, navegador ou janela anônima, ele começa vazio. Dados do site apagados também zeram o placar. |
| O botão Placar não aparece | Cadastre pelo menos um participante e confira `placar.mostrarDuranteJogo` em `songs.js`. |
| O desafio final não aparece | Confira se as músicas têm o campo `original` e se `JOGO.desafio` não é `null`. |
