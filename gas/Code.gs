// JP Nest Hub Manager — Apache-2.0. 인증 원문은 Script Properties에만 보관합니다.
// 관리자 인증: nest.cap89.com 구글 로그인 ID 토큰(GOOGLE_CLIENT_ID + ADMIN_EMAIL). 에이전트: AGENT_V2_KEY_SHA256.
const DB_ID = '1J_WjTXT9CelQvxBEBpR8NEIOFHzhIx9EadJ7Kq1oXBU';
const TABLES = {Devices:['id','name','ip','url','recastMinutes','nextCast','enabled'], Favorites:['id','name','url'], Commands:['id','deviceId','action','payload','status','createdAt','leaseUntil','attempts','result','requestId'], Schedules:['id','deviceId','url','at','repeatMinutes','enabled'], Agents:['id','lastSeen','version'], HubMenu:['id','name','sub','url','icon','color','order'], PageData:['key','json','updatedAt','updatedBy']};
// 허브 전용 페이지(pages/) 내용: 관리 화면 '페이지 내용' 탭에서 저장, 허브 페이지는 ?page=키 로 공개 읽기
const PAGE_KEYS=['schedule','board','questions','steps'];
// 허브 시작 화면 사이트 목록 기본값 (HubMenu 시트가 비어 있을 때 사용)
const DEFAULT_HUB=[{id:'cap89',name:'CAP89',sub:'나의 웹 공간',url:'https://cap89.com/',icon:'⌂',color:'mint'},{id:'class',name:'수업 교실',sub:'배움이 시작되는 곳',url:'https://class.yulpo.es.kr/',icon:'▦',color:'peach'},{id:'gone',name:'G-ONE',sub:'즐겨 찾는 서비스',url:'https://gone.cap89.com/',icon:'◈',color:''},{id:'gas',name:'GAS LAB',sub:'앱과 도구 둘러보기',url:'https://gas.cap89.com/',icon:'⌘',color:''}];
const HUB_COLORS=['','blue','mint','peach','meet'];
function setupDatabase() {
  assertAdmin_();
  const db=SpreadsheetApp.openById(DB_ID);
  Object.keys(TABLES).forEach(n=>{let s=db.getSheetByName(n); if(!s){s=db.insertSheet(n);s.appendRow(TABLES[n]);s.setFrozenRows(1);} else if(s.getRange(1,1,1,TABLES[n].length).getValues()[0].join('|')!==TABLES[n].join('|')) throw Error(n+' 시트의 열 구성이 다릅니다. 기존 자료를 확인하세요.');});
  console.log('데이터베이스 구성 완료. 기존 시트와 데이터는 보존했습니다.');
}
function assertAdmin_(){
 const allowed=PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL');
 const email=Session.getActiveUser().getEmail().trim().toLowerCase();
 if(!allowed || !allowed.split(/[,\s]+/).map(x=>x.trim().toLowerCase()).includes(email))throw Error('허용된 관리자 Google 계정으로 로그인해 주세요.');
}
// nest.cap89.com 구글 로그인: ID 토큰을 검증하고 ADMIN_EMAIL(쉼표로 여러 개) 목록의 계정만 허용합니다.
function googleIdAuth_(t){
  if(typeof t!=='string'||!t||t.length>4096)throw Error('구글 로그인이 필요합니다.');
  const p=PropertiesService.getScriptProperties(),clientId=(p.getProperty('GOOGLE_CLIENT_ID')||'').trim(),allowed=(p.getProperty('ADMIN_EMAIL')||'').split(/[,\s]+/).map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!clientId||!allowed.length)throw Error('구글 로그인 설정이 필요합니다. 스크립트 속성 GOOGLE_CLIENT_ID와 ADMIN_EMAIL을 확인하세요.');
  const cache=CacheService.getScriptCache(),ck='gid:'+hash_(t),hit=cache.get(ck);if(hit)return hit;
  const res=UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(t),{muteHttpExceptions:true});
  if(res.getResponseCode()!==200)throw Error('구글 로그인이 만료되었습니다. 다시 로그인하세요.');
  const info=JSON.parse(res.getContentText()),email=String(info.email||'').toLowerCase(),exp=Number(info.exp)*1000;
  if(info.aud!==clientId||!['accounts.google.com','https://accounts.google.com'].includes(info.iss)||String(info.email_verified)!=='true'||!(exp>Date.now()))throw Error('구글 로그인이 만료되었습니다. 다시 로그인하세요.');
  if(!allowed.includes(email))throw Error('관리 권한이 없는 구글 계정입니다: '+email);
  cache.put(ck,email,Math.max(1,Math.min(21600,Math.floor((exp-Date.now())/1000)-30)));return email;
}
function doGet(e){
 if(e && e.parameter && e.parameter.health==='1')return json_({ok:true,service:'JP Nest Hub Manager',version:'2.6.0'});
 if(e && e.parameter && e.parameter.hub==='menu')return json_({ok:true,data:hubMenu_()});
 if(e && e.parameter && e.parameter.page){try{return json_({ok:true,data:pageData_(String(e.parameter.page))});}catch(err){return json_({ok:false,error:String(err.message||err)});}}
 try{assertAdmin_();return HtmlService.createHtmlOutputFromFile('Admin').setTitle('JP Nest Hub Manager').addMetaTag('viewport','width=device-width, initial-scale=1');}
 catch(err){return HtmlService.createHtmlOutput('<html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="font:18px/1.7 sans-serif;padding:40px"><h1>관리자 계정 확인</h1><p>허용된 Google 계정으로 로그인해야 제어할 수 있습니다.</p><p><a href="https://nest.cap89.com/" target="_top">시작 화면으로 돌아가기</a></p></body></html>');}
}
function adminApi(r){assertAdmin_();if(!r||['poll','ack'].includes(r.action))throw Error('지원하지 않는 관리자 요청');return api_(r,true);}
// nest.cap89.com 관리자 요청은 idToken(구글 로그인)으로 인증하고, 사용자 이메일을 화면에 표시합니다.
function doPost(e) { try {if(!e||!e.postData||e.postData.contents.length>60000)throw Error('요청 크기 오류');const request=JSON.parse(e.postData.contents);if(request.action==='hubMenu')return json_({ok:true,data:hubMenu_()});if(request.action==='hubExit')return json_({ok:true,data:hubExit_(request.device)});if(request.action==='hubSync')return json_({ok:true,data:hubSync_(request)});const g=['poll','ack'].includes(request.action)?false:googleIdAuth_(request.idToken);return json_({ok:true,data:api_(request,g)});}catch(err){return json_({ok:false,error:String(err.message||err)});} }
function json_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
function hash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');}
function auth_(r,role){const h=PropertiesService.getScriptProperties().getProperty(role+'_V2_KEY_SHA256');if(!h||typeof r.key!=='string'||r.key.length<32||hash_(r.key)!==h)throw Error('인증 실패: 관리자 또는 에이전트 키를 확인하세요.');}
function rows_(n){const s=SpreadsheetApp.openById(DB_ID).getSheetByName(n);if(!s)throw Error('데이터베이스 초기화가 필요합니다.');return s.getLastRow()<2?[]:s.getRange(2,1,s.getLastRow()-1,TABLES[n].length).getValues().map(row=>Object.fromEntries(TABLES[n].map((k,i)=>[k,row[i]])));}
function save_(n,rows){const s=SpreadsheetApp.openById(DB_ID).getSheetByName(n); if(s.getLastRow()>1)s.getRange(2,1,s.getLastRow()-1,TABLES[n].length).clearContent();if(rows.length)s.getRange(2,1,rows.length,TABLES[n].length).setValues(rows.map(r=>TABLES[n].map(k=>r[k]===undefined?'':r[k])));}
function id_(){return Utilities.getUuid();}
function text_(v,max){if(typeof v!=='string'||!v.trim()||v.length>max||/^[=+@\-]/.test(v))throw Error('이름 또는 입력값을 확인하세요.');return v.trim();}
function url_(v){if(typeof v!=='string'||v.length>2048||!/^https?:\/\/[^\s/@]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(v)||/[\u0000-\u001f]/.test(v))throw Error('HTTP(S) 웹 주소를 확인하세요.');return v;}
function ip_(v){const p=String(v).split('.').map(Number);if(p.length!==4||!/^\d+\.\d+\.\d+\.\d+$/.test(v)||p.some(x=>x<0||x>255)||!(p[0]===10||p[0]===192&&p[1]===168||p[0]===172&&p[1]>=16&&p[1]<=31))throw Error('내부 네트워크 IPv4 주소를 입력하세요.');return v;}
function num_(v,min,max){v=Number(v);if(!Number.isFinite(v)||v<min||v>max)throw Error('숫자 범위를 확인하세요.');return v;}
function enqueue_(commands,deviceId,action,payload,requestId){if(requestId&&commands.some(c=>c.requestId===requestId))return commands.find(c=>c.requestId===requestId).id;if(commands.filter(c=>['queued','running'].includes(c.status)).length>=100)throw Error('대기 명령이 너무 많습니다. 에이전트를 확인하세요.');const id=id_();commands.push({id,deviceId,action,payload:JSON.stringify(payload),status:'queued',createdAt:Date.now(),leaseUntil:0,attempts:0,result:'',requestId:requestId||id});return id;}
// ── 허브 시작 화면 메뉴(공개 읽기) ──
function hubMenu_(){const s=SpreadsheetApp.openById(DB_ID).getSheetByName('HubMenu');if(!s||s.getLastRow()<2)return DEFAULT_HUB;return rows_('HubMenu').filter(r=>r.name&&r.url).sort((a,b)=>Number(a.order)-Number(b.order)).map(r=>({id:String(r.id),name:String(r.name),sub:String(r.sub||''),url:String(r.url),icon:String(r.icon||'◇'),color:String(r.color||'')}));}
function pageData_(key){if(!PAGE_KEYS.includes(key))throw Error('알 수 없는 페이지');const s=SpreadsheetApp.openById(DB_ID).getSheetByName('PageData');if(!s||s.getLastRow()<2)return null;const r=rows_('PageData').find(x=>String(x.key)===key);if(!r||!r.json)return null;try{return JSON.parse(String(r.json));}catch(_){return null;}}
function allPageData_(){const o={};PAGE_KEYS.forEach(k=>o[k]=null);const s=SpreadsheetApp.openById(DB_ID).getSheetByName('PageData');if(!s||s.getLastRow()<2)return o;rows_('PageData').forEach(r=>{const k=String(r.key);if(PAGE_KEYS.includes(k)&&r.json){try{o[k]=JSON.parse(String(r.json));o[k]._updatedAt=Number(r.updatedAt)||0;}catch(_){}}});return o;}
// 문자열 길이·항목 수·깊이 제한, 제어 문자 제거 (시트에는 '{'로 시작하는 JSON 한 칸으로 저장)
function cleanPage_(v,depth){if(depth>6)throw Error('내용 구조가 너무 깊습니다.');if(v===null||typeof v==='boolean')return v;if(typeof v==='number'){if(!Number.isFinite(v))throw Error('숫자를 확인하세요.');return v;}
 if(typeof v==='string'){v=v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,400);return v;}
 if(Array.isArray(v)){if(v.length>120)throw Error('항목은 120개까지 저장할 수 있습니다.');return v.map(x=>cleanPage_(x,depth+1));}
 if(typeof v==='object'){const o={};Object.keys(v).slice(0,60).forEach(k=>{if(k.length<=40&&k!=='_updatedAt')o[k]=cleanPage_(v[k],depth+1);});return o;}return null;}
function savePageData_(key,data,who){if(!PAGE_KEYS.includes(key))throw Error('알 수 없는 페이지');if(!data||typeof data!=='object'||Array.isArray(data))throw Error('내용 형식을 확인하세요.');const clean=cleanPage_(data,0),json=JSON.stringify(clean);if(json.length>45000)throw Error('내용이 너무 깁니다.');ensureSheet_('PageData');const list=rows_('PageData').filter(r=>PAGE_KEYS.includes(String(r.key))&&String(r.key)!==key);list.push({key,json,updatedAt:Date.now(),updatedBy:who||''});save_('PageData',list);return clean;}
function ensureSheet_(n){const db=SpreadsheetApp.openById(DB_ID);let s=db.getSheetByName(n);if(!s){s=db.insertSheet(n);s.appendRow(TABLES[n]);s.setFrozenRows(1);}return s;}
function cleanHub_(list){if(!Array.isArray(list)||list.length>12)throw Error('사이트는 12개까지 등록할 수 있습니다.');return list.map((x,i)=>{x=x||{};const icon=String(x.icon||'◇').trim().slice(0,4)||'◇';if(/^[=+@\-]/.test(icon))throw Error('아이콘을 확인하세요.');return {id:x.id?String(x.id).slice(0,60):id_(),name:text_(x.name,30),sub:x.sub?text_(x.sub,40):'',url:url_(x.url),icon,color:HUB_COLORS.includes(x.color)?x.color:'',order:i+1};});}
// 화면 전송(수동·예약)은 먼저 '전송 종료'를 넣어 허브를 기본 화면으로 돌린 뒤 전송합니다. 다른 화면이 떠 있으면 전송이 무시되는 문제 대응. (자동 재전송은 화면 유지용이라 제외)
// 허브에서 시작 화면 주소를 전송할 때 기기 ID를 해시(#)로 붙여, 허브의 '구글 홈으로' 버튼이 어느 기기를 종료할지 알게 합니다.
function tagHub_(url,id){return /^https:\/\/nest\.cap89\.com\/(hub\.html|pages\/)/i.test(url)?url.split('#')[0]+'#device='+id:url;}
function stopDevice_(d,schedules,commands){d.recastMinutes=0;d.nextCast=0;schedules.filter(s=>s.deviceId===d.id).forEach(s=>s.enabled=false);commands.filter(c=>c.deviceId===d.id&&c.status==='queued'&&c.action==='cast').forEach(c=>c.status='cancelled');}
// 허브 화면의 '구글 홈으로' 버튼: 로그인 없이 기기 ID(추측하기 어려운 UUID)로 전송 종료만 요청할 수 있습니다.
function hubExit_(deviceId){
  if(typeof deviceId!=='string'||!/^[0-9a-f-]{36}$/i.test(deviceId))throw Error('관리자 화면에서 허브 시작 화면을 다시 전송해 주세요.');
  const cache=CacheService.getScriptCache(),ck='exit:'+deviceId;if(cache.get(ck))return {queued:true,repeat:true};
  const lock=LockService.getScriptLock();if(!lock.tryLock(15000))throw Error('처리 중입니다. 잠시 후 다시 시도하세요.');
  try{const devices=rows_('Devices'),commands=rows_('Commands'),schedules=rows_('Schedules'),d=devices.find(x=>x.id===deviceId);if(!d)throw Error('등록된 기기를 찾을 수 없습니다.');
    stopDevice_(d,schedules,commands);enqueue_(commands,d.id,'stop',{ip:d.ip},'hubExit:'+d.id+':'+Date.now());save_('Devices',devices);save_('Schedules',schedules);save_('Commands',commands);cache.put(ck,'1',20);return {queued:true};}
  finally{lock.releaseLock();}
}
// ── 실시간 화면 보기·원격 조작 ── 시트 대신 캐시만 써서 가볍게 처리합니다.
// 허브는 기기 ID로 자기 상태를 알리고 명령을 받아 가며, 상태 조회(live)와 명령(remote)은 구글 로그인한 관리자만 할 수 있습니다.
const LIVE_VIEWS=['home','clock','meet','site','page'],REMOTE_OPS=['home','clock','reload','open'];
function knownDevice_(id){
  if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))throw Error('기기를 찾을 수 없습니다.');
  const cache=CacheService.getScriptCache(),ck='dev:'+id;if(cache.get(ck))return id;
  if(!rows_('Devices').some(d=>d.id===id))throw Error('기기를 찾을 수 없습니다.');cache.put(ck,'1',600);return id;
}
function hubSync_(r){
  const id=knownDevice_(r.device),cache=CacheService.getScriptCache(),s=r.state||{},now=Date.now();let url='';try{if(s.url)url=url_(s.url);}catch(_){}
  cache.put('live:'+id,JSON.stringify({view:LIVE_VIEWS.includes(s.view)?s.view:'home',url,code:String(s.code||'').replace(/[^a-z]/g,'').slice(0,10),t:now}),600);
  const after=Number(r.after),cmds=r.after===null||!Number.isFinite(after)?[]:JSON.parse(cache.get('ctl:'+id)||'[]').filter(c=>c.n>after);
  return {now,watch:Boolean(cache.get('watch:'+id)),cmds};
}
function live_(r){const id=knownDevice_(r.deviceId),cache=CacheService.getScriptCache();cache.put('watch:'+id,'1',45);return {live:JSON.parse(cache.get('live:'+id)||'null'),now:Date.now()};}
function remote_(r){
  const id=knownDevice_(r.deviceId);if(!REMOTE_OPS.includes(r.op))throw Error('지원하지 않는 조작입니다.');const c={op:r.op};if(r.op==='open')c.url=url_(r.url);
  const lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('처리 중입니다. 잠시 후 다시 시도하세요.');
  try{const cache=CacheService.getScriptCache(),list=JSON.parse(cache.get('ctl:'+id)||'[]');c.n=Math.max(Date.now(),list.length?list[list.length-1].n+1:0);cache.put('ctl:'+id,JSON.stringify(list.concat(c).slice(-5)),120);return {n:c.n};}
  finally{lock.releaseLock();}
}
function api_(r,googleAuthorized){
  const agent=['poll','ack'].includes(r.action);if(agent)auth_(r,'AGENT');else{if(!googleAuthorized)throw Error('Google 관리자 인증이 필요합니다.');if(googleAuthorized===true)assertAdmin_();}
  if(r.action==='live')return live_(r);if(r.action==='remote')return remote_(r);
  const who=typeof googleAuthorized==='string'?googleAuthorized:'';
  const lock=LockService.getScriptLock();if(!lock.tryLock(15000))throw Error('처리 중입니다. 잠시 후 다시 시도하세요.');
  try {
    let devices=rows_('Devices'),commands=rows_('Commands'),schedules=rows_('Schedules');const now=Date.now();
    if(r.action==='state')return {devices,favorites:rows_('Favorites'),schedules,commands:commands.slice(-30).reverse(),agents:rows_('Agents'),hubMenu:hubMenu_(),serverTime:now,user:who};
    if(r.action==='saveDevice') {const d=r.device||{},item={id:d.id||id_(),name:text_(d.name,60),ip:ip_(d.ip),url:d.url?url_(d.url):'',recastMinutes:num_(d.recastMinutes||0,0,1440),nextCast:0,enabled:true};const old=devices.find(x=>x.id===item.id);if(old)Object.assign(old,item);else devices.push(item);save_('Devices',devices);return item;}
    if(r.action==='deleteDevice'){if(!devices.some(d=>d.id===r.id))throw Error('기기를 찾을 수 없습니다.');save_('Devices',devices.filter(d=>d.id!==r.id));save_('Schedules',schedules.filter(s=>s.deviceId!==r.id));commands.forEach(c=>{if(c.deviceId===r.id&&c.status==='queued')c.status='cancelled';});save_('Commands',commands);return true;}
    if(r.action==='saveFavorite'){const favorites=rows_('Favorites'),f=r.favorite||{},item={id:f.id||id_(),name:text_(f.name,60),url:url_(f.url)};const old=favorites.find(x=>x.id===item.id);if(old)Object.assign(old,item);else favorites.push(item);save_('Favorites',favorites);return item;}
    if(r.action==='pageData')return allPageData_();
    if(r.action==='savePageData')return savePageData_(String(r.key||''),r.data,who);
    if(r.action==='saveHubMenu'){const list=cleanHub_(r.items);ensureSheet_('HubMenu');save_('HubMenu',list);return hubMenu_();}
    if(r.action==='deleteFavorite'){save_('Favorites',rows_('Favorites').filter(f=>f.id!==r.id));return true;}
    if(r.action==='saveSchedule'){const s=r.schedule||{};if(!devices.some(d=>d.id===s.deviceId))throw Error('기기를 먼저 등록하세요.');const item={id:s.id||id_(),deviceId:s.deviceId,url:url_(s.url),at:num_(s.at,now+1000,now+366*86400000),repeatMinutes:num_(s.repeatMinutes||0,0,525600),enabled:true};if(item.repeatMinutes&&item.repeatMinutes<1)throw Error('반복은 1분 이상이어야 합니다.');const old=schedules.find(x=>x.id===item.id);if(old)Object.assign(old,item);else schedules.push(item);save_('Schedules',schedules);return item;}
    if(r.action==='deleteSchedule'){save_('Schedules',schedules.filter(s=>s.id!==r.id));return true;}
    if(r.action==='command'){
      const d=devices.find(x=>x.id===r.deviceId);if(!d)throw Error('기기를 선택하세요.');if(!['cast','stop','volume','status'].includes(r.command))throw Error('지원하지 않는 명령');
      const payload={ip:d.ip};if(r.command==='cast'){payload.url=tagHub_(url_(r.url),d.id);d.url=payload.url;d.recastMinutes=num_(r.recastMinutes||0,0,1440);d.nextCast=d.recastMinutes?now+d.recastMinutes*60000:0;}
      if(r.command==='stop'){stopDevice_(d,schedules,commands);save_('Schedules',schedules);}
      if(r.command==='volume')payload.volume=num_(r.volume,0,100);
      const rid=text_(r.requestId,100);if(r.command==='cast')enqueue_(commands,d.id,'stop',{ip:d.ip},rid+':pre');
      const id=enqueue_(commands,d.id,r.command,payload,rid);save_('Devices',devices);save_('Commands',commands);return {id};
    }
    if(r.action==='poll'){
      const agents=rows_('Agents');let a=agents.find(x=>x.id==='windows');if(!a){a={id:'windows'};agents.push(a);}a.lastSeen=now;a.version='2.0.0';save_('Agents',agents);
      commands.forEach(c=>{if(c.status==='running'&&Number(c.leaseUntil)<now){c.status='failed';c.result='실행 확인 시간이 초과되었습니다. 중복 실행 방지를 위해 자동 재시도하지 않습니다.';}});
      const pending=id=>commands.some(c=>c.deviceId===id&&['queued','running'].includes(c.status));
      schedules.filter(s=>s.enabled===true&&Number(s.at)<=now).forEach(s=>{const d=devices.find(x=>x.id===s.deviceId);if(!d){s.enabled=false;return;}if(!pending(d.id)){const u=tagHub_(s.url,d.id);enqueue_(commands,d.id,'stop',{ip:d.ip},'schedule:'+s.id+':'+s.at+':pre');enqueue_(commands,d.id,'cast',{ip:d.ip,url:u},'schedule:'+s.id+':'+s.at);d.url=u;if(Number(s.repeatMinutes)>0)s.at=now+Number(s.repeatMinutes)*60000;else s.enabled=false;}});
      devices.filter(d=>d.enabled===true&&Number(d.recastMinutes)>0&&d.url&&Number(d.nextCast)<=now).forEach(d=>{if(!pending(d.id)){enqueue_(commands,d.id,'cast',{ip:d.ip,url:d.url},'recast:'+d.id+':'+d.nextCast);d.nextCast=now+Number(d.recastMinutes)*60000;}});
      const next=commands.find(c=>c.status==='queued');if(next){next.status='running';next.leaseUntil=now+120000;next.attempts=Number(next.attempts)+1;}
      commands=commands.filter(c=>['queued','running'].includes(c.status)||now-Number(c.createdAt)<7*86400000).slice(-1000);
      save_('Devices',devices);save_('Schedules',schedules);save_('Commands',commands);return next?{...next,payload:JSON.parse(next.payload)}:null;
    }
    if(r.action==='ack'){const c=commands.find(x=>x.id===r.id);if(!c)throw Error('명령을 찾을 수 없습니다.');if(c.status==='running'){c.status=r.success===true?'done':'failed';c.result=String(r.result||'').slice(0,2000);save_('Commands',commands);}return true;}
    throw Error('알 수 없는 요청');
  }finally{lock.releaseLock();}
}
