'use strict';
/* 페이지 내용 탭: 허브 전용 페이지(pages/)의 시정표·전광판·오늘의 질문·활동 단계를 표로 고쳐 서버에 저장합니다.
   저장한 내용은 허브 페이지가 몇 분 안에 다시 읽어 갑니다. (app.js의 api·notify·expired 사용) */
(function(){
  const $=id=>document.getElementById(id);
  const WEEK=[['1','월'],['2','화'],['3','수'],['4','목'],['5','금'],['6','토'],['0','일']];
  const TONES=[['blue','파랑'],['mint','민트'],['amber','노랑'],['pink','분홍']];
  const PAGES={
    schedule:{label:'⏰ 시정표 시계',file:'clock.html',json:'data/schedule.json',sets:true,setLabel:'시정표',
      cols:[{k:'icon',l:'아이콘',w:'70px',ph:'📘'},{k:'name',l:'이름',w:'1.4fr',ph:'1교시'},{k:'start',l:'시작',w:'130px',t:'time'},{k:'end',l:'끝',w:'130px',t:'time'}],
      blank:()=>({icon:'📘',name:'',start:'09:00',end:'09:40'}),
      help:'교시 사이 빈 시간은 허브에서 자동으로 ‘쉬는 시간’으로 표시됩니다. 요일마다 쓸 시정표를 고를 수 있습니다.'},
    board:{label:'📣 학급 전광판',file:'board.html',json:'data/board.json',list:'messages',
      cols:[{k:'icon',l:'아이콘',w:'70px',ph:'📣'},{k:'tone',l:'색',w:'100px',t:'select',o:TONES},{k:'title',l:'제목',w:'0.8fr',ph:'알림'},{k:'text',l:'내용',w:'2.2fr',ph:'허브에 크게 보일 문장'},{k:'until',l:'표시 마감일 (선택)',w:'150px',t:'date'}],
      blank:()=>({icon:'📣',tone:'blue',title:'알림',text:'',until:''}),
      help:'마감일이 지난 소식은 허브에서 자동으로 빠집니다. 문장은 40자 안쪽이 가장 크게 보입니다.'},
    questions:{label:'💡 오늘의 질문',file:'question.html?delay=0',json:'data/questions.json',list:'questions',
      cols:[{k:'date',l:'날짜 지정 (선택)',w:'150px',t:'date'},{k:'q',l:'질문',w:'2.2fr',ph:'만약 …라면?'},{k:'hint',l:'생각 힌트 (선택)',w:'1.2fr',ph:'떠올려 볼 점'}],
      blank:()=>({date:'',q:'',hint:''}),
      help:'날짜를 정한 질문은 그날 먼저 나오고, 나머지는 날마다 하나씩 돌아가며 나옵니다.'},
    steps:{label:'🧭 활동 단계',file:'steps.html',json:'data/steps.json',sets:true,setLabel:'활동 묶음',
      cols:[{k:'icon',l:'아이콘',w:'70px',ph:'❓'},{k:'name',l:'단계 이름',w:'1.2fr',ph:'모둠 토의'},{k:'min',l:'분',w:'90px',t:'number'},{k:'tip',l:'안내 문구 (선택)',w:'1.6fr',ph:'무엇을 하는지 한 줄'}],
      blank:()=>({icon:'📌',name:'',min:5,tip:''}),
      help:'허브 메뉴나 화면 전송 주소에 ?set=묶음이름 을 붙이면 그 묶음으로 시작합니다.'}
  };
  let server=null,cur='schedule',draft={},saved={},setSel={},loading=false;
  const clone=o=>JSON.parse(JSON.stringify(o||null));
  const dirty=k=>{if(!draft[k])return false;const c=Object.assign({},draft[k]);delete c._from;return JSON.stringify(c)!==saved[k];};

  function el(tag,attrs,kids){const e=document.createElement(tag);Object.entries(attrs||{}).forEach(([k,v])=>{if(k==='on')Object.entries(v).forEach(([ev,f])=>e.addEventListener(ev,f));else if(k==='text')e.textContent=v;else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);});(kids||[]).forEach(c=>c&&e.append(c));return e;}

  // ---------- 불러오기 ----------
  async function fileDefault(k){try{const r=await fetch('pages/'+PAGES[k].json+'?t='+Date.now(),{cache:'no-store'});return await r.json();}catch(_){return null;}}
  function normalize(k,d){
    d=clone(d)||{};delete d._updatedAt;delete d.note;
    if(k==='schedule'){d.title=d.title||'우리 반 시정표';d.sets=d.sets&&typeof d.sets==='object'?d.sets:{'기본':[]};d.days=d.days||{};}
    if(k==='steps'){d.sets=d.sets&&typeof d.sets==='object'?d.sets:{'질문수업':[]};}
    if(k==='board'){d.title=d.title||'우리 반 소식';d.seconds=Number(d.seconds)||9;d.messages=Array.isArray(d.messages)?d.messages:[];}
    if(k==='questions'){d.questions=(Array.isArray(d.questions)?d.questions:[]).map(x=>({date:x.date||'',q:x.q||'',hint:x.hint||''}));}
    return d;
  }
  // 질문의 날짜는 MM-DD(해마다)도 허용하므로 날짜 칸에는 올해 날짜로 보여 줍니다
  function qDateIn(v){if(/^\d{2}-\d{2}$/.test(v||''))return new Date().getFullYear()+'-'+v;return v||'';}
  async function load(force){
    if(loading)return;loading=true;$('pdStatus').textContent='불러오는 중…';
    try{
      server=await api('pageData');
      for(const k of Object.keys(PAGES)){
        if(!force&&draft[k]&&dirty(k))continue;
        let d=server&&server[k];const fromServer=!!d;
        if(!d)d=await fileDefault(k);
        d=normalize(k,d);
        if(k==='questions')d.questions.forEach(x=>x.date=qDateIn(x.date));
        draft[k]=d;saved[k]=JSON.stringify(d);
        draft[k]._from=fromServer?'server':'file';
      }
      paint();
    }catch(e){
      if(typeof expired==='function'&&expired(e))return;
      $('pdStatus').textContent=/알 수 없는 요청/.test(e.message)?'⚠ 서버(구글 앱스 스크립트)를 2.5.0으로 업데이트해야 이 기능을 쓸 수 있습니다.':'⚠ '+e.message;
    }finally{loading=false;}
  }

  // ---------- 그리기 ----------
  function paint(){
    const k=cur,P=PAGES[k],d=draft[k],box=$('pdEditor');
    document.querySelectorAll('#pdPick button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)));
    if(!d){box.replaceChildren();return;}
    box.replaceChildren();
    box.append(el('p',{class:'muted pd-help',text:P.help}));
    // 상단 설정
    if(k==='schedule'||k==='board'){
      const top=el('div',{class:'inline'});
      top.append(field('화면 제목',input({value:d.title,maxlength:30,on:{input:e=>{d.title=e.target.value;mark();}}})));
      if(k==='board')top.append(field('넘김 간격(초)',input({type:'number',min:3,max:60,value:d.seconds,on:{input:e=>{d.seconds=Number(e.target.value)||9;mark();}}})));
      box.append(top);
    }
    let rows;
    if(P.sets){
      const names=Object.keys(d.sets);
      if(!setSel[k]||!d.sets[setSel[k]])setSel[k]=names[0]||'';
      const sel=el('select',{on:{change:e=>{setSel[k]=e.target.value;paint();}}},names.map(n=>el('option',{value:n,text:n},[])));sel.value=setSel[k];
      const bar=el('div',{class:'pd-setbar'},[
        field(P.setLabel+' 고르기',sel),
        el('div',{class:'pd-setbtns'},[
          btn('＋ 새 '+P.setLabel,async()=>{const n=await jpAsk({title:'새 '+P.setLabel+' 이름',value:'',hint:'예: '+(k==='schedule'?'단축수업':'모둠활동'),max:20,yes:'만들기'});if(!n||!n.trim())return;const nm=n.trim().slice(0,20);if(d.sets[nm])return notify('같은 이름이 있습니다.',true);const copy=setSel[k]&&d.sets[setSel[k]]?await jpAsk({title:'‘'+setSel[k]+'’ 내용을 복사해서 만들까요?',yes:'복사해서 만들기',no:'빈 채로 만들기'}):false;if(copy===null)return;d.sets[nm]=copy?clone(d.sets[setSel[k]]):[];setSel[k]=nm;mark();paint();}),
          btn('이름 바꾸기',async()=>{const old=setSel[k];if(!old)return;const n=await jpAsk({title:'‘'+old+'’의 새 이름',value:old,max:20,yes:'바꾸기'});if(!n||!n.trim()||n.trim()===old)return;const nm=n.trim().slice(0,20);if(d.sets[nm])return notify('같은 이름이 있습니다.',true);const o={};Object.keys(d.sets).forEach(x=>o[x===old?nm:x]=d.sets[x]);d.sets=o;if(d.days)Object.keys(d.days).forEach(w=>{if(d.days[w]===old)d.days[w]=nm;});setSel[k]=nm;mark();paint();}),
          btn('삭제',async()=>{const old=setSel[k];if(!old)return;if(Object.keys(d.sets).length<2)return notify('하나는 남겨 두어야 합니다.',true);if(!await jpAsk({title:'‘'+old+'’을(를) 지울까요?',sub:'저장을 눌러야 허브에 반영됩니다.',yes:'지우기',danger:true}))return;delete d.sets[old];if(d.days)Object.keys(d.days).forEach(w=>{if(d.days[w]===old)delete d.days[w];});setSel[k]='';mark();paint();})
        ])]);
      box.append(bar);
      if(k==='schedule'){
        const wk=el('div',{class:'pd-week'});
        WEEK.forEach(([n,lab])=>{const s=el('select',{on:{change:e=>{if(e.target.value)d.days[n]=e.target.value;else delete d.days[n];mark();}}},[el('option',{value:'',text:'쉬는 날'})].concat(names.map(x=>el('option',{value:x,text:x}))));s.value=d.days[n]||'';wk.append(field(lab+'요일',s));});
        box.append(el('p',{class:'pd-sub',text:'요일별로 쓸 시정표'}),wk);
      }
      rows=setSel[k]?d.sets[setSel[k]]:null;
      box.append(el('p',{class:'pd-sub',text:setSel[k]?'‘'+setSel[k]+'’ 내용':''}));
    }else rows=d[P.list];
    if(rows)box.append(table(P,rows));
    mark(true);
  }
  function field(label,control){return el('div',{class:'pd-field'},[el('label',{text:label}),control]);}
  function input(a){return el('input',a);}
  function btn(t,f,cls){return el('button',{type:'button',class:cls||'',text:t,on:{click:f}});}
  function table(P,rows){
    const wrap=el('div',{class:'pd-table'}),tmpl=P.cols.map(c=>c.w).join(' ')+' auto';
    wrap.append(el('div',{class:'pd-tr pd-th',style:'grid-template-columns:'+tmpl},P.cols.map(c=>el('span',{text:c.l})).concat([el('span',{text:''})])));
    rows.forEach((r,i)=>{
      const tr=el('div',{class:'pd-tr',style:'grid-template-columns:'+tmpl});
      P.cols.forEach(c=>{
        let ctl;
        if(c.t==='select'){ctl=el('select',{'aria-label':c.l},c.o.map(([v,l])=>el('option',{value:v,text:l})));ctl.value=r[c.k]||c.o[0][0];}
        else ctl=el('input',{type:c.t||'text','aria-label':c.l,placeholder:c.ph||'',value:r[c.k]==null?'':r[c.k],maxlength:c.t?false:(c.k==='icon'?4:c.k==='text'||c.k==='q'?120:60),min:c.t==='number'?1:false,max:c.t==='number'?180:false});
        ctl.addEventListener(c.t==='select'?'change':'input',e=>{r[c.k]=c.t==='number'?(Number(e.target.value)||0):e.target.value;mark();});
        tr.append(ctl);
      });
      tr.append(el('div',{class:'pd-rowbtns'},[
        btn('↑',()=>{if(i>0){[rows[i-1],rows[i]]=[rows[i],rows[i-1]];mark();paint();}}),
        btn('↓',()=>{if(i<rows.length-1){[rows[i+1],rows[i]]=[rows[i],rows[i+1]];mark();paint();}}),
        btn('✕',()=>{rows.splice(i,1);mark();paint();},'pd-del')]));
      wrap.append(tr);
    });
    if(!rows.length)wrap.append(el('p',{class:'empty',text:'아직 항목이 없습니다. 아래 ‘줄 추가’를 눌러 보세요.'}));
    wrap.append(btn('＋ 줄 추가',()=>{rows.push(P.blank());mark();paint();const trs=$('pdEditor').querySelectorAll('.pd-tr:not(.pd-th)'),last=trs[trs.length-1],f=last&&last.querySelector('input:not([type=date])');if(f)f.focus();},'pd-add'));
    return wrap;
  }
  function mark(){
    const k=cur,d=draft[k];if(!d)return;
    const isDirty=dirty(k);
    $('pdSave').disabled=!isDirty;$('pdReset').disabled=!isDirty;
    $('pdPreview').href='pages/'+PAGES[k].file;
    $('pdStatus').textContent=isDirty?'저장하지 않은 변경이 있습니다.':(d._from==='server'?'저장된 내용입니다. 허브는 몇 분 안에 새 내용을 불러옵니다.':'아직 저장한 적이 없어 기본 예시를 보여 줍니다. 고친 뒤 저장하세요.');
    document.querySelectorAll('#pdPick button').forEach(b=>b.classList.toggle('pd-dot',!!draft[b.dataset.k]&&dirty(b.dataset.k)));
  }

  // ---------- 저장 ----------
  function payload(k){
    const d=clone(draft[k]);delete d._from;
    const t=s=>String(s==null?'':s).trim();
    if(k==='schedule'){
      for(const [n,list] of Object.entries(d.sets)){
        d.sets[n]=list.filter(r=>t(r.name)).map(r=>({name:t(r.name),start:t(r.start),end:t(r.end),icon:t(r.icon)||'📘'}));
        for(const r of d.sets[n]){if(!/^\d{2}:\d{2}$/.test(r.start)||!/^\d{2}:\d{2}$/.test(r.end))throw Error('‘'+n+'’의 ‘'+r.name+'’ 시작·끝 시각을 확인하세요.');if(r.end<=r.start)throw Error('‘'+n+'’의 ‘'+r.name+'’ 끝 시각이 시작보다 빠릅니다.');}
        d.sets[n].sort((a,b)=>a.start<b.start?-1:1);
      }
    }
    if(k==='steps')for(const [n,list] of Object.entries(d.sets))d.sets[n]=list.filter(r=>t(r.name)).map(r=>({name:t(r.name),min:Math.max(1,Math.min(180,Number(r.min)||5)),icon:t(r.icon)||'📌',tip:t(r.tip)}));
    if(k==='board'){d.title=t(d.title);d.seconds=Math.max(3,Math.min(60,Number(d.seconds)||9));d.messages=d.messages.filter(m=>t(m.text)).map(m=>{const o={icon:t(m.icon)||'📣',tone:m.tone||'blue',title:t(m.title)||'알림',text:t(m.text)};if(t(m.until))o.until=t(m.until);return o;});}
    if(k==='questions')d.questions=d.questions.filter(x=>t(x.q)).map(x=>{const o={q:t(x.q)};if(t(x.hint))o.hint=t(x.hint);if(t(x.date))o.date=t(x.date);return o;});
    return d;
  }
  async function save(){
    const k=cur,b=$('pdSave');let data;
    try{data=payload(k);}catch(e){notify(e.message,true);return;}
    b.disabled=true;$('pdStatus').textContent='저장 중…';
    try{
      await api('savePageData',{key:k,data});
      const d=normalize(k,data);if(k==='questions')d.questions.forEach(x=>x.date=qDateIn(x.date));
      draft[k]=d;saved[k]=JSON.stringify(d);d._from='server';
      notify(PAGES[k].label.slice(2)+' 내용을 저장했습니다. 허브는 몇 분 안에 바뀝니다.');paint();
    }catch(e){if(typeof expired==='function'&&expired(e))return;notify(/알 수 없는 요청/.test(e.message)?'서버(구글 앱스 스크립트)를 2.5.0으로 업데이트해야 저장할 수 있습니다.':e.message,true);mark();}
  }

  // ---------- 연결 ----------
  document.querySelectorAll('#pdPick button').forEach(b=>b.addEventListener('click',()=>{cur=b.dataset.k;paint();}));
  $('pdSave').addEventListener('click',save);
  $('pdReset').addEventListener('click',()=>{const k=cur;const from=draft[k]&&draft[k]._from;draft[k]=JSON.parse(saved[k]);draft[k]._from=from;paint();});
  $('pdDefault').addEventListener('click',async()=>{if(!await jpAsk({title:'기본 예시로 바꿀까요?',sub:'지금 고치던 내용이 사라집니다. 저장을 눌러야 허브에 반영됩니다.',yes:'바꾸기'}))return;const k=cur,d=normalize(k,await fileDefault(k));if(k==='questions')d.questions.forEach(x=>x.date=qDateIn(x.date));d._from=draft[k]&&draft[k]._from;draft[k]=d;paint();});
  const tab=$('tab-pages');if(tab)tab.addEventListener('click',()=>{if(!server)load();});
  window.addEventListener('beforeunload',e=>{if(Object.keys(PAGES).some(k=>draft[k]&&dirty(k))){e.preventDefault();e.returnValue='';}});
})();
