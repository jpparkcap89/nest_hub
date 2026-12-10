/* 네스트 허브 10분 캐스트 종료 막기 (cast keep-alive)
 *
 * 왜 필요한가
 *   catt cast_site(DashCast)로 띄운 웹페이지는 '재생 중인 미디어'가 없어서
 *   허브가 약 10분 뒤 캐스트 앱을 닫고 구글 기본 화면(시계·앰비언트)으로 돌아갑니다.
 *
 * 하는 일
 *   허브(사용자 에이전트에 "CrKey")에서만 구글 캐스트 수신기 프레임워크를 불러와
 *   보이지 않는 미디어 플레이어를 만들고 9분마다 작은 이미지를 '재생'해 세션을 살려 둡니다.
 *   일반 PC·휴대폰 브라우저에서는 아무것도 하지 않습니다.
 *
 * 바탕: swiergot/ha-catt-fix (MIT License, Copyright (c) 2022 Jarek Świerczyński)
 *       https://github.com/swiergot/ha-catt-fix — 홈어시스턴트 전용 부분을 걷어 내고 다듬음
 */
(function () {
  'use strict';
  if (window.top !== window) return;                       // 허브 안 iframe(사이트 보기)에서는 실행 안 함
  if (!/CrKey/.test(navigator.userAgent)) return;          // 캐스트 기기에서만
  if (window.__jpCastKeepAlive) return;
  window.__jpCastKeepAlive = true;

  var SDK = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
  var IMAGE = new URL('keepalive.png', document.currentScript ? document.currentScript.src : location.href).href;
  var EVERY = 9 * 60 * 1000;
  var ctx = null, player = null;

  function playDummy() {
    try {
      var m = cast.framework.messages, req = new m.LoadRequestData();
      req.autoplay = true;
      req.media = new m.MediaInformation();
      req.media.contentId = IMAGE;
      req.media.contentUrl = IMAGE;
      req.media.contentType = 'image/png';
      req.media.streamType = m.StreamType.NONE;
      var meta = new m.GenericMediaMetadata();
      meta.title = 'JP Nest Hub · ' + new Date().toTimeString().slice(0, 8);
      req.media.metadata = meta;
      req.requestId = 0;
      player.load(req);
    } catch (e) { /* 다음 주기에 다시 시도 */ }
    setTimeout(playDummy, EVERY);
  }

  // 수신기 프레임워크가 화면 위에 얹는 터치 컨트롤·스크롤 막는 스타일을 걷어 내 터치를 살림
  function cleanOverlay() {
    var c = document.querySelector('touch-controls');
    if (c) c.remove();
    Array.prototype.forEach.call(document.querySelectorAll('body > div, body > style'), function (el) {
      if (el.innerHTML.indexOf('--cast-controls') > -1) el.remove();
    });
  }

  function start() {
    if (typeof cast === 'undefined' || !cast.framework || ctx) return;
    ctx = cast.framework.CastReceiverContext.getInstance();
    var mp = document.createElement('cast-media-player');
    mp.style.cssText = 'display:none!important';
    document.body.appendChild(mp);
    new MutationObserver(cleanOverlay).observe(document.body, { childList: true, subtree: true });
    player = ctx.getPlayerManager();
    ctx.addEventListener(cast.framework.system.EventType.READY, function () {
      try { ctx.setApplicationState('JP Nest Hub'); } catch (e) {}
      playDummy();
    });
    var opt = new cast.framework.CastReceiverOptions();
    opt.statusText = 'JP Nest Hub';
    opt.disableIdleTimeout = true;
    opt.skipPlayersLoad = false;
    try { ctx.start(opt); } catch (e) {}
  }

  function load() {
    var s = document.createElement('script');
    s.src = SDK;
    s.onload = start;
    document.head.appendChild(s);
  }
  if (document.body) load(); else document.addEventListener('DOMContentLoaded', load);
})();
