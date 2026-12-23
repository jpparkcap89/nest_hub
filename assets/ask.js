'use strict';
/* 토스트로 묻기: 브라우저 기본 confirm()·prompt() 대신 씁니다.
   jpAsk({title, sub, yes, no, danger})        → 예 true / 아니요 false / 닫기(Esc·바깥 클릭) null
   jpAsk({title, sub, yes, value:'', hint:''}) → 입력한 글자 / 취소·닫기 null   (readonly:true 이면 복사용 보기) */
(function(){
  var css='.jpask-bg{position:fixed;inset:0;z-index:200;background:rgba(19,33,57,.16)}'
  +'.jpask{position:absolute;right:20px;bottom:22px;width:380px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:18px;border-radius:20px;background:var(--ux-surface,#fff);color:var(--ux-ink,#24324a);box-shadow:0 0 0 1px var(--ux-line,#dbe4f3),0 24px 50px -18px rgba(20,35,65,.5);animation:jpask .35s cubic-bezier(.2,.8,.2,1)}'
  +'@keyframes jpask{from{opacity:0;transform:translateY(40px) scale(.95)}}'
  +'.jpask b{display:block;font-size:15.5px;line-height:1.45;overflow-wrap:anywhere}.jpask small{display:block;margin-top:4px;font-size:13px;line-height:1.5;color:var(--ux-ink-3,#627087)}'
  +'.jpask input{display:block;width:100%;box-sizing:border-box;height:46px;margin:12px 0 0;padding:0 14px;border:1px solid var(--ux-line,#dbe4f3);border-radius:12px;background:var(--ux-surface-2,#f4f7fd);color:inherit;font:inherit;font-size:16px}'
  +'.jpask div{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}'
  +'.jpask button{min-height:44px;margin:0;padding:0 18px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:750;cursor:pointer;background:var(--ux-surface-2,#f4f7fd);color:var(--ux-ink-2,#4a5870)}'
  +'.jpask .y{background:#3b63f6;color:#fff}.jpask .y.d{background:#c93650}.jpask :focus-visible{outline:3px solid #ffb33b;outline-offset:2px}'
  +'@media(max-width:600px){.jpask{right:16px;bottom:16px}}@media(prefers-reduced-motion:reduce){.jpask{animation:none}}';
  var style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
  var close=null;
  window.jpAsk=function(o){
    if(close)close(null);
    return new Promise(function(done){
      var back=document.activeElement,typing=o.value!==undefined,bg=document.createElement('div'),f=document.createElement('form');
      bg.className='jpask-bg';f.className='jpask';f.setAttribute('role','alertdialog');f.setAttribute('aria-modal','true');f.setAttribute('aria-label',o.title);
      var b=document.createElement('b');b.textContent=o.title;f.appendChild(b);
      if(o.sub){var s=document.createElement('small');s.textContent=o.sub;f.appendChild(s);}
      var input=null;if(typing){input=document.createElement('input');input.value=o.value;input.placeholder=o.hint||'';input.setAttribute('aria-label',o.title);if(o.max)input.maxLength=o.max;input.readOnly=!!o.readonly;f.appendChild(input);}
      var acts=document.createElement('div'),n=document.createElement('button'),y=document.createElement('button');
      n.type='button';n.textContent=o.no||'취소';y.type='submit';y.className='y'+(o.danger?' d':'');y.textContent=o.yes||'확인';acts.append(n,y);f.appendChild(acts);bg.appendChild(f);
      function end(v){if(!bg.isConnected)return;close=null;bg.remove();if(back&&back.isConnected)back.focus({preventScroll:true});done(v);}
      close=end;
      f.onsubmit=function(e){e.preventDefault();end(typing?input.value:true);};
      n.onclick=function(){end(typing?null:false);};
      bg.onclick=function(e){if(e.target===bg)end(null);};
      bg.onkeydown=function(e){
        if(e.key==='Escape'){e.preventDefault();end(null);}
        if(e.key==='Tab'){var els=[input,n,y].filter(Boolean),i=els.indexOf(document.activeElement);e.preventDefault();els[(i+(e.shiftKey?-1:1)+els.length)%els.length].focus();}
      };
      document.body.appendChild(bg);(input||(o.danger?n:y)).focus();if(input)input.select();
    });
  };
})();
