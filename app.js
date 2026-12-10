/* ==========================================================
   app.js — Lógica do jogo "Qual é a Música?"

   Fluxo: início → configuração → rodada → resposta → (próxima
   rodada ...) → fim. A navegação só avança por clique.

   As músicas tocam NA ORDEM de songs.js.
   O áudio vem das prévias oficiais do iTunes (cerca de 30s),
   tocadas do início ao fim, sem corte nem ponto de partida.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Configurações ---------- */
  var PAIS_ITUNES = 'br';       // loja do iTunes usada na busca (br, us, pt...)
  var TEMPO_LIMITE_BUSCA = 8000; // ms de espera pela resposta do iTunes

  /* ---------- Estado ---------- */
  var estado = {
    musicas: [],       // músicas desta partida (na ordem do songs.js)
    indice: 0,         // posição da música atual
    jaTocou: false,    // já tocou nesta rodada? (mostra "Tocar novamente")
    pronta: false,     // prévia carregada e pronta para tocar
    rodadaId: 0,       // identifica a rodada atual (evita respostas atrasadas)
    infoAtual: null    // { previewUrl, imagem } da rodada atual
  };

  var cacheMusicas = {}; // id da música -> Promise com { previewUrl, imagem }

  /* ---------- Atalhos para elementos ---------- */
  function $(id) { return document.getElementById(id); }

  var audio = $('audio');

  var telas = {
    inicio: $('tela-inicio'),
    config: $('tela-config'),
    rodada: $('tela-rodada'),
    resposta: $('tela-resposta'),
    fim: $('tela-fim')
  };

  var el = {
    inputQuantidade: $('input-quantidade'),
    textoMaximo: $('texto-maximo'),
    indicador: $('indicador'),
    indicadorResposta: $('indicador-resposta'),
    progressoBarra: $('progresso-barra'),
    progressoBarraResposta: $('progresso-barra-resposta'),
    disco: $('disco'),
    barraTempo: $('barra-tempo-preench'),
    status: $('status-tempo'),
    btnPlay: $('btn-play'),
    btnReplay: $('btn-replay'),
    erro: $('erro-audio'),
    capaCaixa: $('capa-caixa'),
    respostaGrid: document.querySelector('.resposta-grid'),
    respostaImagem: $('resposta-imagem'),
    respostaTitulo: $('resposta-titulo'),
    respostaArtista: $('resposta-artista'),
    btnProxima: $('btn-proxima'),
    fimResumo: $('fim-resumo')
  };

  /* ==========================================================
     Utilitários
     ========================================================== */

  /** Mostra uma tela e esconde as outras. */
  function mostrarTela(nome) {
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

  /** Mostra uma mensagem de erro na rodada. */
  function mostrarErro(texto) {
    el.erro.textContent = texto;
    el.erro.hidden = false;
  }

  /** Minúsculas e sem acentos, para comparar textos. */
  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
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
        rejeitar(new Error('tempo-esgotado'));
      }, TEMPO_LIMITE_BUSCA);

      function limpar() {
        clearTimeout(timer);
        delete window[nome];
        if (script.parentNode) { script.parentNode.removeChild(script); }
      }

      window[nome] = function (dados) { limpar(); resolver(dados); };
      script.onerror = function () { limpar(); rejeitar(new Error('rede')); };
      script.src = url + (url.indexOf('?') > -1 ? '&' : '?') + 'callback=' + nome;
      document.head.appendChild(script);
    });
  }

  /** Escolhe, entre os resultados do iTunes, o que mais combina com a música. */
  function escolherResultado(resultados, musica) {
    var tituloBusca = normalizar(musica.title);
    // Usa só o primeiro artista (ex.: "Luis Fonsi ft. Daddy Yankee" → "Luis Fonsi")
    var artistaBusca = normalizar(musica.artist.split(/\s+(?:ft\.?|feat\.?|&|x)\s+|,/i)[0]).trim();
    var palavrasRuins = ['live', 'ao vivo', 'karaoke', 'tribute', 'cover', 'instrumental', 'remix', 'version'];

    var melhor = null;
    var melhorPontos = -Infinity;

    resultados.forEach(function (r) {
      if (!r.previewUrl) { return; } // sem prévia, não serve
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

  /**
   * Descobre a prévia e a imagem de uma música.
   * Prioridade: previewUrl direto > itunesId > busca por título + artista.
   * O resultado fica em cache para não repetir a busca.
   */
  function resolverMusica(musica) {
    if (cacheMusicas[musica.id]) { return cacheMusicas[musica.id]; }

    var promessa = Promise.resolve().then(function () {
      // 1) Endereço de áudio informado manualmente
      if (musica.previewUrl) {
        return { previewUrl: musica.previewUrl, imagem: musica.imageUrl || '' };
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
        var resultado = escolherResultado(dados.results || [], musica);
        if (!resultado) { throw new Error('sem-previa'); }
        // A capa vem em 100x100; trocamos o tamanho para 600x600
        var capaItunes = (resultado.artworkUrl100 || '').replace('100x100', '600x600');
        return {
          previewUrl: resultado.previewUrl,
          imagem: musica.imageUrl || capaItunes
        };
      });
    });

    cacheMusicas[musica.id] = promessa;
    // Se falhar, não guarda no cache (permite tentar de novo depois)
    promessa.catch(function () { delete cacheMusicas[musica.id]; });
    return promessa;
  }

  /* ==========================================================
     Reprodução da prévia
     ========================================================== */

  /** Para o áudio e zera a interface do player. */
  function pararAudio() {
    audio.pause();
    el.disco.classList.remove('tocando');
    el.barraTempo.style.width = '0%';
  }

  /** Clique em "Tocar" ou "Tocar novamente": toca a prévia do começo. */
  function tocar() {
    if (!estado.pronta) { return; }
    el.erro.hidden = true;

    estado.jaTocou = true;
    // Depois do primeiro play, troca o botão grande por "Tocar novamente"
    el.btnPlay.hidden = true;
    el.btnReplay.hidden = false;

    audio.currentTime = 0;
    var tentativa = audio.play();
    if (tentativa && tentativa.catch) {
      tentativa.catch(function () {
        mostrarErro('O navegador não deixou tocar o áudio. Clique em "Tocar novamente".');
      });
    }
  }

  // O áudio realmente começou a tocar
  audio.addEventListener('playing', function () {
    el.disco.classList.add('tocando');
  });

  // Atualiza a barra de tempo e o texto enquanto toca
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) { return; }
    var restante = Math.max(0, Math.ceil(audio.duration - audio.currentTime));
    el.barraTempo.style.width = (audio.currentTime / audio.duration * 100) + '%';
    el.status.textContent = 'Tocando… ' + restante + 's';
  });

  // A prévia terminou sozinha
  audio.addEventListener('ended', function () {
    el.disco.classList.remove('tocando');
    el.barraTempo.style.width = '100%';
    el.status.textContent = 'Prévia encerrada. Toque de novo ou revele a resposta.';
  });

  // Erro ao carregar ou tocar o arquivo de áudio
  audio.addEventListener('error', function () {
    if (!audio.getAttribute('src')) { return; }
    estado.pronta = false;
    el.btnPlay.disabled = true;
    el.btnReplay.disabled = true;
    el.status.textContent = 'Erro no áudio';
    mostrarErro('Não consegui carregar o áudio desta música. Use "Pular" ou ajuste a música em songs.js.');
  });

  /* ==========================================================
     Fluxo do jogo
     ========================================================== */

  /** Abre a tela de configuração. */
  function abrirConfiguracao() {
    var total = SONGS.length;
    el.inputQuantidade.max = total;
    el.inputQuantidade.value = total;
    el.textoMaximo.textContent = 'de 1 a ' + total;
    mostrarTela('config');
  }

  /** Começa o jogo com as primeiras N músicas, na ordem do arquivo. */
  function comecarJogo() {
    var total = SONGS.length;
    var quantidade = parseInt(el.inputQuantidade.value, 10);
    if (isNaN(quantidade) || quantidade < 1) { quantidade = 1; }
    if (quantidade > total) { quantidade = total; }

    estado.musicas = SONGS.slice(0, quantidade); // sem embaralhar
    estado.indice = 0;

    iniciarRodada();
  }

  /** Prepara a tela da rodada atual e busca a prévia. */
  function iniciarRodada() {
    var total = estado.musicas.length;
    var musica = estado.musicas[estado.indice];
    var rodadaId = ++estado.rodadaId;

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
    el.status.textContent = 'Buscando a prévia…';

    mostrarTela('rodada');

    resolverMusica(musica).then(function (info) {
      if (rodadaId !== estado.rodadaId) { return; } // o jogo já seguiu adiante
      estado.infoAtual = info;
      audio.src = info.previewUrl;
      audio.load();
      estado.pronta = true;
      el.btnPlay.disabled = false;
      el.status.textContent = 'Pronto para tocar';
    }).catch(function (erro) {
      if (rodadaId !== estado.rodadaId) { return; }
      el.status.textContent = 'Prévia indisponível';
      if (erro && erro.message === 'sem-previa') {
        mostrarErro('Não encontrei uma prévia dessa música no iTunes. Use "Pular" ou informe o itunesId ou a previewUrl em songs.js.');
      } else {
        mostrarErro('Não consegui falar com o iTunes. Verifique a conexão e use "Pular" ou recarregue a página.');
      }
    });

    // Já deixa a próxima música buscada em segundo plano
    var proxima = estado.musicas[estado.indice + 1];
    if (proxima) { resolverMusica(proxima).catch(function () { /* tenta de novo na vez dela */ }); }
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

    var ehUltima = estado.indice + 1 >= total;
    el.btnProxima.textContent = ehUltima ? 'Finalizar' : 'Próxima música';

    mostrarTela('resposta');
  }

  /** Vai para a próxima música ou para a tela final. */
  function proximaMusica() {
    pararAudio();
    if (estado.indice + 1 >= estado.musicas.length) {
      var n = estado.musicas.length;
      estado.rodadaId++; // invalida buscas pendentes
      el.fimResumo.textContent = 'Você ouviu ' + n + (n === 1 ? ' música.' : ' músicas.');
      mostrarTela('fim');
    } else {
      estado.indice++;
      iniciarRodada();
    }
  }

  /** Volta para a tela inicial. */
  function voltarAoInicio() {
    pararAudio();
    estado.rodadaId++;
    mostrarTela('inicio');
  }

  /* ==========================================================
     Eventos dos botões
     ========================================================== */
  $('btn-iniciar').addEventListener('click', abrirConfiguracao);
  $('btn-config-voltar').addEventListener('click', voltarAoInicio);
  $('btn-comecar').addEventListener('click', comecarJogo);

  el.btnPlay.addEventListener('click', tocar);
  el.btnReplay.addEventListener('click', tocar);

  $('btn-revelar').addEventListener('click', revelarResposta);
  $('btn-pular').addEventListener('click', proximaMusica);
  el.btnProxima.addEventListener('click', proximaMusica);
  $('btn-jogar-novamente').addEventListener('click', voltarAoInicio);

  /* ==========================================================
     Inicialização
     ========================================================== */
  if (typeof SONGS === 'undefined' || !SONGS.length) {
    // songs.js ausente ou vazio: avisa em vez de quebrar
    $('btn-iniciar').disabled = true;
    document.querySelector('#tela-inicio .subtitulo').textContent =
      'Nenhuma música encontrada. Adicione músicas em songs.js.';
  }

  mostrarTela('inicio');
})();
