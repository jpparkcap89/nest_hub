/* 허브 → 관리 화면 실시간 상태 알림 + 원격 조작 받기 (GAS 2.6.0의 hubSync 사용)
   - 캐스트 기기(사용자 에이전트에 "CrKey")에서, 주소에 #device=기기ID 가 있을 때만 동작합니다.
   - 관리 화면이 보고 있으면 3초, 아니면 20초마다 확인합니다. 화면 이미지는 보내지 않고 '무엇을 띄웠는지'만 알립니다. */
(function(){
  'use strict';
  var ENDPOINT='https://script.google.com/macros/s/AKfycbxFJ7fybwCSlFZJBIXkra6Lve0Op1NX4hL6Npc8FgwnT44TTjgWR-TnPrH3BJxd_ckJ/exec';
  function deviceId(){var m=(location.hash+'&'+location.search).match(/device=([0-9a-f-]{36})/i);return m?m[1]:'';}
  var started=false;
  window.JPHubLive={deviceId:deviceId,start:function(getState,run){
    if(started||window.top!==window||!/CrKey/.test(navigator.userAgent)||!deviceId())return null;
    started=true;
    var after=null,timer=0,busy=false,again=false;
    function plan(ms){clearTimeout(timer);timer=setTimeout(sync,ms);}
    function sync(){
      if(busy){again=true;return;}
      busy=true;again=false;var wait=60000,ctl=new AbortController(),limit=setTimeout(function(){ctl.abort();},20000);
      fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'hubSync',device:deviceId(),after:after,state:getState()}),redirect:'follow',signal:ctl.signal})
      .then(function(r){return r.json();})
      .then(function(r){
        if(!r||!r.ok)return;                                  // 서버가 이전 버전이면 1분마다만 다시 확인
        wait=r.data.watch?3000:20000;
        if(after===null){after=Number(r.data.now)||0;return;}  // 페이지를 연 뒤에 들어온 명령만 실행 (새로고침 반복 방지)
        (r.data.cmds||[]).forEach(function(c){after=Math.max(after,Number(c.n)||0);again=true;try{run(c);}catch(_){}});
      })
      .catch(function(){wait=20000;})
      .then(function(){clearTimeout(limit);busy=false;plan(again?300:wait);});
    }
    sync();
    return {changed:function(){plan(300);}};                   // 화면이 바뀌면 바로 알림
  }};
})();
