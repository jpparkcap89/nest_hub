'use strict';
/* 허브 메뉴 탭: 허브 시작 화면에 보일 사이트 목록을 고치고 순서를 바꾼 뒤 한 번에 저장합니다. (app.js의 api·action·row·notify 사용) */
(function(){
  const $=id=>document.getElementById(id),COLOR_NAMES={'':'흰색',blue:'파랑',mint:'민트',peach:'살구',meet:'초록'};
  let draft=null,saved='[]',editing=-1;
  const dirty=()=>JSON.stringify(draft)!==saved;
  function strip(list){return (list||[]).map(x=>({id:x.id,name:x.name,sub:x.sub||'',url:x.url,icon:x.icon||'◇',color:x.color||''}));}
  function paint(){
    const el=$('hubItems');el.replaceChildren();
    if(!draft.length){const p=document.createElement('p');p.className='empty';p.textContent='사이트가 없습니다. 아래에서 추가해 보세요.';el.append(p);}
    draft.forEach((it,i)=>row(el,(it.icon||'◇')+'  '+it.name+(it.sub?' · '+it.sub:''),it.url+' · '+COLOR_NAMES[it.color||''],[
      ['↑',()=>{if(i>0){[draft[i-1],draft[i]]=[draft[i],draft[i-1]];paint();}}],
      ['↓',()=>{if(i<draft.length-1){[draft[i+1],draft[i]]=[draft[i],draft[i+1]];paint();}}],
      ['수정',()=>startEdit(i)],
      ['삭제',()=>{draft.splice(i,1);if(editing===i)stopEdit();paint();}]]));
    $('hubSave').disabled=!dirty();$('hubReset').disabled=!dirty();
    $('hubHint').textContent=dirty()?'저장하지 않은 변경이 있습니다. ‘변경 저장’을 눌러 주세요.':'저장하면 허브는 5분 안에, 또는 허브에서 ‘화면 새로고침’을 누르면 바로 바뀝니다.';
  }
  function startEdit(i){const it=draft[i];editing=i;$('hubName').value=it.name;$('hubSub').value=it.sub;$('hubUrl').value=it.url;$('hubIcon').value=it.icon;$('hubColor').value=it.color;$('hubFormTitle').textContent='사이트 수정: '+it.name;$('hubFormSubmit').textContent='수정 반영';$('hubFormCancel').hidden=false;$('hubFormBox').open=true;$('hubName').focus();}
  function stopEdit(){editing=-1;$('hubForm').reset();$('hubFormTitle').textContent='사이트 추가';$('hubFormSubmit').textContent='목록에 넣기';$('hubFormCancel').hidden=true;}
  window.renderHubMenu=function(list){const fresh=JSON.stringify(strip(list));if(draft===null||!dirty()){draft=strip(list);}saved=fresh;paint();};
  $('hubForm').onsubmit=e=>{e.preventDefault();
    const it={name:$('hubName').value.trim(),sub:$('hubSub').value.trim(),url:$('hubUrl').value.trim(),icon:$('hubIcon').value.trim()||'◇',color:$('hubColor').value};
    if(editing>-1){Object.assign(draft[editing],it);notify('목록에서 고쳤습니다. 저장해야 허브에 반영됩니다.');}
    else{if(draft.length>=12)return notify('사이트는 12개까지 넣을 수 있습니다.',true);draft.push(it);notify('목록에 넣었습니다. 저장해야 허브에 반영됩니다.');}
    stopEdit();paint();};
  $('hubFormCancel').onclick=stopEdit;
  $('hubReset').onclick=()=>{draft=JSON.parse(saved);stopEdit();paint();};
  $('hubSave').onclick=e=>action(e.currentTarget,async()=>{await api('saveHubMenu',{items:draft});saved=JSON.stringify(draft);notify('허브 메뉴를 저장했습니다.');});
})();
