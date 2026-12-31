// 전체 여행: 도시 고르기, 순서, 박 수, 도시 사이 이동. 도시 안 일정은 도시 화면에서 짜고 여기에는 금액만 올라온다.
const isB1Phone=()=>innerWidth<768;
let mapLarge=false;
$('#top').innerHTML='<div class="brand-pill"><a class="city" href="index.html">전체 여행</a><span class="brand-sep" aria-hidden="true"></span><span class="sub num hd2"></span></div><div class="top-actions"><button type="button" id="sync-btn" class="btn sync-btn">기기 연결</button><button type="button" class="btn main pk-open" data-open-picker>도시 고르기</button><button type="button" class="fs-btn" aria-label="전체화면으로 보기" aria-pressed="false" hidden></button><button type="button" class="theme-btn" aria-label="다크 모드로 전환" aria-pressed="false"></button></div>';
window.TripFullscreen?.mountToggle?.($('#top .fs-btn'));
window.TripTheme?.mountToggle?.($('#top .theme-btn'));
$('#trip').hidden=false;document.body.classList.add('tr');
function syncTripChrome(){
 const pk=$('#top .pk-open');
 if(pk){
  if(isB1Phone())pk.removeAttribute('data-open-picker');
  else pk.setAttribute('data-open-picker','');
 }
 const topEl=$('#top');
 if(topEl)topEl.classList.toggle('is-stuck',isB1Phone()&&!mapLarge&&scrollY>300);
}

const nm=c=>c==='family'?T.family.name:c==='home'?'한국':(T.cities[c]?.name||c);
const shortNm=c=>nm(c).split('·')[0];
const hideToast=()=>$('#toast')?.classList.remove('on');
const pt=c=>c==='family'?T.family:T.cities[c];
const countryOf=c=>c==='family'?'베트남':c==='home'?'한국':(T.cities[c]?.country||'');
const ALL_CITIES=Object.values(T.cities);
const COUNTRIES=[...new Set(ALL_CITIES.map(c=>c.country).filter(Boolean))];
const MAJOR=new Set(['대도시','중소도시']);

$('#trip').innerHTML='<div class="slim-sum num" aria-live="polite" hidden></div><div class="mw"><div class="mp map"></div><div class="map-scrim-top" aria-hidden="true"></div><button type="button" class="pane-tog r" data-fold="r"></button></div><section class="tl b1-sheet" aria-label="여행 일정"></section><nav class="thumb-dock" aria-label="전체 여행 주요 조작"><button type="button" class="dock-btn-secondary" data-open-reorder><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h12M4 10h12M4 14h8"/></svg><span>순서·박 수</span></button><button type="button" class="dock-btn-primary flex-1" data-open-picker><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg><span>도시 고르기</span></button></nav><aside class="picker" aria-label="도시 고르기" hidden></aside><aside class="reorder" aria-label="순서·박 수" hidden></aside>';
syncTripChrome();
const m=createMap($('.mp'),{zoomControl:false}).setView([12,103],5);
m.attributionControl.setPrefix('');
tiles(m,{overview:true});
L.control.zoom({position:'bottomright'}).addTo(m);
addMapToggle(m,$('.mw'));
window.TripLocate?.attach?.(m,$('.mw'),{minZoom:8,toast});
const gRail=L.layerGroup().addTo(m);
const gRoute=L.layerGroup().addTo(m);
const gCand=L.layerGroup().addTo(m);
const gStops=L.layerGroup().addTo(m);
const gHover=L.layerGroup().addTo(m);
window.TripTheme?.subscribe?.(()=>drawMapLayers());
new ResizeObserver(()=>m.invalidateSize({animate:false})).observe($('.mp'));
function applyTripFold(){const fr=getFold('tripR');$('#trip').classList.toggle('fold-r',fr);const br=$('#trip [data-fold="r"]');if(br){br.textContent=fr?'‹':'›';br.setAttribute('aria-label',fr?'여행 일정 펼치기':'여행 일정 접기');br.setAttribute('aria-expanded',String(!fr))}m.invalidateSize()}
function setTripFold(v){setFold('tripR',v);applyTripFold()}
applyTripFold();

let pickerOpen=false,reorderOpen=false,insertModalOpen=false,suppressTripClickUntil=0,gapIdx=null,qText='',selCountry='',onlyRail=false,showSmall=false,lastTimeline=null,pickerTrigger=null,reorderTrigger=null,insertTrigger=null,pendingInsertId=null,missExpanded=false;
const open=new Set();

/* E. 브라우저 뒤로가기: 공통 createOverlayHistory 사용 */
const overlayH=createOverlayHistory('tripOverlay',()=>{
 if(insertModalOpen){closeInsertModal(true);return}
 if(pickerOpen){closePicker(true);return}
 if(reorderOpen){closeReorder(true);return}
 if(mapLarge){setTripMapLarge(false,true);return}
});
const pushOverlayHist=name=>overlayH.push(name);
const popOverlayHist=()=>overlayH.pop();

function setTripMapLarge(on,fromPop=false){
 const next=Boolean(on)&&isB1Phone();
 const el=$('#trip');
 if(!el)return;
 for(const n of $$('.tl,.thumb-dock,.b1-trip-peek',el)){n.style.transform='';n.style.opacity=''}
 if(mapLarge===next)return;
 mapLarge=next;
 el.classList.toggle('map-lg',mapLarge);
 syncTripChrome();
 if(mapLarge)pushOverlayHist('map-lg');
 else if(!fromPop&&!pickerOpen&&!reorderOpen&&!insertModalOpen)popOverlayHist();
 m.invalidateSize({animate:false});
 drawMapLayers();
}
function bindTripSheetGesture(){
 const el=$('#trip');if(!el)return;
 let dg=null;
 el.addEventListener('pointerdown',e=>{
  if(!isB1Phone()||pickerOpen||reorderOpen||insertModalOpen||roDrag||e.button>0)return;
  if(!mapLarge){
   const grip=e.target.closest('.b1-trip-grip');
   if(!grip)return;
   const sheet=$('.tl',el);if(!sheet)return;
   dg={mode:'down',pid:e.pointerId,sheet,dock:$('.thumb-dock',el),startY:e.clientY,lastY:e.clientY,lastT:performance.now(),vy:0,moved:false};
   try{grip.setPointerCapture(e.pointerId)}catch{}
  }else{
   const peek=e.target.closest('.b1-trip-peek');
   if(!peek)return;
   dg={mode:'up',pid:e.pointerId,sheet:peek,startY:e.clientY,lastY:e.clientY,lastT:performance.now(),vy:0,moved:false};
   try{peek.setPointerCapture(e.pointerId)}catch{}
  }
 });
 el.addEventListener('pointermove',e=>{
  if(!dg||e.pointerId!==dg.pid)return;
  const dy=e.clientY-dg.startY;
  if(!dg.moved&&Math.abs(dy)<6)return;
  if(!dg.moved){
   dg.moved=true;
   el.classList.add('is-dragging');
   if(dg.mode==='down')m.invalidateSize({animate:false,pan:false});
  }
  const now=performance.now(),dt=Math.max(1,now-dg.lastT);
  dg.vy=(e.clientY-dg.lastY)/dt;dg.lastY=e.clientY;dg.lastT=now;
  if(dg.mode==='down'){
   const pull=Math.max(0,dy);
   dg.sheet.style.transform=pull?`translate3d(0,${Math.round(pull)}px,0)`:'';
   if(dg.dock){
    const p=Math.min(1,pull/160);
    dg.dock.style.transform=pull?`translate3d(0,${Math.round(p*88)}px,0)`:'';
    dg.dock.style.opacity=pull?String(Math.max(0,1-p*1.2)):'';
   }
  }else{
   const lift=Math.min(0,Math.max(-180,dy));
   dg.sheet.style.transform=lift?`translate3d(0,${Math.round(lift)}px,0)`:'';
  }
 });
 const finish=e=>{
  if(!dg||e.pointerId!==dg.pid)return;
  const d=dg;dg=null;
  el.classList.remove('is-dragging');
  d.sheet.style.transform='';
  if(d.dock){d.dock.style.transform='';d.dock.style.opacity=''}
  if(!d.moved)return;
  suppressTripClickUntil=performance.now()+220;
  const dy=e.clientY-d.startY;
  if(d.mode==='down'){
   if(e.type!=='pointercancel'&&(dy>=64||d.vy>0.35))setTripMapLarge(true);
   else m.invalidateSize({animate:false,pan:false});
  }else if(e.type!=='pointercancel'&&(dy<=-48||d.vy<-0.35)){
   setTripMapLarge(false);
  }
 };
 el.addEventListener('pointerup',finish);
 el.addEventListener('pointercancel',finish);
}
bindTripSheetGesture();

function countInRoute(id){let n=0;for(const s of S.stops)if(s.c===id)n++;return n}
function isInRoute(id){return countInRoute(id)>0}
function cardIdOf(i){return TripLogic.stopCardId(S.stops,i)}
function visitTag(stops,i){
 const c=stops[i]?.c;
 if(!c||c==='family')return '';
 let total=0,ord=0;
 for(let k=0;k<stops.length;k++){
  if(stops[k].c===c){total++;if(k<=i)ord++}
 }
 return total>1?`${ord}차`:'';
}
function ensureInsertModal(){
 let el=$('#insert-modal');
 if(!el){
  el=document.createElement('div');el.id='insert-modal';el.className='modal';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el)closeInsertModal()});
 }
 return el;
}
function closeInsertModal(fromPop=false){
 const el=$('#insert-modal');
 if(el&&!el.hidden){
  el.hidden=true;
  insertModalOpen=false;
  pendingInsertId=null;
  if(!fromPop&&!pickerOpen&&!reorderOpen)popOverlayHist();
 }
 if(insertTrigger&&insertTrigger.isConnected){insertTrigger.focus({preventScroll:true});insertTrigger=null}
 window.TripSync?.flushRedraw?.();
}
function openInsertModal(id,triggerEl=null){
 const c=T.cities[id];if(!c)return;
 if(triggerEl)insertTrigger=triggerEl;
 pendingInsertId=id;
 const el=ensureInsertModal();
 const bestIdx=TripLogic.bestInsertIndex(S.stops,pt(id),pt,{route:T.route,getCountry:countryOf});
 const existingCnt=countInRoute(id);
 const slots=[];
 for(let i=0;i<=S.stops.length;i++){
  const prevS=i>0?S.stops[i-1]:null,nextS=i<S.stops.length?S.stops[i]:null;
  const prevNm=prevS?`${i}. ${shortNm(prevS.c)}`:'';
  const nextNm=nextS?`${i+1}. ${shortNm(nextS.c)}`:'';
  const title=prevS&&nextS?`${prevNm} → ${nextNm} 사이`:prevS?`맨 뒤 (${prevNm} 뒤)`:`맨 앞 (${nextNm} 앞)`;
  const d=TripLogic.detourKm(prevS?pt(prevS.c):null,nextS?pt(nextS.c):null,pt(id));
  const sameAdj=prevS?.c===id||nextS?.c===id;
  const hint=sameAdj?'바로 옆에 같은 도시':detourText(d,Boolean(prevS),Boolean(nextS));
  const isRec=i===bestIdx&&!sameAdj;
  slots.push(`<button type="button" class="ins-it${isRec?' rec':''}" data-ins-at="${i}"><span class="ins-tx"><b>${esc(title)}</b><span class="sub sm num">${esc(hint)}</span></span>${isRec?'<span class="ins-badge">추천</span>':''}</button>`);
 }
 const subNote=existingCnt?`<p class="sub sm ins-sub">이미 일정에 ${existingCnt}번 들어 있습니다 · 한 번 더 넣을 자리를 고르세요.</p>`:`<p class="sub sm ins-sub">어느 도시 사이에 넣을지 고르세요.</p>`;
 el.innerHTML=`<div class="mbox ins-box" role="dialog" aria-modal="true" aria-label="${esc(c.name)} 넣을 위치 고르기"><h2>${esc(c.name)} 어디에 넣을까요?</h2>${subNote}<div class="ins-ls">${slots.join('')}</div><div class="macts"><button type="button" class="btn" data-ins-close>취소</button></div></div>`;
 el.hidden=false;
 insertModalOpen=true;
 pushOverlayHist('insert');
 const focusTarget=el.querySelector('.ins-it.rec')||el.querySelector('.ins-it');
 if(focusTarget){
  focusTarget.scrollIntoView({block:'center'});
  focusTarget.focus({preventScroll:true});
 }
}
function requestInsertCity(id,triggerEl=null){
 if(gapIdx!==null){insertCity(id,gapIdx);return}
 if(!S.stops.length){insertCity(id,0);return}
 openInsertModal(id,triggerEl);
}
function insertCity(id,atIdx){
 const res=TripLogic.insertCityInStops(S.stops,id,pt,atIdx,{route:T.route,getCountry:countryOf,allowDuplicate:true});
 if(!res.inserted)return;
 S.stops=res.stops;
 S.homeLeg=null;
 if(res.idx===S.stops.length-1)S.homeNight=null;
 const idx=res.idx;
 const prev=idx>0?shortNm(S.stops[idx-1].c):null;
 const next=idx<S.stops.length-1?shortNm(S.stops[idx+1].c):null;
 const where=prev&&next?`${prev}${eulReul(prev)==='을'?'과':'와'} ${next} 사이에`:prev?`${prev} 뒤에`:next?`${next} 앞에`:'일정에';
 toast(`${shortNm(id)}${eulReul(shortNm(id))} ${where} 넣었습니다`,{actionLabel:'위치 바꾸기',ms:5000,onAction:()=>openReorder()});
 if(gapIdx!==null){closePicker()}
 fit(again());
}
function removeCityAt(i){
 if(i<0||i>=S.stops.length||S.stops[i].c==='family')return;
 const snap={stops:S.stops.map(s=>({...s})),homeLeg:S.homeLeg,homeNight:S.homeNight};
 const [x]=S.stops.splice(i,1);
 S.stops.forEach(s=>s.leg=null);
 if(S.stops[i]&&'night'in S.stops[i])delete S.stops[i].night;
 if(i===S.stops.length)S.homeNight=null;
 S.homeLeg=null;
 toast(`${nm(x.c)} 뺌`,{actionLabel:'되돌리기',ms:6000,onAction:()=>{
  S.stops=snap.stops;
  S.homeLeg=snap.homeLeg;
  S.homeNight=snap.homeNight;
  fit(again());
  if(reorderOpen)drawReorderPanel();
 }});
 fit(again());
 if(reorderOpen)drawReorderPanel();
}
function removeCityById(id){
 const i=S.stops.findIndex(s=>s.c===id);
 if(i>=0)removeCityAt(i);
}

function detourText(d,hasA,hasB){
 const r=Math.round(d);
 if(hasA&&hasB)return r<=5?'거의 일직선':`약 ${r.toLocaleString()}km 돌아감(직선)`;
 return `약 ${r.toLocaleString()}km(직선)`;
}

function legCard(r,i,toId){
 const l=r.leg,fromId=r.prev,mv=r.mv?1:0;
 const fromPt=fromId==='home'?null:pt(fromId),toPt=toId==='home'?null:pt(toId);
 const legId=`leg-${i}`;
 const nightBtn=`<button type="button" class="leg-night ${mv?'on':''}" data-night="${i}" aria-pressed="${Boolean(mv)}">${mv?'야간 이동 1박':'슬리핑·야간 1박'}</button>`;
 const gapBtn=typeof i==='number'?`<button type="button" class="gap-add" data-gap="${i}">+ 사이에 넣기</button>`:`<button type="button" class="gap-add" data-gap="${S.stops.length}">+ 뒤에 넣기</button>`;
 const acts=`<div class="leg-acts">${nightBtn}${gapBtn}</div>`;
 if(!l){
  const parts=[fromPt&&toPt?`직선 약 ${Math.round(km(fromPt,toPt)).toLocaleString()}km`:'',mv?'이동하며 1박':''].filter(Boolean);
  const d=parts.length?`<span class="sub sm num leg-desc">${parts.join(' · ')}</span>`:'';
  const missHead=`<div class="leg-head b1-mob-only"><span class="leg-how">${toId==='home'?'귀국편 미정':'이동편 미정'}</span><b class="leg-mcost is-miss">값 없음</b></div>`;
  return `<div class="leg" id="${legId}"><i></i><div class="leg-body">${missHead}${d}${acts}</div></div>`;
 }
 const flt=isFlight(l)&&!/비행기/.test(l.how)?' <span class="flt">비행기</span>':'';
 const head=r.legs.length>1
  ?`<select data-leg="${i}" aria-label="이동편 고르기">${r.legs.map((x,n)=>`<option value="${n}" ${n===r.legIdx?'selected':''}>${esc(x.how)}${isFlight(x)&&!/비행기/.test(x.how)?' (비행기)':''}</option>`).join('')}</select>${flt}`
  :`<b>${esc(l.how)}${flt}</b>`;
 return `<div class="leg" id="${legId}"><i></i><div class="leg-body"><div class="leg-head">${head}<b class="leg-mcost num${l?.krw?'':' is-miss'}">${l?.krw?won(l.krw):'값 없음'}</b></div><span class="sub sm num leg-desc">${[l.time,l.text].filter(Boolean).map(esc).join(' · ')}${mv?' · 이동하며 1박':''}${l.src?` · <a href="${l.src}" target="_blank" rel="noopener">출처</a>`:''}</span>${acts}</div><b class="leg-dcost num">${l?.krw?won(l.krw):'값 없음'}</b></div>`;
}

/* H. 달력 바: 번호 속성 부여 후 폭에 안 맞으면 번호만 표시 */
function bar(t){
 const N=END-START,x=d=>(d-START)/N*100,b=[];
 t.stops.forEach((r,i)=>{
  const mvTo=r.s.c==='family'?r.due:r.arrive;
  if(r.mv>0&&mvTo!==null){
   const mvFrom=mvTo-r.mv;
   const mvTitle=`${nm(r.prev)} → ${nm(r.s.c)} 야간 이동 (${mdw(mvFrom)}~${mdw(mvTo)})`;
   b.push(`<a class="mv-bar" href="#leg-${i}" style="left:${x(mvFrom)}%;width:${x(mvTo)-x(mvFrom)}%" title="${esc(mvTitle)}" aria-label="${esc(mvTitle)}"><span>야간</span></a>`);
  }
  if(r.arrive===null||r.leave===null)return;
  const shortName=nm(r.s.c).split('·')[0],cid=cardIdOf(i);
  if(r.s.n===0){
   const full=`${nm(r.s.c)} ${mdw(r.arrive)} 당일치기`;
   b.push(`<a class="dt-bar" href="#${cid}" style="left:${x(r.arrive)}%" title="${esc(full)}" aria-label="${esc(full)}" data-num="${i+1}" data-nm="${esc(shortName)}"><span>${i+1}</span></a>`);
   return;
  }
  const full=`${nm(r.s.c)} ${mdw(r.arrive)}~${mdw(r.leave)}`;
  b.push(`<a class="${r.s.c==='family'?'fam':''}" href="#${cid}" style="left:${x(r.arrive)}%;width:${x(r.leave)-x(r.arrive)}%" title="${esc(full)}" aria-label="${esc(full)}" data-num="${i+1}" data-nm="${esc(shortName)}"><span>${esc(shortName)}</span></a>`);
 });
 if(t.home.mv>0&&t.home.arrive!==null){
  const mvFrom=t.home.arrive-t.home.mv;
  const mvTitle=`${nm(t.home.prev)} → 한국 야간 이동 (${mdw(mvFrom)}~${mdw(t.home.arrive)})`;
  b.push(`<a class="mv-bar" href="#leg-home" style="left:${x(mvFrom)}%;width:${x(t.home.arrive)-x(mvFrom)}%" title="${esc(mvTitle)}" aria-label="${esc(mvTitle)}"><span>야간</span></a>`);
 }
 const wk=[];for(let d=START;d<=END;d+=7)wk.push(`<i style="left:${x(d)}%">${md(d)}</i>`);
 return `<div class="bar" style="--n:${N}" aria-label="${N+1}일 달력">${b.join('')}</div><div class="wk num">${wk.join('')}</div>`;
}
function fitBarLabels(){
 const mob=isB1Phone();
 for(const a of $$('.bar a:not(.dt-bar):not(.mv-bar)')){
  const sp=a.querySelector('span');
  if(!sp)continue;
  if(mob){
   sp.textContent=a.dataset.num||'';
   continue;
  }
  sp.textContent=a.dataset.nm||'';
  if(sp.scrollWidth>a.clientWidth-6){
   sp.textContent=a.dataset.num||'';
  }
 }
}

function summaryStats(t){
 let city=0,move=0;
 for(const r of t.stops){
  if(r.leg?.krw)move+=r.leg.krw;
  if(r.s.c!=='family'){
   const k=cost(r.s.c,r.s.n);
   if(k&&r.s.n!==null)city+=k.sum;
  }
 }
 if(t.home.leg?.krw)move+=t.home.leg.krw;
 const all=city+move,over=all>T.budget;
 const missing=TripLogic.missingBudgetItems(t,T.cities,nm);
 return {city,move,all,over,missing};
}

function shortSummaryText(t,st){
 const {all,over,missing}=st;
 const hasMiss=missing.length>0;
 const costPart=hasMiss?`최소 약 ${won(all)}`:`약 ${won(all)}`;
 const leftPart=over
  ?`<b class="bad">${won(all-T.budget)} 넘음</b>${hasMiss?` · 빠진 값 ${missing.length}개`:''}`
  :hasMiss?`많아야 ${won(T.budget-all)} 남음 · 빠진 값 ${missing.length}개`:`${won(T.budget-all)} 남음`;
 const segPart=t.segs.length>1
  ?`앞 ${t.segs[0].left<0?`<b class="bad">${-t.segs[0].left}박 넘침</b>`:`${t.segs[0].left}박`} · 뒤 ${t.segs[1].left<0?`<b class="bad">${-t.segs[1].left}박 넘침</b>`:`${t.segs[1].left}박`}`
  :(t.segs[0].left<0?`<b class="bad">${-t.segs[0].left}박 넘침</b>`:`${t.segs[0].left}박 남음`);
 return `<span><b>${costPart}</b> · ${leftPart}</span><span class="slim-n">${segPart}</span>`;
}

function slimSummaryText(t,st){
 const {all,over,missing}=st;
 const hasMiss=missing.length>0;
 const costPart=hasMiss?`최소 ${won(all)}`:won(all);
 const leftPart=over
  ?`<b class="bad">${won(all-T.budget)} 넘음</b>`
  :hasMiss?`최대 ${won(T.budget-all)} 남음`:`${won(T.budget-all)} 남음`;
 const segPart=t.segs.length>1
  ?`앞 ${t.segs[0].left<0?`<b class="bad">${-t.segs[0].left}박 넘침</b>`:`${t.segs[0].left}박`} · 뒤 ${t.segs[1].left<0?`<b class="bad">${-t.segs[1].left}박 넘침</b>`:`${t.segs[1].left}박`}`
  :(t.segs[0].left<0?`<b class="bad">${-t.segs[0].left}박 넘침</b>`:`${t.segs[0].left}박 남음`);
 return `<span><b>${costPart}</b> · ${leftPart}</span><span class="slim-n">${segPart}</span>`;
}
function updateSlimBar(){
 syncTripChrome();
 const el=$('.slim-sum');
 if(!el)return;
 if(isB1Phone()||!phone()||pickerOpen||reorderOpen){el.hidden=true;return}
 const sumEl=$('.sum2');
 if(!sumEl){el.hidden=true;return}
 const topH=parseFloat(getComputedStyle(document.body).getPropertyValue('--h'))||56;
 const hide=sumEl.getBoundingClientRect().bottom>topH;
 el.hidden=hide;
}

function draw(){
 const t=timeline(),name=['가족 여행 전','가족 여행 뒤'];
 lastTimeline=t;
 const st=summaryStats(t);
 const {city,move,all,over,missing}=st;
 const chevSvg='<svg class="b1-chev" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>';
 const lockSvg='<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="2"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
 const rows=t.stops.map((r,i)=>{
  const c=r.s.c,cid=cardIdOf(i);
  if(c==='family')return legCard(r,i,c)+`<article class="tc fam" id="${cid}"><div class="tb"><div class="fam-top b1-mob-only"><span class="fam-badge">${lockSvg}<span class="num">${i+1} · 날짜 고정</span></span><span class="fam-nights num">${FAM[1]-FAM[0]}박</span></div><h2>${esc(T.family.name)}</h2><p class="num fam-desk-sub">${mdw(FAM[0])} ~ ${mdw(FAM[1])}, ${FAM[1]-FAM[0]}박 · 날짜 고정</p><p class="sub sm fam-desk-sub">${esc(T.family.note)}${r.due!==null&&r.due>FAM[0]?`</p><p class="bad sm">앞 일정대로면 ${mdw(r.due)}에 도착합니다. ${r.due-FAM[0]}박을 줄여야 합니다.`:''}</p><p class="fam-mob-sub num b1-mob-only">${mdw(FAM[0])} ~ ${mdw(FAM[1])} · ${esc(T.family.note)}</p></div></article>`;
  const C=T.cities[c],k=cost(c,r.s.n),n=r.s.n,vt=visitTag(S.stops,i);
  const D=C.data,cnt=k?.placed||0,img=D?.cover||C.photos?.[0],cityHref=vt?`index.html?c=${c}&stop=${i}#map`:`index.html?c=${c}#map`;
  const dateTxt=r.arrive===null?'앞 도시 박 수 미정':n===null?`${mdw(r.arrive)} 도착`:n===0?`${mdw(r.arrive)} 당일`:`${mdw(r.arrive)}~${mdw(r.leave)}`;
  const mobDateTxt=r.arrive===null?'앞 도시 박 수 미정':n===null?`${mdw(r.arrive)} 도착`:n===0?`${mdw(r.arrive)} 당일`:`${mdw(r.arrive)} ~ ${mdw(r.leave)}`;
  const mobSub=[mobDateTxt,C.country].filter(Boolean).join(' · ');
  const mobPrice=k?(n>0?`<b>약 ${won(k.sum)}</b><small>하루 ${won(k.sum/n)}</small>`:n===0?`<b>${k.sum?`약 ${won(k.sum)}`:'숙소 없음'}</b><small>당일치기</small>`:`<b>하루 약 ${won(k.perDay)}</b><small>1일 어림</small>`):'';
  const mediaOverlay=`<div class="stop-media-scrim" aria-hidden="true"></div><span class="stop-num-badge num" aria-hidden="true">${i+1}</span><div class="stop-media-info"><div class="stop-title-wrap"><strong class="stop-m-title">${esc(C.name)}${vt?` <span class="vt-tag">${esc(vt)}</span>`:''}</strong><p class="num">${esc(mobSub)}</p></div>${mobPrice?`<div class="stop-media-price num">${mobPrice}</div>`:''}</div>`;
  const mediaHtml=img?(D?`<a class="im" href="${cityHref}" aria-label="${esc(C.name)} 일정 짜기"><img src="${img}" alt="${esc(C.name)}">${mediaOverlay}</a>`:`<div class="im"><img src="${img}" alt="${esc(C.name)}">${mediaOverlay}</div>`):(D?`<a class="im no-photo" href="${cityHref}" aria-label="${esc(C.name)} 일정 짜기">${mediaOverlay}</a>`:`<div class="im no-photo">${mediaOverlay}</div>`);
  return legCard(r,i,c)+`<article class="tc" id="${cid}">${mediaHtml}<div class="tb"><div class="th"><div class="tc-hd"><h2>${esc(C.name)}${vt?` <span class="vt-tag">${esc(vt)}</span>`:''}</h2><span class="tc-dt num ${r.arrive===null?'sub':''}">${dateTxt}</span></div><span class="mv"><button type="button" data-mv="${i}" data-by="-1" aria-label="${esc(C.name)} 앞으로" ${i?'':'disabled'}>↑</button><button type="button" data-mv="${i}" data-by="1" aria-label="${esc(C.name)} 뒤로" ${i<t.stops.length-1?'':'disabled'}>↓</button><button type="button" data-rm="${i}" aria-label="${esc(C.name)} 빼기">✕</button></span></div>
   <div class="nt2"><div class="tc-step"><button type="button" data-n="${i}" data-by="-1" aria-label="${esc(C.name)} 하루 줄이기" ${n===null?'disabled':''}>−</button><output class="num">${n===null?'며칠?':n===0?'0박':n+'박'}</output><button type="button" data-n="${i}" data-by="1" aria-label="${esc(C.name)} 하루 늘리기">+</button></div><button type="button" class="dt-tog ${n===0?'on':''}" data-dt="${i}" aria-pressed="${n===0}">당일치기</button></div>
   ${k?`<div class="ct"><p class="tc-cost num">${n>0?`<b class="big">약 ${won(k.sum)}</b><span class="sub">하루 ${won(k.sum/n)}</span>`:n===0?`<b class="big">${k.sum?`약 ${won(k.sum)}`:'숙소 없음'}</b><span class="sub">당일치기</span>`:`<b class="big">하루 약 ${won(k.perDay)}</b><span class="sub">숙소·식비·오토바이</span>`}</p><a class="btn ${n!==null?'main':''} ${cnt?'is-planned':''}" href="${cityHref}"><span>${cnt?`일정 · ${cnt}곳`:'일정 짜기'}</span>${chevSvg}</a></div>${n!==null?`<details ${open.has(cid)?'open':''} data-c="${cid}"><summary>금액 내역<span class="b1-mob-only"> 보기</span></summary>${costRows(k)}</details>`:''}`:'<p class="sub sm">생활비 정보 없음</p>'}</div></article>`;
 }).join('');
 const un=S.stops.filter(s=>s.c!=='family'&&s.n===null&&T.cities[s.c]?.data);
 const hasMiss=missing.length>0;
 const headCost=hasMiss?`최소 약 ${won(all)}`:`약 ${won(all)}`;
 const budgetLine=over
  ?`<b class="bad">${won(all-T.budget)} 넘음</b>`
  :hasMiss?`<b class="honest">많아야 ${won(T.budget-all)} 남음</b>`:`<span class="sub">250만원 중 ${won(T.budget-all)} 남음</span>`;
 const missListHtml=hasMiss&&missExpanded?`<ul class="miss-ls">${missing.map(it=>`<li><button type="button" class="miss-btn" data-jump="${esc(it.targetId)}"><span class="miss-lb">${esc(it.label)}</span>${it.altText?`<span class="sub sm num">${esc(it.altText)}</span>`:'<span class="miss-go" aria-hidden="true">↗</span>'}</button></li>`).join('')}</ul>`:'';
 const movePct=Math.min(100,move/T.budget*100);
 const cityPct=Math.min(100-movePct,city/T.budget*100);
 const usedPct=Math.round(all/T.budget*100);
 const segGridHtml=`<div class="seg-grid num b1-mob-only${t.segs.length===1?' is-single':''}">${t.segs.map((s,i)=>`<div class="seg-box"><div class="seg-box-hd"><b>${t.segs.length>1?name[i]:'전체'}</b><span>${md(s.from)}–${md(s.to)}</span></div><div class="seg-box-val${s.left<0?' bad':''}">${s.left<0?`${-s.left}박 넘침`:s.left?`${s.left}박 남음`:'딱 맞음'}</div><div class="seg-box-sub">잘 밤 ${s.to-s.from-s.move}${s.move?` (이동 ${s.move}박 뺌)`:''}</div></div>`).join('')}</div>`;

 $('.hd2').textContent=`${md(START)}~${md(END)}`;
 const tripGripHtml=`<div class="b1-trip-grip b1-mob-only"><button type="button" class="b1-handle-btn" data-trip-sheet-toggle aria-label="지도 크게 보기"><span class="sheet-handle" aria-hidden="true"></span></button></div>`;
 const tripPeekHtml=`<div class="b1-trip-peek b1-mob-only"><button type="button" class="b1-handle-btn" data-trip-sheet-toggle aria-label="일정 보기"><span class="sheet-handle" aria-hidden="true"></span></button><button type="button" class="b1-peek-bar" data-trip-sheet-toggle><strong class="b1-trip-peek-title num">${esc(headCost)} · ${t.stops.length}곳</strong><span class="b1-peek-cta">일정 보기 ⌃</span></button></div>`;
 $('.tl').innerHTML=`${tripGripHtml}${tripPeekHtml}<div class="sum2"><div class="sum-top"><div class="sum-main num"><p class="budget-kicker b1-mob-only">${won(T.budget)} 예산 · 1명 기준 어림</p><b class="big2">${headCost}</b><span class="bud-line">${budgetLine}</span></div><button type="button" class="btn sum-ro" data-open-reorder>순서·박 수</button>${hasMiss?`<button type="button" class="miss-tog b1-mob-only" data-miss-tog aria-expanded="${missExpanded}">빠진 값 ${missing.length}개<i class="chev" aria-hidden="true"></i></button>`:''}</div><div class="pg" aria-hidden="true"><i style="width:${movePct}%"></i><i class="b" style="width:${cityPct}%"></i></div><div class="sum-meta num"><span class="sum-split"><span><i class="dot-c" aria-hidden="true"></i>도시 <b>${city?won(city):'미정'}</b></span><span><i class="dot-m" aria-hidden="true"></i>이동 <b>${won(move)}</b></span></span>${hasMiss?`<button type="button" class="miss-tog b1-desk-only" data-miss-tog aria-expanded="${missExpanded}">빠진 값 ${missing.length}개<i class="chev" aria-hidden="true"></i></button>`:''}<span class="budget-pct b1-mob-only">${usedPct}% 사용</span></div>${missListHtml}${un.length?`<p class="sum-un sm sub">박 수 미정 · ${un.map(s=>nm(s.c)).join(', ')}</p>`:''}</div>
 ${bar(t)}<div class="sg">${t.segs.map((s,i)=>`<p class="num sg-desk"><b>${t.segs.length>1?name[i]:'전체'}</b> ${md(s.from)}~${md(s.to)} · 잘 수 있는 밤 ${s.to-s.from-s.move}${s.move?` (이동 중 ${s.move}박은 뺌)`:''} · ${s.left<0?`<b class="bad">${-s.left}박 넘침</b>`:s.left?`<b>${s.left}박 남음</b>`:'<b>딱 맞음</b>'}</p>`).join('')}${segGridHtml}</div>
 <p class="hm num"><span class="anchor-dot" aria-hidden="true"></span><span>${mdw(START)} 한국 출발</span></p>${rows}${legCard({...t.home},'home','home')}<p class="hm num"><span class="anchor-dot" aria-hidden="true"></span><span>${mdw(END)} 한국 도착${t.home.arrive!==null&&t.home.arrive>END?` <span class="bad sm num">지금 일정대로면 ${mdw(t.home.arrive)}</span>`:''}</span></p>
 <div class="ad"><button type="button" class="btn main pk-open">도시 고르기</button></div><p class="sub sm trip-footnote">금액은 1명 기준 어림입니다. 여행자 보험, 비자, 통신, 기름값, ATM 수수료, 선물은 들어 있지 않습니다.</p>`;

 $('.slim-sum').innerHTML=slimSummaryText(t,st);
 fitBarLabels();
 updateSlimBar();

 const pts=t.stops.map(r=>[pt(r.s.c).lat,pt(r.s.c).lng]);
 drawMapLayers();
 if(pickerOpen)drawPickerList();
 return pts;
}

function boxesOverlap(a,b){return Math.abs(a[0]-b[0])<(a[2]+b[2])/2&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2}

/* 지도 위 경로 카드(겹침 회피, 자리 없으면 번호 점만) + 고를 수 있는 도시 점 */
function popupHtml(c){
 return cityPopupHtml(c,{added:isInRoute(c.id),addLabel:'넣기'});
}
function drawMapLayers(){
 const t=lastTimeline||timeline();
 window.TransitMap?.drawRail?.(m,gRail);
 gRoute.clearLayers();
 const pts=t.stops.map(r=>[pt(r.s.c).lat,pt(r.s.c).lng]);
 const mob=isB1Phone();
 if(pts.length>1){
  const dark=Boolean(window.TripTheme?.isDark?.());
  L.polyline(pts,{color:dark?'#0b0c0d':'#fff',weight:7,opacity:.9,interactive:false}).addTo(gRoute);
  L.polyline(pts,{color:dark?'#34d399':'#0b6e4f',weight:3.8,dashArray:mob?'6 7':'2 9',interactive:false}).addTo(gRoute);
 }
 const put=[];
 const sz=m.getSize(),mapSize={w:sz.x,h:sz.y};
 const avoidBoxes=mob
  ?[[sz.x/2,36,sz.x,72],[sz.x-36,sz.y-(mapLarge?174:126),68,196],[sz.x/2,sz.y-(mapLarge?46:18),sz.x,mapLarge?92:38]]
  :[[sz.x-32,sz.y-56,64,112],[65,sz.y-46,120,48]];
 const ptsPx=t.stops.map((r,i)=>m.latLngToContainerPoint(pts[i]));
 const dotBoxes=ptsPx.map(q=>[q.x,q.y,30,30]);
 t.stops.forEach((r,i)=>{
  const fam=r.s.c==='family',q=ptsPx[i];
  const label=nm(r.s.c).split('·')[0],d=r.arrive===null?'':r.leave===null?md(r.arrive)+'~':r.s.n===0?md(r.arrive)+' 당일':md(r.arrive)+'~'+md(r.leave);
  const cw=Math.min(132,Math.max(label.length*13,d.length*7)+46),ch=d?40:30;
  const otherDots=dotBoxes.filter((_,j)=>j!==i);
  const chosen=TripLogic.pickTripLabelDir(q,cw,ch,put,mapSize,avoidBoxes.concat(otherDots));
  let html;
  if(chosen){
   put.push([chosen[1],chosen[2],cw,ch]);
   html=`<div class="tp ${fam?'fam':''} ${chosen[0]}"><em>${i+1}</em><span>${esc(label)}${d?`<small class="num">${d}</small>`:''}</span></div>`;
  }else{
   html=`<div class="tp dot ${fam?'fam':''}"><em>${i+1}</em></div>`;
  }
  L.marker(pts[i],{title:nm(r.s.c),zIndexOffset:1000,icon:L.divIcon({className:'',iconSize:[0,0],html})}).on('click',()=>{
   if(pickerOpen)closePicker();
   if(reorderOpen)closeReorder();
   if(mapLarge)setTripMapLarge(false);
   const e=document.getElementById(cardIdOf(i));if(e){e.scrollIntoView({block:'center',behavior:'smooth'});e.classList.add('fl');setTimeout(()=>e.classList.remove('fl'),900)}
  }).addTo(gRoute);
 });
 for(const db of dotBoxes)put.push(db);

 gCand.clearLayers();
 const z=m.getZoom(),B=m.getBounds().pad(.1);
 const tierRank=k=>k==='대도시'?1:k==='중소도시'?2:3;
 const visible=ALL_CITIES.filter(c=>{
  if(isInRoute(c.id)||c.lat==null||c.lng==null)return false;
  if(!B.contains([c.lat,c.lng]))return false;
  if(z<=6)return c.kind==='대도시';
  if(z<=8)return MAJOR.has(c.kind);
  return true;
 }).sort((a,b)=>(Boolean(b.data)-Boolean(a.data))||(tierRank(a.kind)-tierRank(b.kind)));

 const allDotBoxes=[...dotBoxes];
 for(const c of visible){
  const q=m.latLngToContainerPoint([c.lat,c.lng]);
  allDotBoxes.push([q.x,q.y,14,14]);
  const nw=Math.min(110,c.name.length*11+18);
  const labelBox=[q.x+nw/2+4,q.y,nw,22];
  const showLabel=!put.some(p=>boxesOverlap(p,labelBox));
  if(showLabel)put.push(labelBox);
  put.push([q.x,q.y,14,14]);
  const mk=L.marker([c.lat,c.lng],{
   title:c.name,
   zIndexOffset:c.data?300:c.kind==='대도시'?200:100,
   icon:L.divIcon({className:'cdm',iconSize:[12,12],html:`<i class="${c.data?'ok':''}"></i>${showLabel?`<span>${esc(c.name)}</span>`:''}`})
  }).addTo(gCand);
  mk.on('click',()=>openMapPopup(m,[c.lat,c.lng],popupHtml(c),{maxWidth:270,className:'cp-wrap',autoPanPaddingTopLeft:mob?[10,68]:[8,8],autoPanPaddingBottomRight:mob?[64,48]:[56,24]}));
 }
 window.TransitMap?.drawStops?.(m,gStops,window.TRANSIT?.stops,{put,dotBoxes:allDotBoxes,showBusMinZoom:7,nameMinZoom:11});
}
m.on('moveend',drawMapLayers);m.on('railbase',()=>window.TransitMap?.drawRail?.(m,gRail));
$('.mp').addEventListener('click',e=>{
 const add=e.target.closest('[data-pop-add]');
 if(add){m.closePopup();requestInsertCity(add.dataset.popAdd);return}
 const rm=e.target.closest('[data-pop-rm]');
 if(rm){m.closePopup();removeCityById(rm.dataset.popRm);return}
});

function highlightCityOnMap(cid){
 gHover.clearLayers();
 if(!cid||phone())return;
 const c=T.cities[cid];
 if(!c||c.lat==null||c.lng==null)return;
 L.marker([c.lat,c.lng],{
  interactive:false,
  zIndexOffset:2000,
  icon:L.divIcon({className:'cdm-hi',iconSize:[16,16],html:`<i></i><span>${esc(c.name)}</span>`})
 }).addTo(gHover);
}

/* 도시 고르기 패널 */
function pickerTitle(){
 const hasA=gapIdx!==null&&gapIdx>0,hasB=gapIdx!==null&&gapIdx<S.stops.length;
 return gapIdx===null?'도시 고르기':hasA&&hasB?`${nm(S.stops[gapIdx-1].c)} → ${nm(S.stops[gapIdx].c)} 사이`:hasA?`${nm(S.stops[gapIdx-1].c)} 뒤`:`${nm(S.stops[gapIdx].c)} 앞`;
}
function openPicker(atGap=null,triggerEl=null){
 hideToast();
 if(mapLarge)setTripMapLarge(false,true);
 if(reorderOpen)closeReorder(true);
 if(triggerEl)pickerTrigger=triggerEl;
 if(getFold('tripR'))setTripFold(false);
 pickerOpen=true;gapIdx=atGap;qText='';showSmall=false;
 pushOverlayHist('picker');
 const el=$('.picker');
 el.hidden=false;
 $('.tl').hidden=!phone()?true:false;
 document.body.classList.add('pk-on');
 updateSlimBar();
 el.innerHTML=`<div class="pk-hd"><div><h2>${esc(pickerTitle())}</h2></div><button type="button" class="btn" data-pk-close aria-label="도시 고르기 닫기">닫기</button></div>
 <div class="pk-ft"><div class="pk-q"><input type="search" value="" placeholder="도시 이름 검색 (한국어·영문)" aria-label="도시 검색"><button type="button" class="pk-clr" data-pk-clr aria-label="검색어 지우기" hidden>✕</button></div><div class="pk-row"><select aria-label="나라 고르기"><option value="">모든 나라</option>${COUNTRIES.map(c=>`<option value="${esc(c)}" ${c===selCountry?'selected':''}>${esc(c)}</option>`).join('')}</select><button type="button" class="btn ${onlyRail?'on':''}" data-pk-rail aria-pressed="${onlyRail}">기차역 있는 곳만</button></div></div>
 <div class="pk-ls"></div>`;
 drawPickerList();
 if(gapIdx!==null){
  const hasA=gapIdx>0,hasB=gapIdx<S.stops.length;
  const ptA=hasA?pt(S.stops[gapIdx-1].c):null,ptB=hasB?pt(S.stops[gapIdx].c):null;
  if(ptA&&ptB)m.fitBounds(L.latLngBounds([[ptA.lat,ptA.lng],[ptB.lat,ptB.lng]]).pad(.35),{maxZoom:8});
  else if(ptA||ptB){const p=ptA||ptB;m.setView([p.lat,p.lng],7)}
 }
 if(!phone())$('.picker input[type="search"]')?.focus();
}
function closePicker(fromPop=false){
 if(!pickerOpen)return;
 pickerOpen=false;gapIdx=null;
 gHover.clearLayers();
 $('.picker').hidden=true;
 if(!reorderOpen){
  $('.tl').hidden=false;
  document.body.classList.remove('pk-on');
  if(!fromPop)popOverlayHist();
 }
 updateSlimBar();
 if(pickerTrigger&&pickerTrigger.isConnected){pickerTrigger.focus({preventScroll:true});pickerTrigger=null}
 window.TripSync?.flushRedraw?.();
}
function cityCard(c,detour,hasA,hasB){
 const cnt=countInRoute(c.id);
 const img=c.photos?.[0]?`<div class="pk-im"><img loading="lazy" src="${c.photos[0]}" alt="${esc(c.name)}"></div>`:`<div class="pk-im"><span class="none">${esc(c.country)}</span></div>`;
 const inRouteNote=cnt>1?`일정에 ${cnt}번`:cnt===1?'일정에 있음':'';
 const meta=[c.country,c.rail?'기차역':'',c.data?'도시 화면 있음':'',inRouteNote,gapIdx===null&&isFamilyCity(c)?'가족 여행에 있음':'',detour!=null?detourText(detour,hasA,hasB):''].filter(Boolean).join(' · ');
 return `<article class="pk-c" data-cid="${esc(c.id)}" tabindex="0">${img}<div class="pk-bd"><b>${esc(c.name)}</b><span class="sub sm num">${esc(meta)}</span>${c.desc?`<p class="sm sub pk-d">${esc(c.desc)}</p>`:''}</div><div class="pk-bt">${cnt>0?`<button type="button" class="btn" data-pk-add="${c.id}">또 넣기</button>`:`<button type="button" class="btn main" data-pk-add="${c.id}">넣기</button>`}</div></article>`;
}
function drawPickerList(){
 const el=$('.picker'),ls=el?.querySelector('.pk-ls');
 if(!ls)return;
 const clr=el.querySelector('[data-pk-clr]');
 if(clr)clr.hidden=!qText;
 const hasA=gapIdx!==null&&gapIdx>0,hasB=gapIdx!==null&&gapIdx<S.stops.length;
 const ptA=hasA?pt(S.stops[gapIdx-1].c):null,ptB=hasB?pt(S.stops[gapIdx].c):null;
 const q=qText.trim();
 let list=ALL_CITIES.filter(c=>{
  if(selCountry&&c.country!==selCountry)return false;
  if(onlyRail&&!c.rail)return false;
  return TripLogic.matchesCityQuery(c,q);
 });
 if(gapIdx!==null){
  const adj=new Set([S.stops[gapIdx-1]?.c,S.stops[gapIdx]?.c].filter(Boolean));
  list=filterGapCandidates(list,adj);
 }
 let smallCount=0;
 if(!q&&!showSmall){
  const major=list.filter(c=>MAJOR.has(c.kind)||Boolean(c.data));
  smallCount=list.length-major.length;
  list=major;
 }
 let bodyHtml='';
 if(!list.length){
  const hasFilter=Boolean(selCountry||onlyRail);
  bodyHtml=`<div class="pk-empty"><p class="sub">조건에 맞는 도시가 없습니다.</p><div class="pk-empty-a">${q?'<button type="button" class="btn" data-pk-clr>검색 지우기</button>':''}${hasFilter?'<button type="button" class="btn" data-pk-reset>조건 지우기</button>':''}</div></div>`;
 }else if(gapIdx!==null){
  const sorted=sortCandidatesForGap(list,ptA,ptB);
  bodyHtml=sorted.map(c=>cityCard(c,c.detour,hasA,hasB)).join('');
 }else{
  const groups=new Map();
  for(const c of list){
   const r=c.region||c.country||'기타';
   if(!groups.has(r))groups.set(r,[]);
   groups.get(r).push(c);
  }
  for(const [reg,items] of groups){
   bodyHtml+=`<h3 class="pk-g">${esc(reg)} <span class="num">${items.length}</span></h3>`+items.map(c=>cityCard(c,null,false,false)).join('');
  }
 }
 const moreBtn=smallCount>0?`<button type="button" class="btn pk-more" data-pk-more>작은 도시·마을 더 보기 (${smallCount}곳)</button>`:'';
 const prevScroll=ls.scrollTop;
 ls.innerHTML=`${bodyHtml}${moreBtn}`;
 ls.scrollTop=prevScroll;
}

/* A2. 순서·박 수 패널 */
function openReorder(triggerEl=null){
 hideToast();
 if(mapLarge)setTripMapLarge(false,true);
 if(pickerOpen)closePicker(true);
 if(triggerEl)reorderTrigger=triggerEl;
 if(getFold('tripR'))setTripFold(false);
 reorderOpen=true;
 pushOverlayHist('reorder');
 const el=$('.reorder');
 el.hidden=false;
 $('.tl').hidden=!phone()?true:false;
 document.body.classList.add('pk-on');
 updateSlimBar();
 el.innerHTML=`<div class="pk-hd"><div><h2>순서·박 수</h2></div><button type="button" class="btn" data-ro-close aria-label="순서·박 수 닫기">닫기</button></div><div class="ro-sum num"></div><div class="ro-ls"></div>`;
 drawReorderPanel();
 el.querySelector('.ro-h')?.focus();
}
function closeReorder(fromPop=false){
 if(!reorderOpen)return;
 reorderOpen=false;
 $('.reorder').hidden=true;
 if(!pickerOpen){
  $('.tl').hidden=false;
  document.body.classList.remove('pk-on');
  if(!fromPop)popOverlayHist();
 }
 updateSlimBar();
 if(reorderTrigger&&reorderTrigger.isConnected){reorderTrigger.focus({preventScroll:true});reorderTrigger=null}
 window.TripSync?.flushRedraw?.();
}
function drawReorderPanel(dragIdx=-1){
 const el=$('.reorder');
 if(!el||el.hidden)return;
 const t=lastTimeline||timeline();
 const st=summaryStats(t);
 const sumEl=el.querySelector('.ro-sum');
 if(sumEl)sumEl.innerHTML=shortSummaryText(t,st);
 const ls=el.querySelector('.ro-ls');
 if(!ls)return;
 const prevScroll=ls.scrollTop;
 ls.innerHTML=t.stops.map((r,i)=>{
  const c=r.s.c,fam=c==='family',n=r.s.n,vt=visitTag(S.stops,i);
  const dateStr=fam?`${md(FAM[0])}~${md(FAM[1])} · 고정`:r.arrive===null?'날짜 미정':n===null?`${md(r.arrive)} 도착`:n===0?`${md(r.arrive)} 당일`:`${md(r.arrive)}~${md(r.leave)}`;
  return `<div class="ro-r ${fam?'fam':''} ${i===dragIdx?'dragging':''}" data-ro-i="${i}">
   <button type="button" class="ro-h" data-ro-h="${i}" aria-label="${esc(nm(c))} 순서 옮기기 (위아래 화살표나 끌기)">⋮⋮</button>
   <em class="ro-num num">${i+1}</em>
   <div class="ro-info"><b>${esc(nm(c))}${vt?` <span class="vt-tag">${esc(vt)}</span>`:''}</b><span class="sub sm num">${esc(dateStr)}</span></div>
   ${fam?'<span class="ro-fix sub sm">고정</span>':`<div class="ro-nt"><button type="button" data-ro-n="${i}" data-by="-1" aria-label="${esc(nm(c))} 하루 줄이기" ${n===null?'disabled':''}>−</button><output class="num">${n===null?'며칠?':n===0?'당일':n+'박'}</output><button type="button" data-ro-n="${i}" data-by="1" aria-label="${esc(nm(c))} 하루 늘리기">+</button><button type="button" class="ro-rm" data-ro-rm="${i}" aria-label="${esc(nm(c))} 빼기">✕</button></div>`}
  </div>`;
 }).join('');
 ls.scrollTop=prevScroll;
}

/* Pointer Events 드래그 정렬: 드래그 중에는 행을 다시 그리지 않고 형제 노드만 옮겨 포인터 캡처를 유지한다 */
let roDrag=null;
function syncReorderInPlace(){
 const el=$('.reorder');
 if(!el||el.hidden)return;
 const t=lastTimeline||timeline();
 const st=summaryStats(t);
 const sumEl=el.querySelector('.ro-sum');
 if(sumEl)sumEl.innerHTML=shortSummaryText(t,st);
 const rows=[...(el.querySelector('.ro-ls')?.children||[])];
 t.stops.forEach((r,i)=>{
  const row=rows[i];
  if(!row)return;
  const c=r.s.c,fam=c==='family',n=r.s.n;
  row.dataset.roI=String(i);
  const h=row.querySelector('.ro-h');
  if(h)h.dataset.roH=String(i);
  const numEl=row.querySelector('.ro-num');
  if(numEl)numEl.textContent=String(i+1);
  const dateEl=row.querySelector('.ro-info span');
  if(dateEl)dateEl.textContent=fam?`${md(FAM[0])}~${md(FAM[1])} · 고정`:r.arrive===null?'날짜 미정':n===null?`${md(r.arrive)} 도착`:n===0?`${md(r.arrive)} 당일`:`${md(r.arrive)}~${md(r.leave)}`;
  row.querySelectorAll('[data-ro-n]').forEach(b=>{b.dataset.roN=String(i)});
  const rm=row.querySelector('[data-ro-rm]');
  if(rm)rm.dataset.roRm=String(i);
 });
}
function snapLegPrevs(){return {prevs:new Map(S.stops.map((s,i)=>[s,i?S.stops[i-1].c:'home'])),last:S.stops.at(-1)?.c||'home'}}
function clearChangedLegs(before){
 S.stops.forEach((s,i)=>{
  s.leg=null;
  const p=i?S.stops[i-1].c:'home';
  if(before.prevs.get(s)!==p)delete s.night;
 });
 S.homeLeg=null;
 if((S.stops.at(-1)?.c||'home')!==before.last)S.homeNight=null;
}
function stepRoDrag(clientY){
 if(!roDrag)return;
 const ls=$('.reorder .ro-ls');
 if(!ls)return;
 const before=snapLegPrevs();
 let changed=false;
 while(roDrag.idx>0){
  const prevRow=ls.children[roDrag.idx-1];
  const r=prevRow.getBoundingClientRect();
  if(clientY<r.top+r.height/2){
   [S.stops[roDrag.idx-1],S.stops[roDrag.idx]]=[S.stops[roDrag.idx],S.stops[roDrag.idx-1]];
   ls.insertBefore(prevRow,roDrag.rowEl.nextSibling);
   roDrag.idx--;
   changed=true;
  }else break;
 }
 while(roDrag.idx<ls.children.length-1){
  const nextRow=ls.children[roDrag.idx+1];
  const r=nextRow.getBoundingClientRect();
  if(clientY>r.top+r.height/2){
   [S.stops[roDrag.idx+1],S.stops[roDrag.idx]]=[S.stops[roDrag.idx],S.stops[roDrag.idx+1]];
   ls.insertBefore(nextRow,roDrag.rowEl);
   roDrag.idx++;
   changed=true;
  }else break;
 }
 if(changed){
  clearChangedLegs(before);
  again();
  syncReorderInPlace();
 }
}
function stopRoDrag(){
 if(!roDrag)return;
 if(roDrag.timer)clearInterval(roDrag.timer);
 roDrag.rowEl?.classList.remove('dragging');
 roDrag=null;
 drawReorderPanel(-1);
 fit(again());
 window.TripSync?.flushRedraw?.();
}
$('.reorder').addEventListener('pointerdown',e=>{
 const h=e.target.closest('.ro-h');
 if(!h)return;
 e.preventDefault();
 const rowEl=h.closest('.ro-r');
 if(!rowEl)return;
 const idx=+h.dataset.roH;
 const ls=$('.reorder .ro-ls');
 try{h.setPointerCapture(e.pointerId)}catch{}
 rowEl.classList.add('dragging');
 roDrag={idx,pid:e.pointerId,y:e.clientY,rowEl,timer:null};
 roDrag.timer=setInterval(()=>{
  if(!roDrag||!ls)return;
  const r=ls.getBoundingClientRect();
  let scrolled=false;
  if(roDrag.y<r.top+48){ls.scrollTop-=10;scrolled=true}
  else if(roDrag.y>r.bottom-48){ls.scrollTop+=10;scrolled=true}
  if(scrolled)stepRoDrag(roDrag.y);
 },30);
});
$('.reorder').addEventListener('pointermove',e=>{
 if(!roDrag||e.pointerId!==roDrag.pid)return;
 roDrag.y=e.clientY;
 stepRoDrag(e.clientY);
});
$('.reorder').addEventListener('pointerup',e=>{if(roDrag&&e.pointerId===roDrag.pid)stopRoDrag()});
$('.reorder').addEventListener('pointercancel',e=>{if(roDrag&&e.pointerId===roDrag.pid)stopRoDrag()});
$('.reorder').addEventListener('lostpointercapture',e=>{if(roDrag&&e.pointerId===roDrag.pid)stopRoDrag()});
$('.reorder').addEventListener('keydown',e=>{
 const h=e.target.closest('.ro-h');
 if(!h)return;
 if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
 e.preventDefault();
 const i=+h.dataset.roH,by=e.key==='ArrowUp'?-1:1,j=i+by;
 if(j<0||j>=S.stops.length)return;
 const before=snapLegPrevs();
 [S.stops[i],S.stops[j]]=[S.stops[j],S.stops[i]];
 clearChangedLegs(before);
 fit(again());
 drawReorderPanel(-1);
 $(`.reorder [data-ro-h="${j}"]`)?.focus({preventScroll:true});
});
$('.reorder').addEventListener('click',e=>{
 const rb=e.target.closest('[data-ro-rm]');
 if(rb){removeCityAt(+rb.dataset.roRm);return}
 const nb=e.target.closest('[data-ro-n]');
 if(!nb)return;
 const i=+nb.dataset.roN,by=+nb.dataset.by;
 const s=S.stops[i];
 s.n=TripLogic.stepNights(s.n,by);
 again();
 drawReorderPanel(-1);
 $(`.reorder [data-ro-n="${i}"][data-by="${by}"]`)?.focus({preventScroll:true});
});

const again=()=>{save();const s=$('.tl').scrollTop,y=scrollY;const p=draw();$('.tl').scrollTop=s;scrollTo(0,y);return p};
const SEA_BOUNDS=[[1,97],[21,110]];
const fit=(p,anim=true)=>{
 if(p.length<2)return m.fitBounds(SEA_BOUNDS,{padding:[20,20],animate:anim});
 const mob=isB1Phone();
 return m.fitBounds(L.latLngBounds(p).pad(mob?.12:.08),{
  maxZoom:7,
  paddingTopLeft:mob?[28,74]:[24,28],
  paddingBottomRight:mob?[64,58]:[24,44],
  animate:anim
 });
};
fit(draw(),false);
window.TripSync?.init?.({
 onRedraw:()=>{const s=$('.tl').scrollTop;draw();$('.tl').scrollTop=s},
 canRedraw:()=>!pickerOpen&&!reorderOpen&&!insertModalOpen&&!roDrag,
});

window.addEventListener('scroll',updateSlimBar,{passive:true});
window.addEventListener('resize',()=>{if(!isB1Phone()&&mapLarge)setTripMapLarge(false,true);fitBarLabels();updateSlimBar()});

document.addEventListener('click',e=>{
 if(performance.now()<suppressTripClickUntil&&(e.target.closest('.b1-trip-grip')||e.target.closest('.b1-trip-peek'))){e.preventDefault();e.stopPropagation();return}
 if(e.target.closest('[data-trip-sheet-toggle]')){setTripMapLarge(!mapLarge);return}
 if(e.target.closest('[data-fold="r"]')){setTripFold(!getFold('tripR'));return}
 const openBtn=e.target.closest('[data-open-picker], .pk-open');
 if(openBtn){openPicker(null,openBtn);return}
 const roBtn=e.target.closest('[data-open-reorder]');
 if(roBtn){openReorder(roBtn);return}
 const gBtn=e.target.closest('[data-gap]');
 if(gBtn){openPicker(+gBtn.dataset.gap,gBtn);return}
 if(e.target.closest('[data-pk-close]')){closePicker();return}
 if(e.target.closest('[data-ro-close]')){closeReorder();return}
 if(e.target.closest('[data-pk-clr]')){
  qText='';
  const inp=$('.picker input[type="search"]');
  if(inp){inp.value='';inp.focus()}
  drawPickerList();
  return;
 }
 if(e.target.closest('[data-pk-reset]')){
  selCountry='';onlyRail=false;
  const sel=$('.picker select');if(sel)sel.value='';
  const rb=$('.picker [data-pk-rail]');if(rb){rb.classList.remove('on');rb.setAttribute('aria-pressed','false')}
  drawPickerList();
  return;
 }
 const railBtn=e.target.closest('[data-pk-rail]');
 if(railBtn){onlyRail=!onlyRail;railBtn.classList.toggle('on',onlyRail);railBtn.setAttribute('aria-pressed',String(onlyRail));drawPickerList();return}
 if(e.target.closest('[data-pk-more]')){showSmall=true;drawPickerList();return}
 if(e.target.closest('[data-ins-close]')){closeInsertModal();return}
 const insAt=e.target.closest('[data-ins-at]');
 if(insAt&&pendingInsertId){const id=pendingInsertId,at=+insAt.dataset.insAt;closeInsertModal();insertCity(id,at);return}
 const add=e.target.closest('[data-pk-add]');
 if(add){requestInsertCity(add.dataset.pkAdd,add);return}
 const rm=e.target.closest('[data-pk-rm]');
 if(rm){removeCityById(rm.dataset.pkRm);return}
 if(e.target.closest('[data-miss-tog]')){missExpanded=!missExpanded;draw();return}
 if(e.target.closest('[data-miss-more]')){missExpanded=true;draw();return}
 const jump=e.target.closest('[data-jump]');
 if(jump){
  const el=document.getElementById(jump.dataset.jump);
  if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('fl');setTimeout(()=>el.classList.remove('fl'),900)}
  return;
 }
});
$('.picker').addEventListener('input',e=>{
 if(e.target.matches('input[type="search"]')){qText=e.target.value;drawPickerList()}
});
$('.picker').addEventListener('change',e=>{
 if(e.target.matches('select')){selCountry=e.target.value;drawPickerList()}
});
$('.picker').addEventListener('mouseover',e=>{
 const card=e.target.closest('.pk-c[data-cid]');
 if(card)highlightCityOnMap(card.dataset.cid);
});
$('.picker').addEventListener('mouseout',e=>{
 if(!e.relatedTarget||!e.relatedTarget.closest?.('.pk-c[data-cid]'))highlightCityOnMap(null);
});
$('.picker').addEventListener('focusin',e=>{
 const card=e.target.closest('.pk-c[data-cid]');
 if(card)highlightCityOnMap(card.dataset.cid);
});
$('.picker').addEventListener('focusout',e=>{
 if(!e.relatedTarget||!e.relatedTarget.closest?.('.pk-c[data-cid]'))highlightCityOnMap(null);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(insertModalOpen)closeInsertModal();
  else if(pickerOpen)closePicker();
  else if(reorderOpen)closeReorder();
  else if(mapLarge)setTripMapLarge(false);
 }
});

$('.tl').addEventListener('toggle',e=>{const c=e.target.dataset?.c;if(c)e.target.open?open.add(c):open.delete(c)},true);
$('.tl').addEventListener('change',e=>{
 const s=e.target;
 if(s.dataset.leg==='home'){S.homeLeg=+s.value;S.homeNight=null}
 else if(s.dataset.leg){S.stops[s.dataset.leg].leg=+s.value;delete S.stops[s.dataset.leg].night}
 else return;
 again();
});

function keepCardInPlace(cardId,prevTop){
 const card=document.getElementById(cardId);
 if(!card)return;
 const dy=card.getBoundingClientRect().top-prevTop;
 if(Math.abs(dy)<1)return;
 if(phone())window.scrollBy(0,dy);
 else $('.tl').scrollTop+=dy;
}
$('.tl').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.n){
  const i=+d.n,s=S.stops[i],cardId=cardIdOf(i);
  const prevTop=document.getElementById(cardId)?.getBoundingClientRect().top??null;
  s.n=TripLogic.stepNights(s.n,+d.by);
  again();
  if(prevTop!==null)keepCardInPlace(cardId,prevTop);
  $(`[data-n="${i}"][data-by="${d.by}"]`)?.focus({preventScroll:true});
 }else if(d.dt){
  const i=+d.dt,s=S.stops[i],cardId=cardIdOf(i);
  const prevTop=document.getElementById(cardId)?.getBoundingClientRect().top??null;
  s.n=TripLogic.toggleDayTrip(s.n);
  again();
  if(prevTop!==null)keepCardInPlace(cardId,prevTop);
  $(`[data-dt="${i}"]`)?.focus({preventScroll:true});
 }else if(d.night!==undefined){
  const k=d.night,legId=`leg-${k}`;
  const prevTop=document.getElementById(legId)?.getBoundingClientRect().top??null;
  if(k==='home'){
   const curMv=lastTimeline?.home?.mv??0;
   S.homeNight=curMv?0:1;
  }else{
   const i=+k,s=S.stops[i],curMv=lastTimeline?.stops?.[i]?.mv??TripLogic.legNight(s?.night,null);
   if(s)s.night=curMv?0:1;
  }
  again();
  if(prevTop!==null)keepCardInPlace(legId,prevTop);
  $(`[data-night="${k}"]`)?.focus({preventScroll:true});
 }else if(d.mv){
  const a=S.stops,i=+d.mv,by=+d.by,j=i+by,prevCardId=cardIdOf(i);
  const prevTop=document.getElementById(prevCardId)?.getBoundingClientRect().top??null;
  const before=snapLegPrevs();
  [a[i],a[j]]=[a[j],a[i]];
  clearChangedLegs(before);
  fit(again());
  const nextCardId=cardIdOf(j);
  if(prevTop!==null)keepCardInPlace(nextCardId,prevTop);
  const sameBtn=$(`[data-mv="${j}"][data-by="${by}"]`);
  if(sameBtn&&!sameBtn.disabled)sameBtn.focus({preventScroll:true});
  else $(`[data-mv="${j}"][data-by="${-by}"]`)?.focus({preventScroll:true});
 }else if(d.rm){
  removeCityAt(+d.rm);
 }
});
