/* ==========================================================
   app.js — Lógica do jogo "Qual é a Música?"

   Fluxo: início → configuração → rodada → resposta → (próxima
   rodada ... ) → fim. A navegação só avança por clique.

   O áudio vem do player oficial do YouTube (IFrame Player API).
   Nada é baixado nem extraído: o player fica visível na tela.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Configurações do jogo ---------- */
  var DURACAO_SEGUNDOS = 15;   // tempo que cada trecho toca antes de pausar
  var SALTO_INICIO = 5;        // botões −5 / +5 do ponto de início
  var ESPERA_FALLBACK_MS = 3000; // se o play não começar, tenta de novo

  /* ---------- Estado ---------- */
  var estado = {
    musicas: [],          // músicas sorteadas para esta partida
    indice: 0,            // posição da música atual
    usarCortina: true,    // cobrir o vídeo durante a pergunta?
    jaTocou: false,       // já tocou nesta rodada? (mostra "Tocar novamente")
    inicioAtual: 0,       // segundo de início escolhido para a rodada
    aguardandoPlay: false,// clicou em tocar e espera o YouTube começar
    tocando: false,       // o trecho de 15s está em andamento
    temporizador: null,   // setTimeout que pausa o vídeo
    intervalo: null,      // setInterval do contador regressivo
    fallback: null        // setTimeout de segurança
  };

  var player = null;         // objeto YT.Player
  var playerPronto = false;  // true quando o player carregou
  var rodadaPendente = false;// rodada começou antes de o player ficar pronto

  /* ---------- Atalhos para elementos ---------- */
  function $(id) { return document.getElementById(id); }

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
    checkCortina: $('check-cortina'),
    indicador: $('indicador'),
    indicadorResposta: $('indicador-resposta'),
    progressoBarra: $('progresso-barra'),
    progressoBarraResposta: $('progresso-barra-resposta'),
    disco: $('disco'),
    barraTempo: $('barra-tempo-preench'),
    status: $('status-tempo'),
    btnPlay: $('btn-play'),
    btnReplay: $('btn-replay'),
    playerCaixa: $('player-caixa'),
    inputInicio: $('input-inicio'),
    inicioFormatado: $('inicio-formatado'),
    erro: $('erro-player'),
    respostaImagem: $('resposta-imagem'),
    respostaTitulo: $('resposta-titulo'),
    respostaArtista: $('resposta-artista'),
    btnProxima: $('btn-proxima'),
    fimResumo: $('fim-resumo')
  };

  // Deixa o CSS saber a duração real da barra de tempo
  document.documentElement.style.setProperty('--duracao', DURACAO_SEGUNDOS + 's');

  /* ==========================================================
     Utilitários
     ========================================================== */

  /** Embaralha uma cópia do array (Fisher-Yates). */
  function embaralhar(lista) {
    var copia = lista.slice();
    for (var i = copia.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copia[i];
      copia[i] = copia[j];
      copia[j] = tmp;
    }
    return copia;
  }

  /** Converte segundos em "m:ss". */
  function formatarTempo(segundos) {
    var m = Math.floor(segundos / 60);
    var s = segundos % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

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

  /* ==========================================================
     YouTube IFrame Player API
     ========================================================== */

  /** Carrega o script oficial da API do YouTube. */
  function carregarApiYouTube() {
    var script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = function () {
      el.status.textContent = 'Não foi possível carregar o YouTube. Verifique sua conexão.';
    };
    document.head.appendChild(script);
  }

  // A API do YouTube chama esta função global quando termina de carregar
  window.onYouTubeIframeAPIReady = function () {
    var opcoes = {
      width: '100%',
      height: '100%',
      playerVars: {
        playsinline: 1,        // toca dentro da página no celular
        rel: 0,                // sem vídeos relacionados de outros canais
        modestbranding: 1,
        iv_load_policy: 3,     // sem anotações
        fs: 0                  // sem tela cheia (o jogo já é tela cheia)
      },
      events: {
        onReady: aoPlayerPronto,
        onStateChange: aoMudarEstado,
        onError: aoOcorrerErro
      }
    };
    // O parâmetro "origin" só é válido em http(s)
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      opcoes.playerVars.origin = location.origin;
    }
    player = new YT.Player('player-yt', opcoes);
  };

  /** O player terminou de carregar. */
  function aoPlayerPronto() {
    playerPronto = true;
    if (rodadaPendente) {
      rodadaPendente = false;
      prepararVideoDaRodada();
    }
  }

  /** Reage às mudanças de estado do player (tocando, pausado...). */
  function aoMudarEstado(evento) {
    var E = YT.PlayerState;
    if (evento.data === E.PLAYING && estado.aguardandoPlay) {
      // O áudio realmente começou: agora sim contamos os 15 segundos
      iniciarContagem();
    } else if ((evento.data === E.PAUSED || evento.data === E.ENDED) && estado.tocando) {
      // Alguém pausou pelo controle do próprio YouTube
      finalizarTrecho();
    }
  }

  /** Erros do player (vídeo removido, embed bloqueado etc.). */
  function aoOcorrerErro(evento) {
    pararTudo(false);
    mostrarErro(
      'Este vídeo não pôde ser reproduzido (código ' + evento.data + '). ' +
      'Use "Pular" ou troque o youtubeId dessa música em songs.js.'
    );
    el.status.textContent = 'Erro no vídeo';
  }

  /** Deixa o vídeo da rodada atual pronto (sem tocar). */
  function prepararVideoDaRodada() {
    var musica = estado.musicas[estado.indice];
    player.cueVideoById({
      videoId: musica.youtubeId,
      startSeconds: estado.inicioAtual
    });
    habilitarBotoesPlay(true);
    el.status.textContent = 'Pronto para tocar';
  }

  /* ==========================================================
     Reprodução do trecho de 15 segundos
     ========================================================== */

  /** Habilita ou desabilita os botões de tocar. */
  function habilitarBotoesPlay(habilitado) {
    el.btnPlay.disabled = !habilitado;
    el.btnReplay.disabled = !habilitado;
  }

  /** Cancela todos os timers pendentes. */
  function limparTemporizadores() {
    clearTimeout(estado.temporizador);
    clearInterval(estado.intervalo);
    clearTimeout(estado.fallback);
    estado.temporizador = null;
    estado.intervalo = null;
    estado.fallback = null;
  }

  /** Reinicia a animação da barra de tempo. */
  function reiniciarBarra() {
    el.barraTempo.classList.remove('rodando');
    void el.barraTempo.offsetWidth; // força o navegador a reiniciar a animação
    el.barraTempo.classList.add('rodando');
  }

  /** Clique em "Tocar" ou "Tocar novamente". */
  function tocar() {
    if (!playerPronto) { return; }

    limparTemporizadores();
    el.erro.hidden = true;

    estado.jaTocou = true;
    estado.aguardandoPlay = true;
    estado.tocando = false;

    // Depois do primeiro play, troca o botão grande por "Tocar novamente"
    el.btnPlay.hidden = true;
    el.btnReplay.hidden = false;

    el.status.textContent = 'Carregando trecho…';

    // Vai até o ponto de início escolhido e toca
    player.seekTo(estado.inicioAtual, true);
    player.playVideo();

    // Segurança: se o YouTube não começar em alguns segundos, recarrega o vídeo
    estado.fallback = setTimeout(function () {
      if (estado.aguardandoPlay) {
        player.loadVideoById({
          videoId: estado.musicas[estado.indice].youtubeId,
          startSeconds: estado.inicioAtual
        });
      }
    }, ESPERA_FALLBACK_MS);
  }

  /** O áudio começou: liga o cronômetro de 15s e as animações. */
  function iniciarContagem() {
    limparTemporizadores();
    estado.aguardandoPlay = false;
    estado.tocando = true;

    el.disco.classList.add('tocando');
    reiniciarBarra();

    var fim = performance.now() + DURACAO_SEGUNDOS * 1000;
    function atualizarTexto() {
      var restante = Math.max(0, Math.ceil((fim - performance.now()) / 1000));
      el.status.textContent = 'Tocando… ' + restante + 's';
    }
    atualizarTexto();
    estado.intervalo = setInterval(atualizarTexto, 250);

    // Pausa automaticamente depois de 15 segundos
    estado.temporizador = setTimeout(function () {
      player.pauseVideo();
      finalizarTrecho();
    }, DURACAO_SEGUNDOS * 1000);
  }

  /** O trecho acabou (ou foi pausado): atualiza a interface. */
  function finalizarTrecho() {
    limparTemporizadores();
    estado.tocando = false;
    estado.aguardandoPlay = false;
    el.disco.classList.remove('tocando');
    el.status.textContent = 'Trecho encerrado. Toque de novo ou revele a resposta.';
  }

  /** Para tudo (opcionalmente pausando o vídeo). */
  function pararTudo(pausarPlayer) {
    limparTemporizadores();
    estado.aguardandoPlay = false;
    estado.tocando = false;
    el.disco.classList.remove('tocando');
    el.barraTempo.classList.remove('rodando');
    if (pausarPlayer && playerPronto) {
      try { player.pauseVideo(); } catch (e) { /* sem problema */ }
    }
  }

  /* ==========================================================
     Ponto de início da música
     ========================================================== */

  /** Define o segundo de início e atualiza os campos. */
  function definirInicio(segundos) {
    var valor = parseInt(segundos, 10);
    if (isNaN(valor) || valor < 0) { valor = 0; }
    estado.inicioAtual = valor;
    el.inputInicio.value = valor;
    el.inicioFormatado.textContent = formatarTempo(valor);
  }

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

  /** Sorteia as músicas e começa a primeira rodada. */
  function comecarJogo() {
    var total = SONGS.length;
    var quantidade = parseInt(el.inputQuantidade.value, 10);
    if (isNaN(quantidade) || quantidade < 1) { quantidade = 1; }
    if (quantidade > total) { quantidade = total; }

    estado.musicas = embaralhar(SONGS).slice(0, quantidade);
    estado.indice = 0;
    estado.usarCortina = el.checkCortina.checked;

    iniciarRodada();
  }

  /** Prepara a tela da rodada atual. */
  function iniciarRodada() {
    var total = estado.musicas.length;
    var musica = estado.musicas[estado.indice];

    pararTudo(true);
    estado.jaTocou = false;
    definirInicio(musica.startSeconds || 0);

    // Indicadores "Música X de Y" e barra de progresso
    el.indicador.textContent = 'Música ' + (estado.indice + 1) + ' de ' + total;
    el.progressoBarra.style.width = (estado.indice / total * 100) + '%';

    // Estado inicial dos botões e mensagens
    el.btnPlay.hidden = false;
    el.btnReplay.hidden = true;
    el.erro.hidden = true;
    el.playerCaixa.classList.toggle('sem-cortina', !estado.usarCortina);

    mostrarTela('rodada');

    if (playerPronto) {
      prepararVideoDaRodada();
    } else {
      // O player ainda está carregando: aguarda o onReady
      rodadaPendente = true;
      habilitarBotoesPlay(false);
      el.status.textContent = 'Carregando o player…';
    }
  }

  /** Mostra a resposta da música atual. */
  function revelarResposta() {
    pararTudo(true);

    var total = estado.musicas.length;
    var musica = estado.musicas[estado.indice];

    el.indicadorResposta.textContent = 'Música ' + (estado.indice + 1) + ' de ' + total;
    el.progressoBarraResposta.style.width = ((estado.indice + 1) / total * 100) + '%';

    // textContent evita problemas com caracteres especiais nos textos
    el.respostaTitulo.textContent = musica.title;
    el.respostaArtista.textContent = musica.artist;

    el.respostaImagem.hidden = false;
    el.respostaImagem.alt = musica.answer || (musica.title + ' - ' + musica.artist);
    el.respostaImagem.onerror = function () { el.respostaImagem.hidden = true; };
    el.respostaImagem.src = musica.imageUrl;

    var ehUltima = estado.indice + 1 >= total;
    el.btnProxima.textContent = ehUltima ? 'Finalizar' : 'Próxima música';

    mostrarTela('resposta');
  }

  /** Vai para a próxima música ou para a tela final. */
  function proximaMusica() {
    pararTudo(true);
    if (estado.indice + 1 >= estado.musicas.length) {
      var n = estado.musicas.length;
      el.fimResumo.textContent = 'Você ouviu ' + n + (n === 1 ? ' música.' : ' músicas.');
      mostrarTela('fim');
    } else {
      estado.indice++;
      iniciarRodada();
    }
  }

  /** Volta para a tela inicial. */
  function voltarAoInicio() {
    pararTudo(true);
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

  // Ponto de início: botões −5 / +5 e digitação direta
  $('btn-inicio-menos').addEventListener('click', function () {
    definirInicio(estado.inicioAtual - SALTO_INICIO);
  });
  $('btn-inicio-mais').addEventListener('click', function () {
    definirInicio(estado.inicioAtual + SALTO_INICIO);
  });
  el.inputInicio.addEventListener('change', function () {
    definirInicio(el.inputInicio.value);
  });

  /* ==========================================================
     Inicialização
     ========================================================== */
  if (typeof SONGS === 'undefined' || !SONGS.length) {
    // songs.js ausente ou vazio: avisa em vez de quebrar
    $('btn-iniciar').disabled = true;
    document.querySelector('#tela-inicio .subtitulo').textContent =
      'Nenhuma música encontrada. Adicione músicas em songs.js.';
  }

  carregarApiYouTube();
  mostrarTela('inicio');
})();
