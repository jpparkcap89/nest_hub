/* JP Nest 플로팅 키보드 수신 스크립트
   허브(nest.cap89.com/hub.html) 안에서 열리는 사이트에 아래 한 줄을 넣으면,
   허브의 화상 키보드로 그 사이트의 입력칸에 글자를 칠 수 있습니다.
     <script src="https://nest.cap89.com/kb-receiver.js" defer></script>
   허브 밖에서 열면 아무 일도 하지 않습니다. */
(function () {
  'use strict';
  if (window.parent === window || window.__nestKbReceiver) return;
  window.__nestKbReceiver = true;
  var HUB = ['https://nest.cap89.com'];
  var parentOrigin = null;

  function editable(el) {
    return !!el && (el.tagName === 'TEXTAREA' ||
      (el.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|range|color|file|image|reset|hidden)$/.test(el.type)) ||
      el.isContentEditable);
  }
  function tell(msg) { if (parentOrigin) window.parent.postMessage(msg, parentOrigin); else HUB.forEach(function (o) { try { window.parent.postMessage(msg, o); } catch (e) {} }); }

  function apply(el, m) {
    if (m.op === 'text') {
      var del = Math.max(0, m.del | 0), ins = String(m.ins || '');
      if (el.isContentEditable) {
        for (var d = 0; d < del; d++) document.execCommand('delete');
        if (ins) document.execCommand('insertText', false, ins);
        return;
      }
      try {
        var s = el.selectionStart, e = el.selectionEnd;
        if (s === e) s = Math.max(0, s - del);
        el.setRangeText(ins, s, e, 'end');
      } catch (x) { // email·number 칸처럼 커서 위치를 못 쓰는 칸
        el.value = el.value.slice(0, Math.max(0, el.value.length - del)) + ins;
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: ins, inputType: ins ? 'insertText' : 'deleteContentBackward' }));
    } else if (m.op === 'enter') {
      if (el.tagName === 'TEXTAREA' || el.isContentEditable) return apply(el, { op: 'text', del: 0, ins: '\n' });
      var opt = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
      var ok = el.dispatchEvent(new KeyboardEvent('keydown', opt));
      el.dispatchEvent(new KeyboardEvent('keyup', opt));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      if (ok && el.form) { if (el.form.requestSubmit) el.form.requestSubmit(); else el.form.submit(); }
    } else if (m.op === 'move') {
      try { var p = Math.max(0, Math.min(el.value.length, el.selectionStart + (m.by | 0))); el.setSelectionRange(p, p); } catch (x) {}
    } else if (m.op === 'next') {
      var all = Array.prototype.filter.call(document.querySelectorAll('input,textarea,select,[contenteditable="true"]'), function (n) {
        return !n.disabled && n.type !== 'hidden' && n.offsetParent !== null;
      });
      var n = all[all.indexOf(el) + 1] || all[0]; if (n) { n.focus(); if (n.scrollIntoView) n.scrollIntoView({ block: 'center' }); }
    }
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || HUB.indexOf(e.origin) < 0) return;
    parentOrigin = e.origin;
    var m = e.data; if (!m || typeof m !== 'object') return;
    if (m.type === 'nestkb-ping') { tell({ type: 'nestkb-ready' }); return; }
    if (m.type !== 'nestkb') return;
    var el = document.activeElement;
    if (!editable(el)) return;
    apply(el, m);
  });

  document.addEventListener('focusin', function (e) { tell({ type: 'nestkb-focus', editable: editable(e.target) }); });
  document.addEventListener('pointerdown', function (e) { if (editable(e.target)) tell({ type: 'nestkb-focus', editable: true }); }, true);
  tell({ type: 'nestkb-ready' });
})();
