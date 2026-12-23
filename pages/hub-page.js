/* 네스트 허브 전용 페이지 공통 도우미
   - 한국 시각 계산, 주소 파라미터 읽기, JSON 불러오기(실패 시 마지막 데이터 사용), 자정 자동 새로고침 */
(function(){
  var DAYS=['일','월','화','수','목','금','토'];

  function kst(){
    // 허브의 시간대 설정과 무관하게 한국 시각을 씁니다.
    var d=new Date(), utc=d.getTime()+d.getTimezoneOffset()*60000;
    return new Date(utc+9*3600000);
  }
  function pad(n){return (n<10?'0':'')+n}
  function hhmm(d){return pad(d.getHours())+':'+pad(d.getMinutes())}
  function clockText(d){
    var h=d.getHours(),ap=h<12?'오전':'오후',h12=h%12||12;
    return {ap:ap,time:h12+':'+pad(d.getMinutes()),sec:pad(d.getSeconds())};
  }
  function dateText(d){return (d.getMonth()+1)+'월 '+d.getDate()+'일 '+DAYS[d.getDay()]+'요일'}
  function mmss(total){
    total=Math.max(0,Math.round(total));
    var h=Math.floor(total/3600),m=Math.floor(total%3600/60),s=total%60;
    return (h?h+':'+pad(m):m)+':'+pad(s);
  }
  function param(name,def){
    var v=new URLSearchParams(location.search).get(name);
    return v===null||v===''?def:v;
  }
  function store(key,val){
    try{ if(val===undefined){var r=localStorage.getItem(key);return r?JSON.parse(r):null}
         localStorage.setItem(key,JSON.stringify(val)); }catch(e){return null}
  }
  // url → JSON. 실패하면 마지막으로 받은 값, 그것도 없으면 fallback.
  function loadJSON(url,fallback){
    var key='hubpage:'+url;
    return fetch(url+(url.indexOf('?')<0?'?':'&')+'t='+Date.now(),{cache:'no-store'})
      .then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})
      .then(function(j){store(key,j);setOffline(false);return j})
      .catch(function(){setOffline(true);return store(key)||fallback});
  }
  // 관리 화면 '페이지 내용' 탭에서 저장한 내용을 먼저 읽고, 저장된 것이 없으면 data/*.json을 씁니다.
  // 주소에 ?src=파일.json 을 주면 그 파일만 읽습니다.
  var ENDPOINT='https://script.google.com/macros/s/AKfycbxFJ7fybwCSlFZJBIXkra6Lve0Op1NX4hL6Npc8FgwnT44TTjgWR-TnPrH3BJxd_ckJ/exec';
  function loadPage(key,localUrl,fallback){
    var src=param('src','');
    if(src)return loadJSON(src,fallback);
    var ckey='hubpage:server:'+key;
    return fetch(ENDPOINT+'?page='+encodeURIComponent(key)+'&t='+Date.now(),{redirect:'follow',cache:'no-store'})
      .then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})
      .then(function(j){
        if(j&&j.ok&&j.data&&typeof j.data==='object'){store(ckey,j.data);setOffline(false);return j.data}
        return loadJSON(localUrl,fallback);                       // 아직 저장한 내용이 없음
      })
      .catch(function(){
        var cached=store(ckey);
        if(cached){setOffline(true);return cached}
        return loadJSON(localUrl,fallback);
      });
  }
  function setOffline(on){
    var el=document.getElementById('offline');
    if(el)el.classList.toggle('on',!!on);
  }
  // 날짜가 바뀌면 페이지를 새로 읽어 하루 데이터를 갱신합니다.
  function reloadAtMidnight(){
    var day=kst().getDate();
    setInterval(function(){ if(kst().getDate()!==day) location.reload(); },30000);
  }
  // 짧은 알림음 (자동 재생이 막혀 있으면 조용히 넘어갑니다)
  var ac=null;
  function beep(times,freq){
    try{
      ac=ac||new (window.AudioContext||window.webkitAudioContext)();
      if(ac.state==='suspended')ac.resume();
      for(var i=0;i<(times||1);i++){
        var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*0.45;
        o.type='sine';o.frequency.value=freq||880;
        g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.35,t+0.03);
        g.gain.exponentialRampToValueAtTime(0.0001,t+0.35);
        o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+0.4);
      }
    }catch(e){}
  }
  // 허브에 이 페이지를 바로 전송했을 때 10분 뒤 캐스트가 끝나지 않게 합니다 (허브에서만 동작)
  (function(){var s=document.createElement('script');s.src=new URL('../assets/cast-keepalive.js',(document.currentScript&&document.currentScript.src)||location.href).href;(document.head||document.documentElement).appendChild(s);})();
  // 관리 화면에 '지금 이 페이지가 떠 있음'을 알리고 원격 조작을 받습니다 (허브에 직접 전송했을 때만 동작)
  (function(){
    var s=document.createElement('script');s.src=new URL('../assets/hub-live.js',(document.currentScript&&document.currentScript.src)||location.href).href;
    s.onload=function(){JPHubLive.start(function(){return {view:'page',url:location.href.split('#')[0]};},function(c){
      if(c.op==='reload')return location.reload();
      try{sessionStorage.setItem('jpHubNext',JSON.stringify(c.op==='clock'?{view:'clock'}:c.op==='open'?{view:'site',url:c.url}:{view:'home'}));}catch(e){}
      location.href=new URL('/hub.html',location.href).href+'#device='+JPHubLive.deviceId();
    });};
    (document.head||document.documentElement).appendChild(s);
  })();
  window.Hub={kst:kst,pad:pad,hhmm:hhmm,clockText:clockText,dateText:dateText,mmss:mmss,
    param:param,loadJSON:loadJSON,loadPage:loadPage,reloadAtMidnight:reloadAtMidnight,beep:beep,store:store};
})();
