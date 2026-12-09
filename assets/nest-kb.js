/* JP Nest 플로팅 키보드 (허브 쪽)
   - 한글 두벌식 조합 / 영문 / 숫자·기호
   - 허브 안의 입력칸이면 직접 입력, iframe으로 연 사이트면 postMessage로 보냄
     (사이트에 https://nest.cap89.com/kb-receiver.js 가 있어야 입력됨)
   디자인 토큰(--ux-*)은 hub.html의 Lucian UX/UI 토큰을 그대로 사용 */
(function () {
  'use strict';
  var css = ''
  + '.nkb-fab{position:fixed;right:18px;bottom:18px;z-index:60;width:64px;height:64px;border:0;border-radius:32px;display:grid;place-items:center;background:var(--ux-surface,#fff);color:var(--ux-ink,#24324a);box-shadow:0 0 0 1px var(--ux-line,#dbe4f3),0 2px 0 0 #cfdaee,0 14px 28px -12px var(--ux-shadow-strong,rgba(36,50,74,.32));cursor:pointer;transition:transform .45s var(--ux-spring,ease),background .2s,color .2s;touch-action:manipulation}'
  + '.nkb-fab:active{transform:scale(.9)}'
  + '.nkb-fab.on{background:var(--ux-accent,#3b63f6);color:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.9),0 14px 28px -10px var(--ux-accent,#3b63f6)}'
  + '.nkb-fab svg{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}'
  + '.nkb-fab:focus-visible,.nkb button:focus-visible{outline:4px solid #ffb33b;outline-offset:3px}'
  + '.nkb{position:fixed;left:50%;bottom:96px;z-index:70;width:min(760px,calc(100vw - 20px));transform:translate(calc(-50% + var(--dx,0px)),var(--dy,0px));background:rgba(244,247,253,.96);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-radius:24px;padding:8px 10px 10px;box-shadow:0 0 0 1px var(--ux-line,#dbe4f3),0 30px 60px -24px var(--ux-shadow-strong,rgba(36,50,74,.4));display:none;user-select:none;-webkit-user-select:none;touch-action:none;font-family:Pretendard,"Malgun Gothic",sans-serif}'
  + '.nkb.on{display:block;animation:nkb-in .45s var(--ux-spring,ease)}'
  + '@keyframes nkb-in{from{opacity:0;transform:translate(calc(-50% + var(--dx,0px)),calc(var(--dy,0px) + 30px)) scale(.96)}}'
  + '.nkb-bar{display:flex;align-items:center;gap:10px;height:40px;padding:0 4px 6px;cursor:grab}'
  + '.nkb-grip{width:44px;height:6px;border-radius:3px;background:#c3cee2;flex:none}'
  + '.nkb-st{flex:1;min-width:0;font-size:13px;font-weight:700;color:var(--ux-ink-3,#627087);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '.nkb-st b{color:var(--ux-accent,#3b63f6)}.nkb-st.warn b{color:#d6731e}'
  + '.nkb-x{width:40px;height:34px;border:0;border-radius:10px;background:transparent;color:var(--ux-ink-3,#627087);font-size:20px;cursor:pointer}'
  + '.nkb-rows{display:flex;flex-direction:column;gap:6px}'
  + '.nkb-row{display:flex;gap:6px;justify-content:center}'
  + '.nkb-k{flex:1 1 0;min-width:0;height:52px;border:0;border-radius:12px;background:#fff;color:var(--ux-ink,#24324a);font:700 21px/1 Pretendard,"Malgun Gothic",sans-serif;box-shadow:0 0 0 1px var(--ux-line,#dbe4f3),0 3px 0 #cfdaee;cursor:pointer;touch-action:manipulation;transition:transform .08s,box-shadow .08s,background .15s}'
  + '.nkb-k.down,.nkb-k:active{transform:translateY(3px);box-shadow:0 0 0 1px var(--ux-line,#dbe4f3),0 0 0 #cfdaee;background:#eaf0ff}'
  + '.nkb-k.fn{background:#e4eaf6;font-size:15px}'
  + '.nkb-k.on{background:var(--ux-accent,#3b63f6);color:#fff;box-shadow:0 0 0 1px transparent,0 3px 0 #2a45bd}'
  + '.nkb-k.lock{background:#2a45bd;color:#fff}'
  + '.nkb-k.go{background:var(--ux-accent,#3b63f6);color:#fff;box-shadow:0 3px 0 #2a45bd}'
  + '.nkb-k.w15{flex-grow:1.5}.nkb-k.w2{flex-grow:2}.nkb-k.w5{flex-grow:5}'
  + '.nkb-half{flex:.5 1 0}'
  + '@media (max-height:520px){.nkb-k{height:44px;font-size:18px}.nkb{bottom:84px}}'
  + '@media (prefers-reduced-motion:reduce){.nkb.on{animation:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- 한글 두벌식 조합 ---------- */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  var JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var VV = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  var CC = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  function isV(j) { return JUNG.indexOf(j) >= 0; }
  function isC(j) { return CHO.indexOf(j) >= 0; }
  /* 지금까지 친 자모(seq)가 한 글자가 되면 그 글자, 안 되면 null */
  function compose(seq) {
    if (!seq.length) return '';
    var i = 0, cho = null, v = null, jong = '';
    if (isC(seq[0])) { cho = seq[0]; i = 1; if (seq.length === 1) return cho; }
    if (!isV(seq[i])) return null;
    v = seq[i]; i++;
    if (i < seq.length && isV(seq[i])) { if (!VV[v + seq[i]]) return null; v = VV[v + seq[i]]; i++; }
    if (cho === null) return i === seq.length ? v : null;
    if (i < seq.length) {
      var c = seq[i]; if (!isC(c) || JONG.indexOf(c) < 0) return null; jong = c; i++;
      if (i < seq.length) { if (!CC[jong + seq[i]]) return null; jong = CC[jong + seq[i]]; i++; }
    }
    if (i !== seq.length) return null;
    return String.fromCharCode(0xAC00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(jong));
  }
  var seq = [], shown = '';
  /* 자모 하나 입력 → 지울 글자 수와 넣을 글자 */
  function hangul(j) {
    var next = seq.concat([j]), c = compose(next);
    if (c !== null) { seq = next; return set(c, ''); }
    // 모음이 오면 앞 글자의 받침을 떼어 새 글자의 초성으로
    if (isV(j) && seq.length >= 3 && isC(seq[seq.length - 1])) {
      var keep = seq.slice(0, -1), moved = seq[seq.length - 1];
      if (compose(keep) !== null && compose([moved, j]) !== null) {
        var done = compose(keep); seq = [moved, j]; return set(compose(seq), done);
      }
    }
    var commit = shown; seq = [j]; return set(compose(seq), commit);
  }
  function set(now, commit) { var d = shown.length; shown = now; return { del: d, ins: commit + now }; }
  function endCompose() { seq = []; shown = ''; }

  /* ---------- 키 배열 ---------- */
  var KO = { q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ', a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ', z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ' };
  var KO_S = { q: 'ㅃ', w: 'ㅉ', e: 'ㄸ', r: 'ㄲ', t: 'ㅆ', o: 'ㅒ', p: 'ㅖ' };
  var LETTERS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  var SYMS = ['-_@./:?!~', '\'"()[]#&*', '+=%;,<>'];
  var mode = 'ko', shift = 0, sym = false; // shift: 0 꺼짐, 1 한 번, 2 고정

  /* ---------- 화면 ---------- */
  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'nkb-fab'; fab.setAttribute('aria-label', '화상 키보드 열기'); fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3.5" y="8" width="25" height="16" rx="3.5"/><path d="M8 13h1.5M12.5 13H14M17.5 13H19M22.5 13H24M8 17.5h1.5M22.5 17.5H24M12 20h8"/></svg>';
  var kb = document.createElement('div');
  kb.className = 'nkb'; kb.setAttribute('role', 'group'); kb.setAttribute('aria-label', '화상 키보드');
  kb.innerHTML = '<div class="nkb-bar"><span class="nkb-grip" aria-hidden="true"></span><span class="nkb-st" aria-live="polite"></span><button type="button" class="nkb-x" aria-label="키보드 닫기">✕</button></div><div class="nkb-rows"></div>';
  document.body.appendChild(kb); document.body.appendChild(fab);
  var rowsEl = kb.querySelector('.nkb-rows'), stEl = kb.querySelector('.nkb-st'), bar = kb.querySelector('.nkb-bar');

  function key(label, act, cls, aria) { return { l: label, a: act, c: cls || '', r: aria }; }
  function layout() {
    var rows = [], r;
    rows.push('1234567890'.split('').map(function (n) { return key(n, { t: n }); }).concat([key('⌫', { k: 'back' }, 'fn w15', '지우기')]));
    var src = sym ? SYMS : LETTERS;
    src.forEach(function (line, idx) {
      r = line.split('').map(function (ch) {
        if (sym) return key(ch, { t: ch });
        if (mode === 'ko') { var j = (shift && KO_S[ch]) || KO[ch]; return key(j, { j: j }); }
        var L = shift ? ch.toUpperCase() : ch; return key(L, { t: L });
      });
      if (idx === 1) { r.unshift({ half: 1 }); r.push(key('↵', { k: 'enter' }, 'go w15', '엔터')); }
      if (idx === 2) { r.unshift(key('⇧', { k: 'shift' }, 'fn w15' + (shift === 2 ? ' lock' : shift ? ' on' : ''), '시프트')); if (!sym) { r.push(key(',', { t: ',' })); r.push(key('.', { t: '.' })); } }
      rows.push(r);
    });
    rows.push([
      key(mode === 'ko' ? '한/A' : 'A/한', { k: 'lang' }, 'fn w15', '한영 전환'),
      key(sym ? '가나' : '#+=', { k: 'sym' }, 'fn w15' + (sym ? ' on' : ''), '기호'),
      key('띄어쓰기', { t: ' ' }, 'fn w5'),
      key('◀', { k: 'left' }, 'fn', '왼쪽으로'), key('▶', { k: 'right' }, 'fn', '오른쪽으로'),
      key('다음 칸', { k: 'next' }, 'fn w2')
    ]);
    rowsEl.innerHTML = '';
    rows.forEach(function (row) {
      var el = document.createElement('div'); el.className = 'nkb-row';
      row.forEach(function (k) {
        if (k.half) { var s = document.createElement('span'); s.className = 'nkb-half'; el.appendChild(s); return; }
        var b = document.createElement('button'); b.type = 'button'; b.className = 'nkb-k ' + k.c; b.textContent = k.l;
        if (k.r) b.setAttribute('aria-label', k.r);
        b._act = k.a; el.appendChild(b);
      });
      rowsEl.appendChild(el);
    });
  }

  /* ---------- 입력 대상 ---------- */
  var linked = false, siteName = '';
  function frame() { var v = document.getElementById('viewer'), f = document.getElementById('frame'); return v && v.classList.contains('on') && f && f.src && f.src !== 'about:blank' ? f : null; }
  function localEl() { var a = document.activeElement; return a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|range|color|file|image|reset)$/.test(a.type)) || a.isContentEditable) ? a : null; }
  function status() {
    var f = frame();
    if (localEl()) { stEl.className = 'nkb-st'; stEl.innerHTML = '<b>이 화면</b>에 입력 중'; return; }
    if (f) {
      if (linked) { stEl.className = 'nkb-st'; stEl.innerHTML = '<b>' + siteName + '</b> — 입력할 칸을 누르고 치세요'; }
      else { stEl.className = 'nkb-st warn'; stEl.innerHTML = '<b>' + siteName + '</b>는 아직 키보드와 연결되지 않았어요'; }
      return;
    }
    stEl.className = 'nkb-st'; stEl.textContent = '입력할 칸을 먼저 눌러 주세요';
  }
  function send(msg) {
    var el = localEl();
    if (el) return applyLocal(el, msg);
    var f = frame();
    if (f) { try { f.contentWindow.postMessage(Object.assign({ type: 'nestkb' }, msg), new URL(f.src).origin); } catch (e) {} return; }
    // 입력칸이 없으면 화면에 키 누름으로 전달 (구글 미트 코드 입력 등)
    if (msg.op === 'text' && msg.del && !msg.ins) fire('Backspace');
    else if (msg.op === 'text') for (var i = 0; i < msg.ins.length; i++) fire(msg.ins[i]);
    else if (msg.op === 'enter') fire('Enter');
  }
  function fire(k) { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }
  /* 수신 스크립트와 같은 방식으로 이 문서 안의 입력칸에 적용 */
  function applyLocal(el, m) {
    if (m.op === 'text') {
      if (el.isContentEditable) { for (var d = 0; d < m.del; d++) document.execCommand('delete'); if (m.ins) document.execCommand('insertText', false, m.ins); return; }
      try {
        var s = el.selectionStart, e = el.selectionEnd; if (s === e) s = Math.max(0, s - m.del);
        el.setRangeText(m.ins, s, e, 'end');
      } catch (x) { el.value = el.value.slice(0, Math.max(0, el.value.length - m.del)) + m.ins; }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: m.ins, inputType: 'insertText' }));
    } else if (m.op === 'enter') {
      if (el.tagName === 'TEXTAREA') return applyLocal(el, { op: 'text', del: 0, ins: '\n' });
      var ev = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
      if (el.dispatchEvent(ev) && el.form) { if (el.form.requestSubmit) el.form.requestSubmit(); else el.form.submit(); }
    } else if (m.op === 'move') {
      try { var p = Math.max(0, Math.min(el.value.length, el.selectionStart + m.by)); el.setSelectionRange(p, p); } catch (x) {}
    } else if (m.op === 'next') {
      var all = Array.prototype.filter.call(document.querySelectorAll('input,textarea,select,[contenteditable="true"]'), function (n) { return !n.disabled && n.offsetParent !== null && n.type !== 'hidden'; });
      var n = all[all.indexOf(el) + 1]; if (n) n.focus();
    }
  }

  /* ---------- 키 누름 ---------- */
  function press(a) {
    if (a.j) { send(Object.assign({ op: 'text' }, hangul(a.j))); if (shift === 1) { shift = 0; layout(); } return; }
    if (a.t != null) { endCompose(); send({ op: 'text', del: 0, ins: a.t }); if (shift === 1) { shift = 0; layout(); } return; }
    switch (a.k) {
      case 'back':
        if (seq.length) { seq.pop(); var c = compose(seq) || ''; send({ op: 'text', del: shown.length, ins: c }); shown = c; }
        else send({ op: 'text', del: 1, ins: '' });
        break;
      case 'enter': endCompose(); send({ op: 'enter' }); break;
      case 'shift': shift = shift === 0 ? 1 : shift === 1 ? 2 : 0; layout(); break;
      case 'lang': endCompose(); mode = mode === 'ko' ? 'en' : 'ko'; sym = false; shift = 0; layout(); break;
      case 'sym': endCompose(); sym = !sym; shift = 0; layout(); break;
      case 'left': endCompose(); send({ op: 'move', by: -1 }); break;
      case 'right': endCompose(); send({ op: 'move', by: 1 }); break;
      case 'next': endCompose(); send({ op: 'next' }); break;
    }
  }
  // 누를 때 포커스를 빼앗지 않도록 pointerdown에서 기본 동작을 막고, 길게 누르면 지우기 반복
  var rep = null;
  rowsEl.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.nkb-k'); e.preventDefault(); if (!b) return;
    b.classList.add('down'); press(b._act);
    if (b._act.k === 'back') { rep = setTimeout(function loop() { press(b._act); rep = setTimeout(loop, 70); }, 450); }
  });
  function up() { clearTimeout(rep); rep = null; rowsEl.querySelectorAll('.down').forEach(function (b) { b.classList.remove('down'); }); }
  rowsEl.addEventListener('pointerup', up); rowsEl.addEventListener('pointerleave', up); rowsEl.addEventListener('pointercancel', up);
  // 키보드 조작(Tab+Enter)로 누를 때
  rowsEl.addEventListener('click', function (e) { if (e.detail === 0) { var b = e.target.closest('.nkb-k'); if (b) press(b._act); } });

  /* ---------- 열기·닫기·옮기기 ---------- */
  function open(on) {
    kb.classList.toggle('on', on); fab.classList.toggle('on', on);
    fab.setAttribute('aria-expanded', String(on)); fab.setAttribute('aria-label', on ? '화상 키보드 닫기' : '화상 키보드 열기');
    if (on) { endCompose(); status(); }
  }
  fab.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  fab.addEventListener('click', function () { open(!kb.classList.contains('on')); });
  kb.querySelector('.nkb-x').addEventListener('pointerdown', function (e) { e.preventDefault(); });
  kb.querySelector('.nkb-x').addEventListener('click', function () { open(false); });
  var dx = 0, dy = 0, drag = null;
  try { var sv = JSON.parse(localStorage.getItem('nkbPos') || 'null'); if (sv) { dx = sv[0]; dy = sv[1]; } } catch (e) {}
  function place() { kb.style.setProperty('--dx', dx + 'px'); kb.style.setProperty('--dy', dy + 'px'); }
  place();
  bar.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.nkb-x')) return; e.preventDefault();
    drag = { x: e.clientX - dx, y: e.clientY - dy }; bar.setPointerCapture(e.pointerId); bar.style.cursor = 'grabbing';
  });
  bar.addEventListener('pointermove', function (e) {
    if (!drag) return; var r = kb.getBoundingClientRect();
    var nx = e.clientX - drag.x, ny = e.clientY - drag.y;
    var limX = (innerWidth - r.width) / 2; nx = Math.max(-limX, Math.min(limX, nx));
    var base = r.top - dy; ny = Math.max(-base, Math.min(innerHeight - r.height - base, ny));
    dx = nx; dy = ny; place();
  });
  bar.addEventListener('pointerup', function () { if (!drag) return; drag = null; bar.style.cursor = ''; try { localStorage.setItem('nkbPos', JSON.stringify([dx, dy])); } catch (e) {} });

  /* ---------- 사이트(수신 스크립트)와 연결 ---------- */
  window.addEventListener('message', function (e) {
    var f = frame(), d = e.data; if (!f || !d || typeof d !== 'object' || e.source !== f.contentWindow) return;
    if (d.type === 'nestkb-ready') { linked = true; status(); }
    if (d.type === 'nestkb-focus') { linked = true; endCompose(); if (d.editable) open(true); status(); }
  });
  var fr = document.getElementById('frame');
  if (fr) fr.addEventListener('load', function () {
    linked = false; endCompose();
    try { siteName = new URL(fr.src).hostname.replace(/^www\./, ''); } catch (e) { siteName = '이 사이트'; }
    try { fr.contentWindow.postMessage({ type: 'nestkb-ping' }, '*'); } catch (e) {}
    status();
  });
  document.addEventListener('focusin', function (e) { if (localEl()) { endCompose(); open(true); } status(); });
  document.addEventListener('pointerdown', function (e) { if (!kb.contains(e.target) && e.target !== fab) endCompose(); }, true);

  layout(); status();
  window.NestKeyboard = { open: function () { open(true); }, close: function () { open(false); } };
})();
