'use strict';
/* Lucian UX/UI Prompt #416 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#416
   관리 메뉴 탭: 젤리처럼 늘어나며 옮겨 가는 손잡이. 고른 탭의 화면(.tabpage)을 보여 줍니다. */
(function () {
  var root = document.querySelector('.u416');
  if (!root) return;
  var tl = root.querySelector('.u416-tl'), th = root.querySelector('.u416-th');
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.u416-tab'));
  var cur = 0;
  function thumb(i, dir) {
    var t = tabs[i], W = tl.clientWidth;
    if (!W) return;
    th.style.setProperty('--tl', dir > 0 ? '.62s' : '.38s');
    th.style.setProperty('--tr', dir > 0 ? '.38s' : '.62s');
    th.style.setProperty('--l', t.offsetLeft + 'px');
    th.style.setProperty('--r', (W - t.offsetLeft - t.offsetWidth) + 'px');
  }
  function snap() { th.style.transition = 'none'; thumb(cur, 1); void th.offsetWidth; th.style.transition = ''; }
  function select(i, focus) {
    if (i !== cur) {
      var d = i > cur ? 1 : -1;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      document.querySelectorAll('.tabpage').forEach(function (p) { p.hidden = p.id !== tabs[i].dataset.tab; });
      thumb(i, d);
      cur = i;
    }
    if (focus) tabs[i].focus({ preventScroll: true });
  }
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { select(i); }); });
  tl.addEventListener('keydown', function (e) {
    var n = tabs.length, to = e.key === 'ArrowRight' ? cur + 1 : e.key === 'ArrowLeft' ? cur - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (to === null) return;
    e.preventDefault(); select((to + n) % n, true);
  });
  // 대시보드가 로그인 뒤에 나타나므로, 보이게 될 때와 크기가 바뀔 때 손잡이 자리를 다시 잡습니다
  if (window.ResizeObserver) new ResizeObserver(snap).observe(tl);
  window.addEventListener('resize', snap);
  snap();
})();

/* Lucian UX/UI Prompt #017 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#017
   음량 슬라이더: 끄는 속도만큼 말풍선이 기울어집니다. 값은 숨은 #volume 입력에 담겨 명령으로 전송됩니다. */
(function () {
  var root = document.querySelector('.u017');
  if (!root) return;
  var track = root.querySelector('.u017-track');
  var thumb = root.querySelector('.u017-thumb');
  var bub = root.querySelector('.u017-bub');
  var out = root.querySelector('.u017-val');
  var input = document.getElementById('volume'), label = document.getElementById('volumeValue');
  var ticks = Array.prototype.slice.call(root.querySelectorAll('.u017-ticks span'));
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MAX = 100, STEP = 1;
  var v = Number(input.value) || 0, lastX = 0, lastT = 0, still = 0;
  function render() {
    var p = v / MAX;
    root.style.setProperty('--v', p.toFixed(4));
    out.textContent = v + '%';
    input.value = String(v);
    label.value = String(v);
    thumb.setAttribute('aria-valuenow', String(v));
    thumb.setAttribute('aria-valuetext', v + '%');
    ticks.forEach(function (t, i) { t.classList.toggle('on', i / 4 <= p + 0.001); });
  }
  function tilt(deg) {
    if (rm) return;
    bub.style.setProperty('--tilt', Math.max(-22, Math.min(22, deg)).toFixed(1) + 'deg');
    clearTimeout(still);
    still = setTimeout(function () { bub.style.setProperty('--tilt', '0deg'); }, 90);
  }
  function fromX(x) {
    var r = track.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, (x - r.left) / r.width));
    v = Math.round(p * MAX / STEP) * STEP;
    render();
  }
  track.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    track.setPointerCapture(e.pointerId);
    root.classList.add('is-drag');
    lastX = e.clientX; lastT = performance.now();
    fromX(e.clientX);
    thumb.focus({ preventScroll: true });
  });
  track.addEventListener('pointermove', function (e) {
    if (!track.hasPointerCapture(e.pointerId)) return;
    var now = performance.now();
    var vel = (e.clientX - lastX) / Math.max(8, now - lastT);
    lastX = e.clientX; lastT = now;
    tilt(-vel * 14);
    fromX(e.clientX);
  });
  function end() { root.classList.remove('is-drag'); bub.style.setProperty('--tilt', '0deg'); }
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  thumb.addEventListener('keydown', function (e) {
    var d = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: 10, PageDown: -10 }[e.key];
    if (e.key === 'Home') d = -MAX; if (e.key === 'End') d = MAX;
    if (!d) return;
    e.preventDefault();
    v = Math.max(0, Math.min(MAX, v + d));
    tilt(d > 0 ? -9 : 9);
    render();
  });
  render();
})();
