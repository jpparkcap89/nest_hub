'use strict';
/* 지금 허브 화면: 허브가 알려 준 상태를 1024×600 미리보기로 따라 그리고, 누른 버튼을 허브로 보냅니다. (app.js의 api·state·notify 사용, GAS 2.6.0 필요) */
(function(){
  const $=id=>document.getElementById(id),stage=$('liveStage'),frame=$('liveFrame'),off=$('liveOff'),status=$('liveStatus');
  const FRESH=30000,SELF=location.origin;
  let info=null,old=false,busy=false,timer=0,shown='',ready=false,wanted=null,forDevice='',seq=0;
  const device=()=>state&&state.devices.find(d=>d.id===$('device').value);
  const visible=()=>authed()&&!document.hidden&&!$('dashboard').hidden&&!$('control').hidden&&Boolean(device());
  const parse=u=>{try{return new URL(u);}catch(_){return null;}};
  const isHub=u=>u&&u.host==='nest.cap89.com'&&/^\/hub\.html$/i.test(u.pathname);
  function say(kind,text){status.dataset.s=kind;if(status.textContent!==text)status.textContent=text;}
  function cover(text){off.hidden=!text;off.textContent=text||'';}
  // 마지막으로 전송한 주소로 짐작한 화면 (허브가 상태를 알리지 못할 때)
  function guess(d){const u=parse(d.url);if(!u)return null;if(isHub(u))return u.searchParams.get('meet')?{view:'meet',code:u.searchParams.get('meet').toLowerCase().replace(/[^a-z]/g,'').slice(0,10)}:{view:'home'};return {view:'page',url:u.href.split('#')[0]};}
  function stopped(d){const c=state.commands.find(x=>x.deviceId===d.id&&['cast','stop'].includes(x.action)&&['done','running'].includes(x.status));return Boolean(c&&c.action==='stop'&&c.status==='done');}
  function show(s){
    if(s.view==='page'){const u=parse(s.url);if(!u||!/^https?:$/.test(u.protocol))return;if(shown!==u.href){shown=u.href;ready=false;frame.src=u.href;}return;}
    wanted=s;if(shown!=='hub'){shown='hub';ready=false;frame.src='hub.html?preview=1';}else if(ready)frame.contentWindow.postMessage({jpHubState:s},SELF);
  }
  function title(s){return s.view==='clock'?'시계':s.view==='meet'?'구글 미트':s.view==='home'?'시작 화면':(parse(s.url)||{}).host||'사이트';}
  function paint(){
    const d=device();if(!d)return;
    const l=info&&info.live,age=l?info.now-l.t:Infinity;
    if(l&&age<FRESH){cover('');show(l);say('on','실시간 연결됨 · '+title(l));return;}
    if(stopped(d)){cover('전송이 끝나 구글 홈 화면이 떠 있습니다');say('off','전송 종료됨');return;}
    const g=guess(d);
    if(!g){cover('아직 전송한 화면이 없습니다');say('off','전송 전');return;}
    cover('');show(g);
    say('wait',old?'마지막 전송 주소 기준 · 실시간 연결은 GAS 2.6.0 배포 후 사용할 수 있습니다':'마지막 전송 주소 기준 · 허브의 실시간 응답이 없습니다');
  }
  function plan(ms){clearTimeout(timer);timer=setTimeout(tick,ms);}
  async function tick(){
    if(busy)return;if(!visible())return plan(1000);
    const id=device().id;if(id!==forDevice){forDevice=id;info=null;old=false;say('wait','확인하는 중…');}
    if(old){paint();return plan(5000);}
    busy=true;let wait=4000;const n=seq;
    try{const r=await api('live',{deviceId:id});if(id===forDevice&&n===seq)info=r;}
    catch(e){if(/알 수 없는 요청/.test(e.message)){old=true;info=null;}else if(!expired(e)){info=null;wait=10000;}else wait=1000;}
    finally{busy=false;}
    if(visible())paint();plan(wait);
  }
  async function send(op,url){
    const d=device();if(!d)return notify('기기를 먼저 등록하세요.',true);
    if(old)return notify('원격 조작은 GAS 코드 2.6.0을 새 버전으로 배포한 뒤 사용할 수 있습니다.',true);
    if(!info||!info.live||info.now-info.live.t>=FRESH)return notify('허브가 응답하지 않아 보내지 않았습니다. ‘시작 화면으로 돌리기’로 허브 화면을 다시 전송해 주세요.',true);
    try{await api('remote',{deviceId:d.id,op,url});notify('허브로 보냈습니다. 몇 초 안에 바뀝니다.');seq++;plan(1500);}
    catch(e){if(!expired(e))notify(e.message,true);}
  }
  window.addEventListener('message',e=>{
    if(e.origin!==SELF||e.source!==frame.contentWindow||!e.data)return;
    if(e.data.jpHubReady&&shown==='hub'){ready=true;if(wanted)frame.contentWindow.postMessage({jpHubState:wanted},SELF);}
    const t=e.data.jpHubTap;if(!t)return;
    if(['home','clock','reload','open'].includes(t.op))send(t.op,t.url);
    else if(t.op==='exit')notify('구글 홈으로 돌아가려면 왼쪽의 ‘전송 종료’를 눌러 주세요.');
    else notify('이 버튼은 허브에서 직접 눌러 주세요.');
  });
  document.querySelectorAll('.live-acts [data-op]').forEach(b=>b.onclick=()=>send(b.dataset.op));
  $('liveForm').onsubmit=e=>{e.preventDefault();send('open',$('liveUrl').value.trim());};
  $('device').addEventListener('change',()=>plan(0));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)plan(0);});
  const big=$('liveBig');if(stage.requestFullscreen)big.onclick=()=>stage.requestFullscreen().catch(()=>{});else big.hidden=true;
  const fit=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w)return;const k=Math.min(w/1024,h/600);frame.style.transform='translate('+(w-1024*k)/2+'px,'+(h-600*k)/2+'px) scale('+k+')';};
  new ResizeObserver(fit).observe(stage);fit();plan(500);
})();
