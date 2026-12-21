/* ==========================================================
   app.js — Lógica do jogo "Qual é a Música?"

   Fluxo:
     configuração (1ª tela, feita antes da reunião)
       → tela inicial ──(opcional)──> teste de som
       → regras → rodadas (pergunta/resposta)
       → pergunta bônus → revelação do bônus
       → desafio final  → revelação do desafio
       → fim (ranking)

   Placar: o apresentador cadastra os participantes e marca quem
   acertou nas telas de resposta/revelação. Tudo fica só no navegador
   (localStorage), nada é enviado a servidor.

   Os textos, pontos e músicas ficam em songs.js (JOGO, SONGS e
   MUSICAS_TESTE). Este arquivo normalmente não precisa ser editado.

   As músicas tocam NA ORDEM de songs.js. O áudio vem das prévias
   oficiais do iTunes (cerca de 30s), tocadas do início ao fim.
   A navegação só avança por clique do apresentador.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Configurações ---------- */
  var PAIS_ITUNES = 'br';        // loja do iTunes usada na busca (br, us, pt...)
  var TEMPO_LIMITE_BUSCA = 8000; // ms de espera pela resposta do iTunes
  var CHAVE_PLACAR = 'qualEAMusica:placar:v1'; // chave no localStorage
  var MAX_JOGADORES = 40;
  var MAX_NOME = 24;

  /* ---------- Configuração do jogo (vem de songs.js) ---------- */
  var CFG = (typeof JOGO !== 'undefined' && JOGO) ? JOGO : {};
  var LISTA_MUSICAS = (typeof SONGS !== 'undefined' && SONGS) ? SONGS : [];
  var LISTA_TESTE = (typeof MUSICAS_TESTE !== 'undefined' && MUSICAS_TESTE) ? MUSICAS_TESTE : [];

  /** Número válido (>= 0) ou o valor padrão. */
  function numeroOu(valor, padrao) {
    return (typeof valor === 'number' && isFinite(valor) && valor >= 0) ? valor : padrao;
  }

  var CFG_PLACAR = {
    pontosMusica: numeroOu(CFG.placar && CFG.placar.pontosMusica, 1),
    pontosArtista: numeroOu(CFG.placar && CFG.placar.pontosArtista, 1),
    mostrarDuranteJogo: !(CFG.placar && CFG.placar.mostrarDuranteJogo === false)
  };

  /* ---------- Estado ---------- */
  var estado = {
    musicas: [],       // músicas desta partida (na ordem do songs.js)
    indice: 0,         // posição da música atual
    jaTocou: false,    // já tocou nesta rodada? (mostra "Tocar novamente")
    pronta: false,     // prévia carregada e pronta para tocar
    rodadaId: 0,       // identifica a rodada atual (evita respostas atrasadas)
    infoAtual: null,   // { previewUrl, imagem, ... } da rodada atual
    etapas: [],        // etapas finais: 'bonus' e/ou 'desafio'
    etapaIndice: 0     // etapa final atual
  };

  var telaAtual = 'inicio'; // nome da tela visível
  var testeToken = 0;       // identifica a busca atual do teste de som
  var testeUltima = null;   // última música de teste sorteada (evita repetir)

  var cacheMusicas = {}; // chave da música -> Promise com as informações

  /* ---------- Atalhos para elementos ---------- */
  function $(id) { return document.getElementById(id); }

  var audio = $('audio');

  var telas = {
    inicio: $('tela-inicio'),
    teste: $('tela-teste'),
    config: $('tela-config'),
    regras: $('tela-regras'),
    rodada: $('tela-rodada'),
    resposta: $('tela-resposta'),
    pergunta: $('tela-pergunta'),
    revelacao: $('tela-revelacao'),
    fim: $('tela-fim')
  };

  var el = {
    inputQuantidade: $('input-quantidade'),
    textoMaximo: $('texto-maximo'),
    listaRegras: $('lista-regras'),
    indicador: $('indicador'),
    indicadorResposta: $('indicador-resposta'),
    progressoBarra: $('progresso-barra'),
    progressoBarraResposta: $('progresso-barra-resposta'),
    btnPlay: $('btn-play'),
    btnReplay: $('btn-replay'),
    erro: $('erro-audio'),
    capaCaixa: $('capa-caixa'),
    respostaGrid: document.querySelector('.resposta-grid'),
    respostaImagem: $('resposta-imagem'),
    respostaTitulo: $('resposta-titulo'),
    respostaArtista: $('resposta-artista'),
    respostaPontuacao: $('resposta-pontuacao'),
    btnProxima: $('btn-proxima'),
    // teste de som
    btnTesteTocar: $('btn-teste-tocar'),
    erroTeste: $('erro-teste'),
    // pergunta bônus / desafio final
    perguntaRotulo: $('pergunta-rotulo'),
    perguntaSelo: $('pergunta-selo'),
    perguntaTexto: $('pergunta-texto'),
    perguntaLista: $('pergunta-lista'),
    revelacaoRotulo: $('revelacao-rotulo'),
    revelacaoSelo: $('revelacao-selo'),
    revelacaoPergunta: $('revelacao-pergunta'),
    revelacaoTexto: $('revelacao-texto'),
    revelacaoLista: $('revelacao-lista'),
    revelacaoPontuacao: $('revelacao-pontuacao'),
    btnContinuarExtra: $('btn-continuar-extra'),
    // participantes (configuração)
    inputNome: $('input-nome'),
    btnAddNome: $('btn-add-nome'),
    msgNome: $('msg-nome'),
    listaNomes: $('lista-nomes'),
    ajudaNomes: $('ajuda-nomes'),
    blocoZerar: $('bloco-zerar'),
    btnZerar: $('btn-zerar'),
    // janela do placar
    dialogoPlacar: $('dialogo-placar'),
    placarLista: $('placar-lista'),
    placarVazio: $('placar-vazio'),
    inputNomePlacar: $('input-nome-placar'),
    btnAddNomePlacar: $('btn-add-nome-placar'),
    msgNomePlacar: $('msg-nome-placar'),
    btnFecharPlacar: $('btn-fechar-placar'),
    // fim
    fimResumo: $('fim-resumo'),
    fimRanking: $('fim-ranking'),
    btnCopiar: $('btn-copiar'),
    copiarStatus: $('copiar-status')
  };

  /**
   * "Painéis" de áudio: a interface que acompanha o áudio (disco girando,
   * barra de tempo e texto de status). Existe um para a rodada do jogo e
   * outro para o teste de som. O painel ativo é o da tela atual.
   */
  var paineis = {
    rodada: {
      disco: $('disco'),
      barra: $('barra-tempo-preench'),
      status: $('status-tempo'),
      erro: el.erro,
      botoes: [el.btnPlay, el.btnReplay],
      textoFim: 'Prévia encerrada. Toque de novo ou revele a resposta.'
    },
    teste: {
      disco: $('disco-teste'),
      barra: $('barra-teste'),
      status: $('status-teste'),
      erro: el.erroTeste,
      botoes: [el.btnTesteTocar],
      textoFim: 'Prévia encerrada. Todos ouviram? Toque de novo se precisar.'
    }
  };
  var painel = paineis.rodada;

  /* ==========================================================
     Utilitários
     ========================================================== */

  /** Cria um elemento com classe e texto (sempre via textContent). */
  function criar(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) { e.className = classe; }
    if (texto !== undefined) { e.textContent = texto; }
    return e;
  }

  /** Mostra uma tela e esconde as outras. */
  function mostrarTela(nome) {
    telaAtual = nome;
    Object.keys(telas).forEach(function (chave) {
      var tela = telas[chave];
      tela.hidden = chave !== nome;
      tela.classList.toggle('ativa', chave === nome);
    });
    window.scrollTo(0, 0);
    // Move o foco para o título da tela (bom para teclado e leitores de tela)
    var alvo = telas[nome].querySelector('[tabindex="-1"]');
    if (alvo) { alvo.focus({ preventScroll: true }); }
  }

  /** Mostra uma mensagem de erro no painel informado. */
  function mostrarErro(alvo, texto) {
    alvo.textContent = texto;
    alvo.hidden = false;
  }

  /** Minúsculas e sem acentos, para comparar textos. */
  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  /** "1 ponto" / "10 pontos". */
  function textoPontos(n) {
    return n + (n === 1 ? ' ponto' : ' pontos');
  }

  /* ==========================================================
     Busca da prévia no iTunes
     ========================================================== */

  /**
   * Chamada JSONP: carrega a URL como <script> e recebe o resultado por
   * uma função de retorno. A API do iTunes oferece esse modo (parâmetro
   * "callback"), que funciona em qualquer página, inclusive file://.
   */
  var contadorJsonp = 0;
  function jsonp(url) {
    return new Promise(function (resolver, rejeitar) {
      var nome = '__itunes_cb_' + (++contadorJsonp) + '_' + Date.now();
      var script = document.createElement('script');

      var timer = setTimeout(function () {
        limpar();
        ignorarRespostaAtrasada();
        rejeitar(new Error('tempo-esgotado'));
      }, TEMPO_LIMITE_BUSCA);

      function limpar() {
        clearTimeout(timer);
        delete window[nome];
        if (script.parentNode) { script.parentNode.removeChild(script); }
      }

      // Depois de um timeout ou erro, deixa uma função vazia no lugar: se a
      // resposta chegar atrasada, ela é ignorada (e a função se apaga sozinha).
      function ignorarRespostaAtrasada() {
        window[nome] = function () { delete window[nome]; };
      }

      window[nome] = function (dados) { limpar(); resolver(dados); };
      script.onerror = function () { limpar(); ignorarRespostaAtrasada(); rejeitar(new Error('rede')); };
      script.src = url + (url.indexOf('?') > -1 ? '&' : '?') + 'callback=' + nome;
      document.head.appendChild(script);
    });
  }

  /**
   * Aceita só endereços HTTPS vindos da API do iTunes. "http://" é convertido
   * para "https://" (senão o navegador bloquearia o áudio numa página HTTPS);
   * qualquer outro tipo de endereço (javascript:, data: etc.) é recusado.
   */
  function urlHttps(valor) {
    if (typeof valor !== 'string') { return ''; }
    var url = valor.trim().replace(/^http:\/\//i, 'https://');
    return /^https:\/\//i.test(url) ? url : '';
  }

  /** Escolhe, entre os resultados do iTunes, o que mais combina com a música. */
  function escolherResultado(resultados, musica) {
    var tituloBusca = normalizar(musica.title);
    // Usa só o primeiro artista (ex.: "Luis Fonsi ft. Daddy Yankee" → "Luis Fonsi")
    var artistaBusca = normalizar(musica.artist.split(/\s+(?:ft\.?|feat\.?|&|x)\s+|,/i)[0]);
    var palavrasRuins = ['live', 'ao vivo', 'karaoke', 'tribute', 'cover', 'instrumental', 'remix', 'version'];

    var melhor = null;
    var melhorPontos = -Infinity;

    resultados.forEach(function (r) {
      if (!urlHttps(r.previewUrl)) { return; } // sem prévia válida, não serve
      var nome = normalizar(r.trackName);
      var artista = normalizar(r.artistName);
      var pontos = 0;

      if (nome.indexOf(tituloBusca) > -1) { pontos += 2; }
      if (artista.indexOf(artistaBusca) > -1) { pontos += 2; }

      // Penaliza versões ao vivo, covers etc., a não ser que estejam no título buscado
      palavrasRuins.forEach(function (p) {
        if (nome.indexOf(p) > -1 && tituloBusca.indexOf(p) === -1) { pontos -= 3; }
      });

      if (pontos > melhorPontos) { melhor = r; melhorPontos = pontos; }
    });

    return melhor;
  }

  /** Chave usada no cache (músicas do jogo têm id; as de teste não). */
  function chaveCache(musica) {
    return musica.id !== undefined ? 'jogo:' + musica.id : 'teste:' + musica.title + '|' + musica.artist;
  }

  /**
   * Descobre a prévia e a imagem de uma música.
   * Prioridade: previewUrl direto > itunesId > busca por título + artista.
   * O resultado fica em cache para não repetir a busca.
   */
  function resolverMusica(musica) {
    var chave = chaveCache(musica);
    if (cacheMusicas[chave]) { return cacheMusicas[chave]; }

    var promessa = Promise.resolve().then(function () {
      // 1) Endereço de áudio informado manualmente
      if (musica.previewUrl) {
        return {
          previewUrl: musica.previewUrl,
          imagem: musica.imageUrl || '',
          titulo: musica.title,
          artista: musica.artist
        };
      }

      // 2) Busca no iTunes (por id da faixa ou por título + artista)
      var url;
      if (musica.itunesId) {
        url = 'https://itunes.apple.com/lookup?id=' + encodeURIComponent(musica.itunesId) +
              '&country=' + PAIS_ITUNES;
      } else {
        url = 'https://itunes.apple.com/search?term=' +
              encodeURIComponent(musica.title + ' ' + musica.artist) +
              '&media=music&entity=song&limit=10&country=' + PAIS_ITUNES;
      }

      return jsonp(url).then(function (dados) {
        var resultado = escolherResultado((dados && dados.results) || [], musica);
        if (!resultado) { throw new Error('sem-previa'); }
        // A capa vem em 100x100; trocamos o tamanho para 600x600 (e exigimos HTTPS)
        var capaItunes = urlHttps(String(resultado.artworkUrl100 || '').replace('100x100', '600x600'));
        return {
          previewUrl: urlHttps(resultado.previewUrl),
          imagem: musica.imageUrl || capaItunes,
          titulo: resultado.trackName || '',
          artista: resultado.artistName || ''
        };
      });
    });

    cacheMusicas[chave] = promessa;
    // Se falhar, não guarda no cache (permite tentar de novo depois)
    promessa.catch(function () { delete cacheMusicas[chave]; });
    return promessa;
  }

  /* ==========================================================
     Reprodução da prévia (usada na rodada e no teste de som)
     ========================================================== */

  /** Zera a aparência de um painel de áudio. */
  function zerarPainel(p) {
    p.disco.classList.remove('tocando');
    p.barra.style.width = '0%';
  }

  /** Para o áudio e zera os painéis. */
  function pararAudio() {
    audio.pause();
    zerarPainel(paineis.rodada);
    zerarPainel(paineis.teste);
  }

  /** Toca a prévia carregada, do começo. */
  function tocarDoInicio(alvoErro) {
    alvoErro.hidden = true;
    audio.currentTime = 0;
    var tentativa = audio.play();
    if (tentativa && tentativa.catch) {
      tentativa.catch(function () {
        mostrarErro(alvoErro, 'O navegador não deixou tocar o áudio. Clique em tocar novamente.');
      });
    }
  }

  // O áudio realmente começou a tocar
  audio.addEventListener('playing', function () {
    painel.disco.classList.add('tocando');
  });

  // Atualiza a barra de tempo e o texto enquanto toca
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) { return; }
    var restante = Math.max(0, Math.ceil(audio.duration - audio.currentTime));
    painel.barra.style.width = (audio.currentTime / audio.duration * 100) + '%';
    painel.status.textContent = 'Tocando… ' + restante + 's';
  });

  // A prévia terminou sozinha
  audio.addEventListener('ended', function () {
    painel.disco.classList.remove('tocando');
    painel.barra.style.width = '100%';
    painel.status.textContent = painel.textoFim;
  });

  // Erro ao carregar ou tocar o arquivo de áudio
  audio.addEventListener('error', function () {
    if (!audio.getAttribute('src')) { return; }
    estado.pronta = false;
    painel.botoes.forEach(function (b) { b.disabled = true; });
    painel.status.textContent = 'Erro no áudio';
    mostrarErro(painel.erro, 'Não consegui carregar o áudio desta música. Tente outra ou recarregue a página.');
  });

  /* ==========================================================
     Teste de som
     ========================================================== */

  /** Títulos (normalizados) de todas as músicas do jogo e de seus originais. */
  function titulosDoJogo() {
    var proibidos = {};
    LISTA_MUSICAS.forEach(function (m) {
      proibidos[normalizar(m.title)] = true;
      if (m.original && m.original.title) { proibidos[normalizar(m.original.title)] = true; }
    });
    return proibidos;
  }

  /** O nome de uma faixa é (ou começa com) algum título proibido? */
  function ehProibido(nome, proibidos) {
    var n = normalizar(nome);
    if (!n) { return false; }
    if (proibidos[n]) { return true; }
    // Cobre variações como "Título (Remastered)" ou "Título - Ao vivo"
    return Object.keys(proibidos).some(function (t) {
      return n.indexOf(t + ' (') === 0 || n.indexOf(t + ' -') === 0;
    });
  }

  /** Músicas de teste permitidas: as que NÃO estão no jogo do dia. */
  function musicasDeTeste() {
    var proibidos = titulosDoJogo();
    var idsDoJogo = {};
    LISTA_MUSICAS.forEach(function (m) { if (m.itunesId) { idsDoJogo[m.itunesId] = true; } });

    return LISTA_TESTE.filter(function (m) {
      return !ehProibido(m.title, proibidos) && !(m.itunesId && idsDoJogo[m.itunesId]);
    });
  }

  function falhaTeste(texto) {
    paineis.teste.status.textContent = 'Música de teste indisponível';
    mostrarErro(el.erroTeste, texto);
  }

  /** Sorteia e carrega uma música de teste (com até 3 tentativas). */
  function sortearMusicaTeste() {
    pararAudio();
    audio.removeAttribute('src');
    painel = paineis.teste;
    estado.pronta = false;
    el.btnTesteTocar.disabled = true;
    el.erroTeste.hidden = true;
    paineis.teste.status.textContent = 'Escolhendo uma música de teste…';

    var token = ++testeToken;
    tentarMusicaTeste(token, 3);
  }

  function tentarMusicaTeste(token, restantes) {
    var candidatas = musicasDeTeste();
    if (!candidatas.length) {
      falhaTeste('Não há músicas de teste disponíveis. Confira MUSICAS_TESTE em songs.js.');
      return;
    }

    // Sorteia evitando repetir a última, quando possível
    var opcoes = candidatas.filter(function (m) { return m !== testeUltima; });
    if (!opcoes.length) { opcoes = candidatas; }
    var musica = opcoes[Math.floor(Math.random() * opcoes.length)];
    testeUltima = musica;

    var proibidos = titulosDoJogo();

    resolverMusica(musica).then(function (info) {
      if (token !== testeToken) { return; } // o usuário já saiu ou pediu outra
      // Segurança extra: o iTunes pode ter devolvido uma faixa do jogo do dia
      if (ehProibido(info.titulo, proibidos)) { throw new Error('faixa-do-jogo'); }
      audio.src = info.previewUrl;
      audio.load();
      estado.pronta = true;
      el.btnTesteTocar.disabled = false;
      paineis.teste.status.textContent = 'Pronto. Clique em tocar e confirme se todos estão ouvindo.';
    }).catch(function () {
      if (token !== testeToken) { return; }
      if (restantes > 1) {
        tentarMusicaTeste(token, restantes - 1);
      } else {
        falhaTeste('Não consegui carregar uma música de teste. Verifique a conexão e tente "Outra música".');
      }
    });
  }

  function abrirTeste() {
    mostrarTela('teste');
    sortearMusicaTeste();
  }

  function tocarTeste() {
    if (!estado.pronta) { return; }
    tocarDoInicio(el.erroTeste);
  }

  /* ==========================================================
     PLACAR — dados
     Estrutura salva no navegador:
       jogadores: [ { id, nome } ]
       pontos[id]: {
         musicas: { idDaMusica: 1 | 2 },  // 1 = acertou a música, 2 = música e artista
         bonus: 0 | 1,                     // acertou a pergunta bônus
         desafio: número                   // quantidade de acertos no desafio final
       }
     As marcações ficam por música/jogador (não são somadas a cada clique),
     então marcar de novo ou desfazer nunca conta pontos em duplicidade.
     ========================================================== */

  function placarVazio() {
    return { jogadores: [], pontos: {}, proximoId: 1 };
  }

  function limparNome(texto) {
    return String(texto || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOME);
  }

  function inteiroEntre(valor, min, max) {
    var n = Math.floor(Number(valor));
    if (!isFinite(n)) { return min; }
    return Math.max(min, Math.min(max, n));
  }

  /** Lê o placar salvo, validando tudo (dados fora do formato são ignorados). */
  function carregarPlacar() {
    var base = placarVazio();
    try {
      var bruto = window.localStorage.getItem(CHAVE_PLACAR);
      if (!bruto) { return base; }
      var dados = JSON.parse(bruto);
      if (!dados || !Array.isArray(dados.jogadores)) { return base; }

      var maiorId = 0;
      dados.jogadores.slice(0, MAX_JOGADORES).forEach(function (j) {
        if (!j || typeof j.id !== 'number' || typeof j.nome !== 'string') { return; }
        var nome = limparNome(j.nome);
        if (!nome) { return; }

        base.jogadores.push({ id: j.id, nome: nome });
        maiorId = Math.max(maiorId, j.id);

        var p = (dados.pontos && dados.pontos[j.id]) || {};
        var registro = { musicas: {}, bonus: p.bonus === 1 ? 1 : 0, desafio: inteiroEntre(p.desafio, 0, 99) };
        if (p.musicas && typeof p.musicas === 'object') {
          Object.keys(p.musicas).forEach(function (k) {
            var v = p.musicas[k];
            if (/^\d+$/.test(k) && (v === 1 || v === 2)) { registro.musicas[k] = v; }
          });
        }
        base.pontos[j.id] = registro;
      });
      base.proximoId = maiorId + 1;
    } catch (e) {
      return placarVazio();
    }
    return base;
  }

  var placar = carregarPlacar();

  /** Salva o placar (se o navegador bloquear o armazenamento, só não persiste). */
  function salvarPlacar() {
    try {
      window.localStorage.setItem(CHAVE_PLACAR, JSON.stringify(placar));
    } catch (e) { /* sem armazenamento: o jogo segue funcionando */ }
  }

  /** Registro de pontos de um jogador (cria se não existir). */
  function registro(id) {
    if (!placar.pontos[id]) { placar.pontos[id] = { musicas: {}, bonus: 0, desafio: 0 }; }
    return placar.pontos[id];
  }

  /** Pontos de uma marcação de música: 0 (nada), 1 (música) ou 2 (música + artista). */
  function pontosDoEstado(v) {
    if (v === 1) { return CFG_PLACAR.pontosMusica; }
    if (v === 2) { return CFG_PLACAR.pontosMusica + CFG_PLACAR.pontosArtista; }
    return 0;
  }

  /** Pontos por categoria e total de um jogador. */
  function totais(id) {
    var r = registro(id);
    var musicas = 0;
    LISTA_MUSICAS.forEach(function (m) { musicas += pontosDoEstado(r.musicas[m.id] || 0); });

    var bonus = (r.bonus === 1 && CFG.bonus && typeof CFG.bonus.pontos === 'number') ? CFG.bonus.pontos : 0;
    var desafio = (CFG.desafio && typeof CFG.desafio.pontosPorAcerto === 'number')
      ? r.desafio * CFG.desafio.pontosPorAcerto : 0;

    return { musicas: musicas, bonus: bonus, desafio: desafio, total: musicas + bonus + desafio };
  }

  /** Ranking ordenado, com empates dividindo a mesma posição (1, 1, 3...). */
  function ranking() {
    var lista = placar.jogadores.map(function (j) { return { jogador: j, t: totais(j.id), posicao: 0 }; });
    lista.sort(function (a, b) {
      return (b.t.total - a.t.total) || a.jogador.nome.localeCompare(b.jogador.nome, 'pt-BR');
    });
    lista.forEach(function (item, i) {
      item.posicao = (i > 0 && item.t.total === lista[i - 1].t.total) ? lista[i - 1].posicao : i + 1;
    });
    return lista;
  }

  function temPontos() {
    return placar.jogadores.some(function (j) {
      var r = registro(j.id);
      return Object.keys(r.musicas).length > 0 || r.bonus === 1 || r.desafio > 0;
    });
  }

  function zerarPontos() {
    placar.jogadores.forEach(function (j) {
      placar.pontos[j.id] = { musicas: {}, bonus: 0, desafio: 0 };
    });
    salvarPlacar();
  }

  /** Adiciona um participante. Devolve 'ok', 'vazio', 'repetido' ou 'cheio'. */
  function adicionarJogador(texto) {
    var nome = limparNome(texto);
    if (!nome) { return 'vazio'; }
    if (placar.jogadores.length >= MAX_JOGADORES) { return 'cheio'; }
    var chave = normalizar(nome);
    var repetido = placar.jogadores.some(function (j) { return normalizar(j.nome) === chave; });
    if (repetido) { return 'repetido'; }

    var id = placar.proximoId++;
    placar.jogadores.push({ id: id, nome: nome });
    placar.pontos[id] = { musicas: {}, bonus: 0, desafio: 0 };
    salvarPlacar();
    return 'ok';
  }

  function removerJogador(id) {
    placar.jogadores = placar.jogadores.filter(function (j) { return j.id !== id; });
    delete placar.pontos[id];
    salvarPlacar();
    aposMudancaJogadores();
  }

  /** Alterna a marcação de música: nada → música → música + artista → nada. */
  function ciclarMusica(jogadorId, musicaId) {
    var r = registro(jogadorId);
    var v = ((r.musicas[musicaId] || 0) + 1) % 3;
    if (v === 0) { delete r.musicas[musicaId]; } else { r.musicas[musicaId] = v; }
    salvarPlacar();
    return v;
  }

  function alternarBonus(jogadorId) {
    var r = registro(jogadorId);
    r.bonus = r.bonus === 1 ? 0 : 1;
    salvarPlacar();
    return r.bonus;
  }

  function ajustarDesafio(jogadorId, delta, maximo) {
    var r = registro(jogadorId);
    r.desafio = inteiroEntre(Math.min(r.desafio, maximo) + delta, 0, maximo);
    salvarPlacar();
    return r.desafio;
  }

  /* ==========================================================
     PLACAR — interface
     ========================================================== */

  /** Botão "✕" com confirmação em dois toques (evita remover sem querer). */
  function criarBotaoRemover(jogador, aoRemover) {
    var b = criar('button', 'chip-x', '✕');
    b.type = 'button';
    b.setAttribute('aria-label', 'Remover ' + jogador.nome);
    var timer = null;
    b.addEventListener('click', function () {
      if (b.classList.contains('confirmar')) {
        clearTimeout(timer);
        aoRemover();
        return;
      }
      b.classList.add('confirmar');
      b.textContent = 'Remover?';
      timer = setTimeout(function () {
        b.classList.remove('confirmar');
        b.textContent = '✕';
      }, 3000);
    });
    return b;
  }

  /** Lista de participantes (chips) na tela de configuração. */
  function renderChipsConfig() {
    el.listaNomes.textContent = '';
    placar.jogadores.forEach(function (j) {
      var li = criar('li', 'chip-cfg');
      li.appendChild(criar('span', 'chip-cfg-nome', j.nome));
      li.appendChild(criarBotaoRemover(j, function () { removerJogador(j.id); }));
      el.listaNomes.appendChild(li);
    });
    el.ajudaNomes.hidden = placar.jogadores.length > 0;
    el.blocoZerar.hidden = !temPontos();
  }

  /** Mostra o botão "Placar" nas telas de jogo, conforme a configuração. */
  function atualizarBotoesPlacar() {
    var visivel = placar.jogadores.length > 0 && CFG_PLACAR.mostrarDuranteJogo;
    Array.prototype.forEach.call(document.querySelectorAll('.btn-placar'), function (b) {
      b.hidden = !visivel;
    });
  }

  /** Atualiza tudo que depende da lista de participantes. */
  function aposMudancaJogadores() {
    renderChipsConfig();
    if (el.dialogoPlacar.open) { renderPlacarDialog(); }
    renderPontuacaoAtual();
    atualizarBotoesPlacar();
  }

  /** Redesenha a área de marcação da tela atual (se for uma tela de marcação). */
  function renderPontuacaoAtual() {
    if (telaAtual === 'resposta') { renderMarcacaoMusica(); }
    else if (telaAtual === 'revelacao') { renderMarcacaoEtapa(); }
  }

  /** Medalha ou posição de um item do ranking. */
  function rotuloPosicao(item) {
    if (item.t.total > 0) {
      if (item.posicao === 1) { return '🥇'; }
      if (item.posicao === 2) { return '🥈'; }
      if (item.posicao === 3) { return '🥉'; }
    }
    return item.posicao + 'º';
  }

  /** "Músicas 7 · Bônus 10 · Desafio 15" */
  function detalheTotais(t) {
    var partes = ['Músicas ' + t.musicas];
    if (CFG.bonus) { partes.push('Bônus ' + t.bonus); }
    if (CFG.desafio) { partes.push('Desafio ' + t.desafio); }
    return partes.join(' · ');
  }

  /** Preenche uma lista <ol> com o ranking. Devolve a quantidade de itens. */
  function renderRanking(ol, comRemover) {
    ol.textContent = '';
    var itens = ranking();
    itens.forEach(function (item) {
      var li = criar('li', 'placar-item');
      li.appendChild(criar('span', 'placar-pos', rotuloPosicao(item)));

      var bloco = criar('span', 'placar-bloco');
      bloco.appendChild(criar('span', 'placar-nome', item.jogador.nome));
      bloco.appendChild(criar('span', 'placar-detalhe', detalheTotais(item.t)));
      li.appendChild(bloco);

      li.appendChild(criar('span', 'placar-total', String(item.t.total)));
      if (comRemover) {
        li.appendChild(criarBotaoRemover(item.jogador, function () { removerJogador(item.jogador.id); }));
      }
      ol.appendChild(li);
    });
    return itens.length;
  }

  /* ----- Janela do placar ----- */

  function renderPlacarDialog() {
    var n = renderRanking(el.placarLista, true);
    el.placarVazio.hidden = n > 0;
  }

  function abrirPlacar() {
    renderPlacarDialog();
    el.msgNomePlacar.textContent = '';
    if (typeof el.dialogoPlacar.showModal === 'function') {
      if (!el.dialogoPlacar.open) { el.dialogoPlacar.showModal(); }
    } else {
      el.dialogoPlacar.setAttribute('open', '');
    }
  }

  function fecharPlacar() {
    if (typeof el.dialogoPlacar.close === 'function') { el.dialogoPlacar.close(); }
    else { el.dialogoPlacar.removeAttribute('open'); }
  }

  /** Liga um campo de nome + botão "Adicionar" (usado na configuração e na janela). */
  function ligarCampoNome(input, botao, mensagem) {
    function enviar() {
      mensagem.textContent = '';
      var resultado = adicionarJogador(input.value);
      if (resultado === 'repetido') {
        mensagem.textContent = 'Esse nome já está na lista.';
      } else if (resultado === 'cheio') {
        mensagem.textContent = 'Limite de ' + MAX_JOGADORES + ' participantes.';
      } else if (resultado === 'ok') {
        input.value = '';
        aposMudancaJogadores();
      }
      input.focus();
    }
    botao.addEventListener('click', enviar);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); enviar(); }
    });
  }

  /* ----- Marcação: quem acertou a música ----- */

  function descricaoEstadoMusica(v) {
    if (v === 1) { return 'Música +' + pontosDoEstado(1); }
    if (v === 2) { return 'Música + artista +' + pontosDoEstado(2); }
    return '—';
  }

  function criarChipMusica(jogador, musica) {
    var b = criar('button', 'chip-jogador');
    b.type = 'button';
    var badge = criar('span', 'chip-badge');
    b.appendChild(criar('span', 'chip-nome', jogador.nome));
    b.appendChild(badge);

    function atualizar() {
      var v = registro(jogador.id).musicas[musica.id] || 0;
      b.dataset.estado = String(v);
      badge.textContent = descricaoEstadoMusica(v);
      b.setAttribute('aria-label', jogador.nome + ': ' + (v === 0 ? 'sem pontos' : descricaoEstadoMusica(v)) +
        '. Toque para alterar.');
    }
    b.addEventListener('click', function () {
      ciclarMusica(jogador.id, musica.id);
      atualizar();
    });
    atualizar();
    return b;
  }

  function renderMarcacaoMusica() {
    var cont = el.respostaPontuacao;
    cont.textContent = '';
    if (!placar.jogadores.length) { cont.hidden = true; return; }

    var musica = estado.musicas[estado.indice];
    if (!musica) { cont.hidden = true; return; }
    cont.hidden = false;

    cont.appendChild(criar('p', 'marcacao-titulo', 'Quem acertou?'));
    cont.appendChild(criar('p', 'marcacao-legenda',
      'Toque no nome: 1 toque = música (+' + pontosDoEstado(1) + ') · 2 toques = música e artista (+' +
      pontosDoEstado(2) + ') · 3 toques = limpar'));

    var grade = criar('div', 'grade-jogadores');
    placar.jogadores.forEach(function (j) { grade.appendChild(criarChipMusica(j, musica)); });
    cont.appendChild(grade);
  }

  /* ----- Marcação: pergunta bônus e desafio final ----- */

  function criarChipBonus(jogador, pontos) {
    var b = criar('button', 'chip-jogador');
    b.type = 'button';
    var badge = criar('span', 'chip-badge');
    b.appendChild(criar('span', 'chip-nome', jogador.nome));
    b.appendChild(badge);

    function atualizar() {
      var v = registro(jogador.id).bonus === 1 ? 2 : 0; // reaproveita as cores do estado "2"
      b.dataset.estado = String(v);
      badge.textContent = v ? '+' + pontos : '—';
      b.setAttribute('aria-label', jogador.nome + ': ' + (v ? 'acertou, +' + pontos : 'sem pontos') +
        '. Toque para alterar.');
    }
    b.addEventListener('click', function () {
      alternarBonus(jogador.id);
      atualizar();
    });
    atualizar();
    return b;
  }

  function criarStepper(jogador, maximo, pontosPorAcerto) {
    var linha = criar('div', 'stepper');
    linha.appendChild(criar('span', 'chip-nome', jogador.nome));

    var ctl = criar('div', 'stepper-ctl');
    var menos = criar('button', 'btn-mini', '−');
    menos.type = 'button';
    menos.setAttribute('aria-label', 'Menos um acerto para ' + jogador.nome);
    var valor = criar('span', 'stepper-valor');
    valor.setAttribute('aria-live', 'polite');
    var mais = criar('button', 'btn-mini', '+');
    mais.type = 'button';
    mais.setAttribute('aria-label', 'Mais um acerto para ' + jogador.nome);
    ctl.appendChild(menos);
    ctl.appendChild(valor);
    ctl.appendChild(mais);
    linha.appendChild(ctl);

    var pts = criar('span', 'chip-badge');
    linha.appendChild(pts);

    function atualizar() {
      var n = Math.min(registro(jogador.id).desafio, maximo);
      valor.textContent = n + ' de ' + maximo;
      pts.textContent = '+' + (n * pontosPorAcerto);
      menos.disabled = n <= 0;
      mais.disabled = n >= maximo;
    }
    menos.addEventListener('click', function () { ajustarDesafio(jogador.id, -1, maximo); atualizar(); });
    mais.addEventListener('click', function () { ajustarDesafio(jogador.id, +1, maximo); atualizar(); });
    atualizar();
    return linha;
  }

  function renderMarcacaoEtapa() {
    var cont = el.revelacaoPontuacao;
    cont.textContent = '';
    if (!placar.jogadores.length || !estado.etapas.length) { cont.hidden = true; return; }

    var etapa = etapaAtual();
    var cfg = etapa.cfg;
    cont.hidden = false;

    if (etapa.nome === 'bonus') {
      var pontosBonus = typeof cfg.pontos === 'number' ? cfg.pontos : 0;
      cont.appendChild(criar('p', 'marcacao-titulo', 'Quem acertou?'));
      cont.appendChild(criar('p', 'marcacao-legenda',
        'Toque em quem acertou a pergunta bônus (+' + pontosBonus + ').'));
      var grade = criar('div', 'grade-jogadores');
      placar.jogadores.forEach(function (j) { grade.appendChild(criarChipBonus(j, pontosBonus)); });
      cont.appendChild(grade);
    } else {
      var maximo = estado.musicas.filter(function (m) { return m.original; }).length;
      var porAcerto = typeof cfg.pontosPorAcerto === 'number' ? cfg.pontosPorAcerto : 0;
      cont.appendChild(criar('p', 'marcacao-titulo', 'Quantos acertos cada um teve?'));
      cont.appendChild(criar('p', 'marcacao-legenda',
        'Use + e − para ajustar (' + textoPontos(porAcerto) + ' por acerto).'));
      var steppers = criar('div', 'grade-steppers');
      placar.jogadores.forEach(function (j) { steppers.appendChild(criarStepper(j, maximo, porAcerto)); });
      cont.appendChild(steppers);
    }
  }

  /* ----- Copiar resultado ----- */

  function textoResultado() {
    var linhas = ['🏆 Qual é a Música? — Resultado'];
    ranking().forEach(function (item) {
      linhas.push(rotuloPosicao(item) + ' ' + item.jogador.nome + ' — ' + textoPontos(item.t.total));
    });
    return linhas.join('\n');
  }

  /** Cópia por textarea temporário (para navegadores sem a API de área de transferência). */
  function copiarPorTextarea(texto) {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copiarResultado() {
    var texto = textoResultado();
    function sucesso() { el.copiarStatus.textContent = 'Resultado copiado. É só colar no chat.'; }
    function falha() { el.copiarStatus.textContent = 'Não consegui copiar automaticamente. Copie o ranking da tela.'; }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(sucesso, function () {
        if (copiarPorTextarea(texto)) { sucesso(); } else { falha(); }
      });
    } else if (copiarPorTextarea(texto)) {
      sucesso();
    } else {
      falha();
    }
  }

  /* ==========================================================
     Configuração e regras
     ========================================================== */

  /** Abre a tela de configuração (é a primeira tela do jogo). */
  function abrirConfiguracao() {
    var total = LISTA_MUSICAS.length;
    el.inputQuantidade.max = total;
    el.inputQuantidade.value = total;
    el.textoMaximo.textContent = 'de 1 a ' + total;
    el.msgNome.textContent = '';
    renderChipsConfig();
    mostrarTela('config');
  }

  /** Guarda a configuração (quantidade de músicas) e mostra a tela inicial. */
  function confirmarConfiguracao() {
    var total = LISTA_MUSICAS.length;
    var quantidade = parseInt(el.inputQuantidade.value, 10);
    if (isNaN(quantidade) || quantidade < 1) { quantidade = 1; }
    if (quantidade > total) { quantidade = total; }

    estado.musicas = LISTA_MUSICAS.slice(0, quantidade); // sem embaralhar
    estado.indice = 0;
    atualizarBotoesPlacar();

    mostrarTela('inicio');
  }

  /** Botão "Iniciar" da tela inicial: abre as regras (ou vai direto à 1ª música). */
  function iniciarJogo() {
    if (!estado.musicas.length) { abrirConfiguracao(); return; } // segurança
    estado.indice = 0;
    if (CFG.regras && CFG.regras.length) {
      abrirRegras();
    } else {
      iniciarRodada();
    }
  }

  /** Mostra a tela de regras com os textos de JOGO.regras. */
  function abrirRegras() {
    el.listaRegras.textContent = '';
    CFG.regras.forEach(function (texto) {
      var li = document.createElement('li');
      li.textContent = texto;
      el.listaRegras.appendChild(li);
    });
    mostrarTela('regras');
  }

  /* ==========================================================
     Rodadas
     ========================================================== */

  /** Há etapas finais (bônus e/ou desafio)? Monta a lista na ordem certa. */
  function montarEtapas() {
    var etapas = [];
    if (CFG.bonus) { etapas.push('bonus'); }
    if (CFG.desafio && estado.musicas.some(function (m) { return m.original; })) {
      etapas.push('desafio');
    }
    return etapas;
  }

  /** Prepara a tela da rodada atual e busca a prévia. */
  function iniciarRodada() {
    var total = estado.musicas.length;
    var musica = estado.musicas[estado.indice];
    var rodadaId = ++estado.rodadaId;

    painel = paineis.rodada;
    pararAudio();
    audio.removeAttribute('src');
    estado.jaTocou = false;
    estado.pronta = false;
    estado.infoAtual = null;

    // Indicador "Música X de Y" e barra de progresso
    el.indicador.textContent = 'Música ' + (estado.indice + 1) + ' de ' + total;
    el.progressoBarra.style.width = (estado.indice / total * 100) + '%';

    // Estado inicial dos botões e mensagens
    el.btnPlay.hidden = false;
    el.btnPlay.disabled = true;
    el.btnReplay.hidden = true;
    el.btnReplay.disabled = false;
    el.erro.hidden = true;
    paineis.rodada.status.textContent = 'Buscando a prévia…';

    mostrarTela('rodada');

    resolverMusica(musica).then(function (info) {
      if (rodadaId !== estado.rodadaId) { return; } // o jogo já seguiu adiante
      estado.infoAtual = info;
      audio.src = info.previewUrl;
      audio.load();
      estado.pronta = true;
      el.btnPlay.disabled = false;
      paineis.rodada.status.textContent = 'Pronto para tocar';
    }).catch(function (erro) {
      if (rodadaId !== estado.rodadaId) { return; }
      paineis.rodada.status.textContent = 'Prévia indisponível';
      if (erro && erro.message === 'sem-previa') {
        mostrarErro(el.erro, 'Não encontrei uma prévia dessa música no iTunes. Use "Pular" ou informe o itunesId ou a previewUrl em songs.js.');
      } else {
        mostrarErro(el.erro, 'Não consegui falar com o iTunes. Verifique a conexão e use "Pular" ou recarregue a página.');
      }
    });

    // Já deixa a próxima música buscada em segundo plano
    var proxima = estado.musicas[estado.indice + 1];
    if (proxima) { resolverMusica(proxima).catch(function () { /* tenta de novo na vez dela */ }); }
  }

  /** Clique em "Tocar" ou "Tocar novamente". */
  function tocarRodada() {
    if (!estado.pronta) { return; }
    estado.jaTocou = true;
    // Depois do primeiro play, troca o botão grande por "Tocar novamente"
    el.btnPlay.hidden = true;
    el.btnReplay.hidden = false;
    tocarDoInicio(el.erro);
  }

  /** Mostra a resposta da música atual. */
  function revelarResposta() {
    pararAudio();

    var total = estado.musicas.length;
    var musica = estado.musicas[estado.indice];

    el.indicadorResposta.textContent = 'Música ' + (estado.indice + 1) + ' de ' + total;
    el.progressoBarraResposta.style.width = ((estado.indice + 1) / total * 100) + '%';

    // textContent evita problemas com caracteres especiais nos textos
    el.respostaTitulo.textContent = musica.title;
    el.respostaArtista.textContent = musica.artist;

    // Imagem: a do songs.js ou, se vazia, a capa encontrada no iTunes
    var imagem = musica.imageUrl || (estado.infoAtual && estado.infoAtual.imagem) || '';
    el.capaCaixa.hidden = !imagem;
    el.respostaGrid.classList.toggle('sem-capa', !imagem);
    if (imagem) {
      el.respostaImagem.alt = musica.answer || (musica.title + ' - ' + musica.artist);
      el.respostaImagem.onerror = function () {
        el.capaCaixa.hidden = true;
        el.respostaGrid.classList.add('sem-capa');
      };
      el.respostaImagem.src = imagem;
    }

    // Na última música, o botão leva às etapas finais (ou ao fim do jogo)
    var ehUltima = estado.indice + 1 >= total;
    if (ehUltima) {
      el.btnProxima.textContent = montarEtapas().length ? 'Continuar' : 'Finalizar';
    } else {
      el.btnProxima.textContent = 'Próxima música';
    }

    renderMarcacaoMusica();
    mostrarTela('resposta');
  }

  /** Vai para a próxima música ou, depois da última, para as etapas finais. */
  function proximaMusica() {
    pararAudio();
    if (estado.indice + 1 >= estado.musicas.length) {
      estado.rodadaId++; // invalida buscas pendentes
      estado.etapas = montarEtapas();
      estado.etapaIndice = 0;
      if (estado.etapas.length) {
        mostrarPergunta();
      } else {
        mostrarFim();
      }
    } else {
      estado.indice++;
      iniciarRodada();
    }
  }

  /* ==========================================================
     Pergunta bônus e desafio final
     ========================================================== */

  /** Preenche uma lista numerada com itens { titulo, artista }. */
  function preencherLista(ol, itens) {
    ol.textContent = '';
    itens.forEach(function (item) {
      var li = document.createElement('li');
      var bloco = criar('span', 'li-texto');
      bloco.appendChild(criar('span', 'li-titulo', item.titulo));
      if (item.artista) { bloco.appendChild(criar('span', 'li-artista', item.artista)); }
      li.appendChild(bloco);
      ol.appendChild(li);
    });
    ol.hidden = itens.length === 0;
  }

  /** Configuração (JOGO.bonus ou JOGO.desafio) da etapa atual. */
  function etapaAtual() {
    var nome = estado.etapas[estado.etapaIndice];
    return { nome: nome, cfg: CFG[nome] };
  }

  /** Tela da pergunta (bônus ou desafio). */
  function mostrarPergunta() {
    var etapa = etapaAtual();
    var cfg = etapa.cfg;
    var ehBonus = etapa.nome === 'bonus';

    el.perguntaRotulo.textContent = cfg.rotulo || (ehBonus ? 'Pergunta bônus' : 'Desafio final');
    el.perguntaTexto.textContent = cfg.pergunta || '';

    // Selo de pontos
    var pontos = ehBonus ? cfg.pontos : cfg.pontosPorAcerto;
    if (typeof pontos === 'number') {
      el.perguntaSelo.textContent = ehBonus ? 'Vale ' + textoPontos(pontos)
                                            : textoPontos(pontos) + ' por acerto';
      el.perguntaSelo.hidden = false;
    } else {
      el.perguntaSelo.hidden = true;
    }

    // Desafio: lista as músicas tocadas, para ninguém depender da memória
    if (!ehBonus && cfg.mostrarMusicasNaPergunta !== false) {
      preencherLista(el.perguntaLista, estado.musicas
        .filter(function (m) { return m.original; })
        .map(function (m) { return { titulo: m.title, artista: m.artist }; }));
    } else {
      preencherLista(el.perguntaLista, []);
    }

    mostrarTela('pergunta');
  }

  /** Tela da revelação (bônus ou desafio). */
  function mostrarRevelacao() {
    var etapa = etapaAtual();
    var cfg = etapa.cfg;
    var ehBonus = etapa.nome === 'bonus';

    el.revelacaoRotulo.textContent = cfg.rotulo || (ehBonus ? 'Pergunta bônus' : 'Desafio final');
    el.revelacaoPergunta.textContent = cfg.pergunta || '';

    // Selo de pontos ganhos
    var pontos = ehBonus ? cfg.pontos : cfg.pontosPorAcerto;
    if (typeof pontos === 'number') {
      el.revelacaoSelo.textContent = '+' + textoPontos(pontos) + (ehBonus ? '' : ' por acerto');
      el.revelacaoSelo.hidden = false;
    } else {
      el.revelacaoSelo.hidden = true;
    }

    // Resposta em texto (usada no bônus; opcional no desafio)
    var resposta = cfg.resposta || '';
    el.revelacaoTexto.textContent = resposta;
    el.revelacaoTexto.hidden = !resposta;

    // Desafio: só título e artista de cada música original
    if (!ehBonus) {
      preencherLista(el.revelacaoLista, estado.musicas
        .filter(function (m) { return m.original; })
        .map(function (m) { return { titulo: m.original.title, artista: m.original.artist }; }));
    } else {
      preencherLista(el.revelacaoLista, []);
    }

    var ehUltima = estado.etapaIndice + 1 >= estado.etapas.length;
    el.btnContinuarExtra.textContent = ehUltima ? 'Finalizar' : 'Continuar';

    renderMarcacaoEtapa();
    mostrarTela('revelacao');
  }

  /** Depois de uma revelação: próxima etapa ou fim do jogo. */
  function continuarEtapas() {
    estado.etapaIndice++;
    if (estado.etapaIndice < estado.etapas.length) {
      mostrarPergunta();
    } else {
      mostrarFim();
    }
  }

  /* ==========================================================
     Fim do jogo
     ========================================================== */

  function mostrarFim() {
    var n = estado.musicas.length;
    el.fimResumo.textContent = 'Você ouviu ' + n + (n === 1 ? ' música.' : ' músicas.');

    // Ranking final (só aparece se houver participantes)
    var temParticipantes = placar.jogadores.length > 0;
    el.fimRanking.hidden = !temParticipantes;
    el.btnCopiar.hidden = !temParticipantes;
    el.copiarStatus.textContent = '';
    if (temParticipantes) { renderRanking(el.fimRanking, false); }

    mostrarTela('fim');
  }

  /** Volta para a tela inicial. */
  function voltarAoInicio() {
    pararAudio();
    estado.rodadaId++;  // invalida buscas pendentes da rodada
    testeToken++;       // invalida buscas pendentes do teste
    mostrarTela('inicio');
  }

  /* ==========================================================
     Eventos dos botões
     ========================================================== */
  $('btn-iniciar').addEventListener('click', iniciarJogo);
  $('btn-testar-som').addEventListener('click', abrirTeste);

  // Teste de som
  el.btnTesteTocar.addEventListener('click', tocarTeste);
  $('btn-teste-outra').addEventListener('click', sortearMusicaTeste);
  $('btn-teste-voltar').addEventListener('click', voltarAoInicio);

  // Configuração e regras
  $('btn-comecar').addEventListener('click', confirmarConfiguracao);
  $('btn-regras-voltar').addEventListener('click', function () { mostrarTela('inicio'); });
  $('btn-regras-comecar').addEventListener('click', iniciarRodada);

  // Participantes e placar
  ligarCampoNome(el.inputNome, el.btnAddNome, el.msgNome);
  ligarCampoNome(el.inputNomePlacar, el.btnAddNomePlacar, el.msgNomePlacar);
  el.btnZerar.addEventListener('click', function () {
    zerarPontos();
    renderChipsConfig();
  });
  Array.prototype.forEach.call(document.querySelectorAll('.btn-placar'), function (b) {
    b.addEventListener('click', abrirPlacar);
  });
  el.btnFecharPlacar.addEventListener('click', fecharPlacar);
  // Clicar fora da janela (no fundo escuro) também fecha
  el.dialogoPlacar.addEventListener('click', function (ev) {
    if (ev.target === el.dialogoPlacar) { fecharPlacar(); }
  });

  // Rodada e resposta
  el.btnPlay.addEventListener('click', tocarRodada);
  el.btnReplay.addEventListener('click', tocarRodada);
  $('btn-revelar').addEventListener('click', revelarResposta);
  $('btn-pular').addEventListener('click', proximaMusica);
  el.btnProxima.addEventListener('click', proximaMusica);

  // Pergunta bônus e desafio final
  $('btn-revelar-extra').addEventListener('click', mostrarRevelacao);
  el.btnContinuarExtra.addEventListener('click', continuarEtapas);

  // Fim
  el.btnCopiar.addEventListener('click', copiarResultado);
  $('btn-jogar-novamente').addEventListener('click', function () {
    zerarPontos();      // novo jogo começa com o placar zerado (os nomes ficam)
    voltarAoInicio();
  });

  /* ==========================================================
     Inicialização
     ========================================================== */
  if (!LISTA_MUSICAS.length) {
    // songs.js ausente ou vazio: avisa em vez de quebrar
    $('btn-iniciar').disabled = true;
    document.querySelector('#tela-inicio .subtitulo').textContent =
      'Nenhuma música encontrada. Adicione músicas em songs.js.';
  }

  atualizarBotoesPlacar();
  if (LISTA_MUSICAS.length) {
    abrirConfiguracao();   // primeira tela: configurar o jogo
  } else {
    mostrarTela('inicio'); // sem músicas: mostra o aviso da tela inicial
  }
})();
