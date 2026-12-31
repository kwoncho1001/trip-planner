// 도시 화면: '알아보기'(이야기·장소·준비)와 '지도·하루'(값이 적힌 지도 + 일정). 주소의 # 뒤가 현재 위치라 뒤로 가기가 된다. 공통 함수는 common.js
const D=window.DATA,RAW_P=D.places,by=Object.fromEntries(RAW_P.map(p=>[p.id,p])),Y=plan0(CITY),NAME=D.city;
const GR={see:['볼 곳','볼 곳'],eat:['먹는 곳','먹을 곳']},LAY={see:'볼 곳',eat:'먹을 곳',rent:'대여점',etc:'역·기타'};
const of=k=>RAW_P.filter(p=>kindOf(p)===k),up=(a,b)=>(a.v??1e9)-(b.v??1e9),LIST=Object.fromEntries(['see','eat','rent','etc'].map(k=>[k,k==='rent'?of(k).filter(p=>p.price):of(k)]));
const tabCount=k=>LIST[k]?.length||0;
LIST.see.sort((a,b)=>a.tier-b.tier||b.photos.length-a.photos.length);LIST.rent.sort((a,b)=>up(a,b)||!a.fee-!b.fee);
const RENT_NAMES=TripLogic.shopNames(LIST.rent);
const placeTitle=p=>kindOf(p)==='rent'?(RENT_NAMES[p.id]||p.name):p.name;
let CUSTOM_STAYS=[];
function syncStays(){
 for(const p of CUSTOM_STAYS)delete by[p.id];
 CUSTOM_STAYS=TripLogic.getCustomStays(localStorage,CITY);
 for(const p of CUSTOM_STAYS)by[p.id]=p;
}
syncStays();
const allVisiblePlaces=()=>[...RAW_P];
const localSub=(p,title)=>{const l=TripLogic.displayLocal(title??p.name,p.local);return l?`<span class="loc sub sm">${esc(l)}</span>`:''};
const eatDishLine=p=>{const dn=p.dishName||p.menu?.[0]?.name||'',pr=priceOf(p),w=p.v?won(p.v):'';return [dn,pr&&(w?`${pr} (${w})`:pr)].filter(Boolean).join(' · ')};
const gmapLink=p=>p.gmap?`<a class="gm" target="_blank" rel="noopener" href="${esc(p.gmap)}">구글 지도</a>`:'';
function copyText(text){
 const done=()=>toast('복사했습니다');
 const fallback=()=>{const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0;left:-9999px';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch{}ta.remove();done()};
 if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(done,fallback)}else fallback();
}
const CUR=D.cur||'밧',UNIT=D.unit||39.5;
const tagOf=p=>p.tag||'';
const score=p=>{const t=p.rating;if(!t)return 0;const [a]=String(t).split(' ');return parseFloat(a)/(a.includes('/10')?2:1)};
const byReviews=(a,b)=>TripLogic.reviewCount(b)-TripLogic.reviewCount(a)||score(b)-score(a)||up(a,b);
LIST.eat.sort(byReviews);
const isB1Phone=()=>innerWidth<768;
const STOP_PARAM=new URLSearchParams(location.search).get('stop');
let activeStopIdx=STOP_PARAM!==null&&/^\d+$/.test(STOP_PARAM)?+STOP_PARAM:null;
const cityStops=()=>timeline().stops.map((r,i)=>({r,i})).filter(x=>x.r.s.c===CITY);
const TL=()=>{const cs=cityStops();if(!cs.length)return undefined;const found=activeStopIdx!==null?cs.find(x=>x.i===activeStopIdx):null;return (found||cs[0]).r};
const dateOf=i=>{const r=TL();return r&&r.arrive!==null?r.arrive+i:null},wd=i=>{const d=dateOf(i);return d===null?Y.days[i].wd:wdOf(d)};
const grow=()=>{const n=TL()?.s.n;if(n)while(Y.days.length<n+1)Y.days.push({wd:(Y.days.at(-1).wd+1)%7,ids:[]})};
const IC_BACK='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8 10 12.5"/></svg>';
const IC_CHK='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.2l3.1 3.1 6.5-6.6"/></svg>';
const IC_PLUS='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9"/></svg>';
const IC_DIR='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 5.5l4 4-4 4"/><path d="M4.5 15.5v-3a3 3 0 0 1 3-3h9"/></svg>';
const IC_PIN='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17s5.5-4.4 5.5-9a5.5 5.5 0 1 0-11 0c0 4.6 5.5 9 5.5 9z"/><circle cx="10" cy="8" r="1.8"/></svg>';
const IC_CAL='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2"/><path d="M7 2.5v3M13 2.5v3M3 8.5h14"/></svg>';
const IC_DOTS='<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="15.5" cy="10" r="1.5"/></svg>';
$('#top').innerHTML=`<div class="top-row"><a class="up" href="index.html" aria-label="전체 여행으로"><span class="b1-use-desk">‹ 전체 여행</span><span class="b1-mob-brand b1-use-mob">${IC_BACK}<span class="brand-title">${esc(NAME)}</span><span class="brand-sep" id="b1-city-sep" aria-hidden="true"></span><span class="brand-dates num" id="b1-city-dates"></span></span></a><a class="city" href="#info">${NAME}</a><div class="top-actions"><nav class="mode" aria-label="화면"><a href="#info" data-m="info">알아보기</a><a href="#map" data-m="map">지도·하루</a></nav><button type="button" class="fs-btn" aria-label="전체화면으로 보기" aria-pressed="false" hidden></button><button type="button" class="theme-btn" aria-label="다크 모드로 전환" aria-pressed="false"></button><button type="button" id="sync-city-err" class="sync-err-badge" hidden></button></div></div><div class="cat-ribbon b1-use-mob" id="b1-cat-ribbon" role="tablist" aria-label="장소 분류"></div>`;
window.TripFullscreen?.mountToggle?.($('#top .fs-btn'));
window.TripTheme?.mountToggle?.($('#top .theme-btn'));
function syncCityBrand(){
 const r=TL(),el=$('#b1-city-dates'),sep=$('#b1-city-sep');
 if(!el)return;
 let txt='';
 if(r){
  const n=r.s.n;
  if(r.arrive!==null&&n>0){
   const d1=new Date(r.arrive*864e5),d2=new Date(r.leave*864e5);
   const range=d1.getUTCMonth()===d2.getUTCMonth()?`${md(r.arrive)}–${d2.getUTCDate()}`:`${md(r.arrive)}–${md(r.leave)}`;
   txt=`${range} · ${n}박`;
  }else if(r.arrive!==null&&n===0)txt=`${md(r.arrive)} · 당일`;
  else if(r.arrive!==null)txt=`${md(r.arrive)} 도착`;
  else if(n>0)txt=`${n}박`;
  else if(n===0)txt='당일치기';
 }
 el.textContent=txt;
 if(sep)sep.hidden=!txt;
}
syncCityBrand();
const dayName=i=>{const d=dateOf(i);return d===null?`${i+1}일차`:mdw(d)};
const dayShort=i=>{const d=dateOf(i);return d===null?`${i+1}일`:md(d)};
const day=()=>Y.days[Y.d],inDay=id=>TripLogic.findPlaceDay(Y.days,id);
const snapshotDays=()=>({days:Y.days.map(d=>({...d,ids:[...d.ids]})),d:Y.d});
function restoreDays(snap){Y.days=snap.days.map(d=>({...d,ids:[...d.ids]}));Y.d=Math.min(snap.d,Math.max(0,Y.days.length-1));refresh();if(U&&!$('#use').hidden)side();toast('되돌렸습니다')}
const pic=(p,i=0)=>p.photos[i]?`<img loading="lazy" src="${p.photos[i]}" alt="${esc(placeTitle(p))}" onerror="this.outerHTML='<span class=none>사진 못 불러옴</span>'">`:`<span class="none">${esc(p.kind)}</span>`;
const hourText=(p,wd,short=false)=>{const r=hours(p,wd);return r===null?'':!r.length?W[wd]+'요일 쉼':p.hours==='24시간'?'24시간':(short?r[0]:r.join(', '))};
const fact=p=>[p.group==='자는 곳'?(p.priceNote?p.fee:'1박 '+p.fee):p.fee,p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · ');
const dayBtn=(id,small=false)=>{const n=inDay(id),nm=by[id]?placeTitle(by[id]):'';return `<button type="button" class="btn ${small?'sm-btn ':''}${n>=0?'on':'main'}" data-day="${id}" aria-label="${esc(nm)} ${n>=0?`${dayShort(n)} 일정에 있음`:`${dayName(Y.d)}에 담기`}">${n>=0?`${dayName(n)}에 담음`:`${dayName(Y.d)}에 담기`}</button>`};
const cardDayBtn=id=>{const n=inDay(id),nm=by[id]?placeTitle(by[id]):'';return `<button type="button" class="card-add-btn ${n>=0?'is-saved on':''}" data-day="${id}" aria-label="${esc(nm)} ${n>=0?`${dayShort(n)} 일정에 있음`:`${dayName(Y.d)}에 담기`}">${n>=0?IC_CHK:IC_PLUS}<span class="num">${n>=0?`${dayName(n)}에 담음`:`${dayName(Y.d)}에 담기`}</span></button>`};
const dockDayBtn=id=>{const n=inDay(id),nm=by[id]?placeTitle(by[id]):'';return `<button type="button" class="dock-btn-primary flex-1 dock-day-btn ${n>=0?'saved on':''}" data-day="${id}" aria-label="${esc(nm)} ${n>=0?`${dayShort(n)} 일정에 있음`:`${dayName(Y.d)}에 담기`}">${n>=0?IC_CHK:IC_PLUS}<span class="num">${n>=0?`${dayName(n)}에 담음`:`${dayName(Y.d)}에 담기`}</span></button>`};
const dockBaseBtn=id=>{const on=Y.base===id,nm=by[id]?.name||'';return `<button type="button" class="dock-btn-primary flex-1 dock-base-btn ${on?'saved on':''}" data-base="${id}" aria-label="${esc(nm)} ${on?'숙소 해제':'여기서 묵기'}">${on?IC_CHK:IC_PLUS}<span>${on?'여기서 묵음':'여기서 묵기'}</span></button>`};
const baseBtn=(id,small=false)=>{const on=Y.base===id,nm=by[id]?.name||'';return `<button type="button" class="btn ${small?'sm-btn ':''}${on?'on':''}" data-base="${id}" aria-label="${esc(nm)} ${on?'숙소 해제':'여기서 묵기'}">${on?'여기서 묵음':'여기서 묵기'}</button>`};
const addBtn=id=>{const n=inDay(id),nm=by[id]?placeTitle(by[id]):'';return `<button type="button" class="add ${n>=0?'on has-d':''}" data-day="${id}" aria-label="${esc(nm)} ${n>=0?`${dayShort(n)} 일정에 있음`:`${dayName(Y.d)}에 담기`}">${n>=0?`✓<small>${esc(dayShort(n))}</small>`:'+'}</button>`};
const bedAddBtn=id=>{const on=Y.base===id,nm=by[id]?.name||'';return `<button type="button" class="add ${on?'on':''}" data-base="${id}" aria-label="${esc(nm)} ${on?'숙소 해제':'여기서 묵기'}">${on?'✓':'+'}</button>`};
const planAddBtn=p=>{const K=kindOf(p);return K==='bed'?bedAddBtn(p.id):TripLogic.canPlanKind(K)?addBtn(p.id):''};
const backBar=p=>{const K=kindOf(p),act=K==='bed'?baseBtn(p.id,true):TripLogic.canPlanKind(K)?dayBtn(p.id,true):'',backLabel=phone()&&U?.returnTab==='d'?'내 하루':'목록';return `<div class="back"><button type="button" class="bk-go" data-unsel><span class="b1-use-desk">‹ ${backLabel}</span><span class="b1-use-mob b1-bk-in">${IC_BACK}<span>${backLabel}</span></span></button><span class="stuck-title b1-use-mob" aria-hidden="true">${esc(placeTitle(p))}</span><div class="b1-det-top-acts b1-use-mob"><button type="button" class="b1-glass-pill" data-map-size aria-pressed="${mapLarge}">${mapLarge?'상세 보기':'지도 크게'}</button><button type="button" class="b1-glass-icon" data-det-more="${esc(p.id)}" aria-label="더 보기 메뉴">${IC_DOTS}</button></div>${act}</div>`};
let backObs=null;
function observeBack(backEl,actsEl,rootEl){
 if(backObs){backObs.disconnect();backObs=null}
 if(!backEl||!actsEl||typeof IntersectionObserver==='undefined')return;
 backEl.classList.remove('show-act');
 backObs=new IntersectionObserver(entries=>{
  const e=entries[0];if(!e)return;
  const top=e.rootBounds?e.rootBounds.top:0;
  backEl.classList.toggle('show-act',!e.isIntersecting&&e.boundingClientRect.bottom<=top+4);
 },{root:rootEl||null,threshold:0});
 backObs.observe(actsEl);
}
function syncDockCount(){
 const cnt=$('#b1-day-cnt');
 if(!cnt)return;
 const n=day().ids.filter(i=>by[i]).length;
 cnt.textContent=n?String(n):'';
 cnt.hidden=!n;
}
function cardSavedBadge(id){
 const n=inDay(id);
 if(n<0)return '';
 if(n===Y.d){
  const ord=day().ids.indexOf(id)+1;
  return `${dayName(n)} ${ord}번`;
 }
 return `${dayName(n)} 담음`;
}
const syncBtns=()=>{
 for(const b of $$('[data-day]')){
  if(b.hasAttribute('data-x'))continue;
  const h=b.classList.contains('add')?addBtn(b.dataset.day):b.classList.contains('card-add-btn')?cardDayBtn(b.dataset.day):b.classList.contains('dock-day-btn')?dockDayBtn(b.dataset.day):dayBtn(b.dataset.day,b.classList.contains('sm-btn'));
  const t=document.createElement('template');t.innerHTML=h;const n=t.content.firstChild;
  if(b.outerHTML!==n.outerHTML){const f=document.activeElement===b;b.replaceWith(n);if(f)n.focus({preventScroll:true})}
 }
 for(const b of $$('button[data-base]')){
  const h=b.classList.contains('add')?bedAddBtn(b.dataset.base):b.classList.contains('dock-base-btn')?dockBaseBtn(b.dataset.base):baseBtn(b.dataset.base,b.classList.contains('sm-btn'));
  const t=document.createElement('template');t.innerHTML=h;const n=t.content.firstChild;
  if(b.outerHTML!==n.outerHTML){const f=document.activeElement===b;b.replaceWith(n);if(f)n.focus({preventScroll:true})}
 }
 for(const card of $$('.place-hero-card[data-pid]')){
  const pid=card.dataset.pid,p=by[pid],row=$('.photo-tag-row',card);
  if(!p||!row)continue;
  const savedTxt=cardSavedBadge(pid);
  const leftTxt=p.area||p.kind||'';
  const rTxt=p.rating?`구글 ${String(p.rating).split(' ')[0]}`:'';
  row.innerHTML=`${leftTxt?`<span class="photo-badge">${esc(leftTxt)}</span>`:'<span></span>'}${savedTxt?`<span class="photo-badge is-saved num">${esc(savedTxt)}</span>`:(rTxt?`<span class="photo-badge num">${esc(rTxt)}</span>`:'')}`;
 }
 syncDockCount();
};
const hasPin=p=>Boolean(p&&!p.noPin&&typeof p.lat==='number'&&typeof p.lng==='number');
const go2=(p,q)=>hasPin(p)?`https://www.google.com/maps/dir/?api=1${hasPin(q)?`&origin=${q.lat},${q.lng}`:''}&destination=${p.lat},${p.lng}&travelmode=two-wheeler`:'';
const viewCtx=p=>({cityName:NAME,cur:CUR,unit:UNIT,rents:LIST.rent,shortName:p&&kindOf(p)==='rent'?RENT_NAMES[p.id]:undefined});
const priceOf=p=>TripLogic.priceText(p,viewCtx(p));
const inWon=p=>p.v&&kindOf(p)!=='bed'?`<small>${won(p.v)}</small>`:'';
const rating=p=>[p.rating&&`구글 ${p.rating}`].filter(Boolean);
const detail=function(p){
 const v=TripLogic.placeView(p,viewCtx(p)),K=v.kind,plan=TripLogic.canPlanKind(K),web=p.web&&K!=='bed'?`<a class="btn" target="_blank" rel="noopener" href="${esc(p.web)}">홈페이지</a>`:'';
 const gmapBtn=p.gmap?`<a class="btn" target="_blank" rel="noopener" href="${esc(p.gmap)}">구글 지도</a>`:'';
 const kvHtml=v.rows.map(r=>{
  let body='';
  if(r.facts)body=r.facts.map(x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')).join('<br>');
  else if(r.multiline)body=r.value.split('\n').map(esc).join('<br>');
  else body=esc(r.value);
  return `<div><span>${esc(r.label)}</span><span>${body}</span></div>`;
 }).join('');
 let storyBlock='';
 if(v.learn){
  const isExp=v.learn.track==='experiential';
  const leadHtml=v.learn.lead?`<p class="pd-lead">${learnInlineHtml(v.learn.lead)}</p>`:'';
  const detHtml=v.learn.details?.length?`<aside class="pd-det"><h2>${isExp?'현장 포인트':'현장에서 눈에 들어올 디테일'}</h2><ul>${v.learn.details.map(d=>`<li>${learnInlineHtml(d)}</li>`).join('')}</ul></aside>`:'';
  const extraHtml=v.learn.extra?`<div class="pd-extra"><h2>${isExp?'방문·관찰 팁':'보충 이야기'}</h2><p>${learnInlineHtml(v.learn.extra)}</p></div>`:'';
  const chLinks=(v.learn.chapters||[]).map(renderChapterLinkChip).filter(Boolean);
  const chHtml=chLinks.length?`<div class="pd-chs"><span class="pd-sec-lb">배경 더 알아보기</span><div class="pd-ch-ls">${chLinks.join('')}</div></div>`:'';
  storyBlock=`<div class="pd-story">${leadHtml}${detHtml}${extraHtml}${chHtml}</div>`;
 }else{
  const coreHtml=v.core.length?`<ul class="core">${v.core.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
  const foldTale=v.tale.length>=2&&v.tale.join('').length>220;
  const taleHtml=v.tale.length?`<div class="tale">${foldTale?`<p>${esc(v.tale[0])}</p><div class="tale-more" hidden>${v.tale.slice(1).map(t=>`<p>${esc(t)}</p>`).join('')}</div><button type="button" class="btn tale-tog" data-tale-tog aria-expanded="false">이야기 더 읽기</button>`:v.tale.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:'';
  const backItems=v.back.map(b=>`<details class="bk-item"><summary>${esc(b.title)}</summary><div class="bk-body"><p>${esc(b.text)}</p></div></details>`).join('');
  const backHtml=v.back.length?`<div class="back-sec"><div class="back-more" hidden><h2 class="h3">더 깊이 알기</h2><div class="bk-ls">${backItems}</div></div><button type="button" class="btn tale-tog" data-back-tog aria-expanded="false">더 깊이 알기 (${v.back.length})</button></div>`:'';
  const lookHtml=v.look.length?`<h2 class="h3">볼 것</h2><ul class="look">${v.look.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
  storyBlock=`${v.why?`<p class="why">${esc(v.why)}</p>`:''}${coreHtml}${taleHtml}${backHtml}${lookHtml}${v.text?`<p class="t2">${esc(v.text)}</p>`:''}`;
 }
 const linkedFoods=K==='eat'?(D.foods||[]).filter(f=>(f.eats||[]).includes(p.id)):[];
 const fdRelHtml=linkedFoods.length?`<div class="pd-chs fd-rel"><span class="pd-sec-lb">이 음식 알아보기</span><div class="pd-ch-ls">${linkedFoods.map(f=>`<a class="xref" href="#info/food/${esc(f.id)}">${esc(f.name)}</a>`).join('')}</div></div>`:'';
 const metaItems=[];
 if(!hasPin(p))metaItems.push({text:'위치 미확인',warn:true});
 if(p.status&&v.closedCore)metaItems.push({text:v.closedCore,warn:true});
 if(v.hoursCore)metaItems.push({text:v.hoursCore,warn:false});
 if(!p.status&&v.closedCore)metaItems.push({text:v.closedCore,warn:true});
 for(const r of v.rating)metaItems.push({text:r,warn:false});
 const showStrip=p.photos.length||(K==='see'&&!p.custom);
 const stripHtml=showStrip?`<div class="strip-w"><div class="strip" ${p.photos.length?'':'style="--sh:72px"'}>${p.photos.length?p.photos.map((src,i)=>`<button type="button" class="pd-ph" data-zoom-img="${esc(src)}" data-zoom-cap="${esc(v.title)}" aria-label="${esc(v.title)} 사진 ${i+1} 크게 보기">${pic(p,i)}</button>`).join(''):pic(p)}</div>${p.photos.length>1?`<span class="strip-cnt num" aria-hidden="true"><span class="b1-use-desk">${p.photos.length}장</span><span class="b1-use-mob b1-ph-cnt">1 / ${p.photos.length}장</span></span>`:''}</div>`:'';
 const factCells=[];
 if(v.price){
  const lbl=K==='see'?'입장료':K==='rent'?'대여료':K==='bed'?'1박 요금':'가격';
  factCells.push(`<div class="fact-cell"><span class="fact-lbl">${lbl}</span><strong class="fact-val">${esc(v.price)}</strong>${v.priceWon?`<span class="fact-sub">${esc(v.priceWon)}</span>`:''}</div>`);
 }
 if(v.hoursCore||v.closedCore){
  const hVal=v.hoursCore?v.hoursCore.split(' / ')[0]:v.closedCore;
  const hSub=v.hoursCore&&v.closedCore?v.closedCore:(p.only?.length?p.only.join('·'):'');
  const hWarn=!v.hoursCore||Boolean(v.closedCore);
  factCells.push(`<div class="fact-cell"><span class="fact-lbl">운영 시간</span><strong class="fact-val${!v.hoursCore?' pd-warn':''}">${esc(hVal)}</strong>${hSub?`<span class="fact-sub${hWarn&&v.hoursCore?' pd-warn':''}">${esc(hSub)}</span>`:''}</div>`);
 }
 if(v.rating.length||v.award){
  const rRaw=p.rating?String(p.rating).split(' ')[0]:'';
  const rCnt=TripLogic.reviewCount(p);
  const rVal=rRaw||(v.rating[0]||'').replace(/^구글\s*/,'')||v.award;
  const rSub=rCnt?`후기 ${rCnt.toLocaleString()}`:(rRaw&&v.award?v.award:'');
  factCells.push(`<div class="fact-cell"><span class="fact-lbl">${rRaw?'구글 평점':'평가'}</span><strong class="fact-val">${esc(rVal)}</strong>${rSub?`<span class="fact-sub">${esc(rSub)}</span>`:''}</div>`);
 }
 const factStripHtml=factCells.length?`<section class="fact-strip num b1-use-mob" style="--fc:${factCells.length}" aria-label="요금과 운영 시간">${factCells.join('')}</section>`:'';
 const detDockMain=K==='bed'?dockBaseBtn(p.id):plan?dockDayBtn(p.id):'';
 const dirDock=hasPin(p)?`<a class="dock-btn-secondary${detDockMain?'':' flex-1'}" target="_blank" rel="noopener" href="${go2(p)}">${IC_DIR}<span>길 찾기</span></a>`:'';
 const detDockHtml=`<nav class="thumb-dock b1-det-dock b1-use-mob" aria-label="장소 주요 행동">${detDockMain}${dirDock}${p.gmap?`<a class="dock-btn-secondary" target="_blank" rel="noopener" href="${esc(p.gmap)}">${IC_PIN}<span>구글 지도</span></a>`:''}</nav>`;
 const srcs=(p.src||[]).filter(u=>typeof u==='string'&&u.startsWith('http'));
 const srcHtml=srcs.length?`<details class="ed-src pd-src"><summary>출처 (${srcs.length})</summary><ul>${srcs.map(u=>{try{return `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.',''))}</a></li>`}catch{return ''}}).filter(Boolean).join('')}</ul></details>`:'';
 const detGripHtml=`<div class="b1-det-grip b1-use-mob"><button type="button" class="b1-handle-btn" data-det-sheet-toggle aria-label="지도 크게 보기"><span class="sheet-handle" aria-hidden="true"></span></button></div>`;
 const detPeekHtml=`<div class="b1-det-peek b1-use-mob"><button type="button" class="b1-handle-btn" data-det-sheet-toggle aria-label="상세 보기"><span class="sheet-handle" aria-hidden="true"></span></button><button type="button" class="b1-peek-bar" data-det-sheet-toggle><strong class="b1-det-peek-title">${esc(v.title)}</strong><span class="b1-peek-cta">상세 보기 ⌃</span></button></div>`;
 return `${detGripHtml}${detPeekHtml}${stripHtml}<div class="pd"><header class="pd-hd">${v.sub?`<p class="pd-kicker">${esc(v.sub)}</p>`:''}<h1>${esc(v.title)}</h1>${v.local?`<p class="local sub sm"><span>${esc(v.local)}</span><button type="button" class="cp" data-copy="${esc(v.local)}">복사</button></p>`:''}</header>
 ${factStripHtml}${v.price||metaItems.length||v.award?`<div class="pd-facts"><p class="pr num">${v.price?`<b>${esc(v.price)}${v.priceWon?` <small>${esc(v.priceWon)}</small>`:''}</b>`:''}${metaItems.map(m=>`<span${m.warn?' class="pd-warn"':''}>${esc(m.text)}</span>`).join('')}</p>${v.award?`<p class="aw">${esc(v.award)}</p>`:''}</div>`:''}
 <div class="acts${p.custom?' is-custom':''}">${K==='bed'?baseBtn(p.id):plan?dayBtn(p.id):''}${p.custom?`<button type="button" class="btn" data-stay-edit="${p.id}">고치기</button><button type="button" class="btn" data-stay-del="${p.id}">지우기</button>`:''}${hasPin(p)?`<a class="btn" target="_blank" rel="noopener" href="${go2(p)}">길 찾기</a>`:''}${gmapBtn}${K==='eat'?'':web}${K==='eat'?'':(p.phone?`<a class="btn" href="tel:${esc(p.phone.replace(/[^+\d]/g,''))}">전화</a>`:'')}</div>
 <div class="pd-body">${storyBlock}
 ${v.menu.length?`<h2 class="h3">메뉴와 값</h2><table class="mn num">${v.menu.map(m=>`<tr><td>${esc(m.name)}</td><td>${esc(m.local)}</td><td class="sub">${esc(m.won)}</td></tr>`).join('')}</table>`:''}${fdRelHtml}
 ${kvHtml?`<div class="kv">${kvHtml}</div>`:''}
 ${v.reviews.length?`<h2 class="h3">다녀온 사람들</h2><div class="rv">${v.reviews.map(r=>`<p>${esc(r.say)} <span class="sub sm num">${r.stars?'★'+r.stars+' ':''}${r.when}</span></p>`).join('')}</div>`:''}${srcHtml}</div></div>${detDockHtml}`};
/* 지도 공통 */
let figMaps=[];
const photoPin=(p,s)=>L.divIcon({className:'',iconSize:[s,s],html:`<div class="mk ${kindOf(p)}">${p.photos.length?`<span>${pic(p)}</span>`:''}</div>`});
// 이름표: 사진 핀 + 이름 → 사진 핀 → 점, 값 이름표 → 점. 겹치면 뒤의 것부터 줄인다
const tip=p=>{const title=placeTitle(p);const why=TripLogic.stripHl(p.why||p.dish||'');const meta=[priceOf(p),rating(p)[0],p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · ');return `${p.photos[0]?`<img src="${p.photos[0]}" alt="">`:''}<div class="tip-b"><b>${esc(title)}</b>${localSub(p,title)}<span class="tip-k sub">${esc(p.kind||'')}</span>${why?`<p class="tip-w">${esc(why)}</p>`:''}${meta?`<span class="tip-m num">${esc(meta)}</span>`:''}</div>`};
/* 오버레이 뒤로가기: 공통 createOverlayHistory 사용 */
let mapLarge=false,dayMenuOpen=false,dayMenuTrigger=null,clusterOpen=false,detMoreOpen=false,detMoreTrigger=null;
const hasAnyOverlay=()=>dayMenuOpen||clusterOpen||detMoreOpen||Boolean($('#img-modal')&&!$('#img-modal').hidden)||Boolean($('#stay-modal')&&!$('#stay-modal').hidden)||(phone()&&mapLarge);
const cityOverlay=createOverlayHistory('cityOverlay',()=>{
 if(detMoreOpen){closeDetMoreModal(true);return}
 if(dayMenuOpen){closeDayMenu(true);return}
 if(clusterOpen){closeTapCard(true);return}
 const im=$('#img-modal');if(im&&!im.hidden){closeImgModal(true);return}
 const sm=$('#stay-modal');if(sm&&!sm.hidden){closeStayModal(true,true);return}
 if(phone()&&mapLarge){if(isB1Phone()&&!U?.sel)setSheet('mid',{fromPop:true});else setMapLarge(false,true)}
});
function syncOverlayPop(fromPop){if(!fromPop&&!hasAnyOverlay())cityOverlay.pop()}
function closeTapCard(fromPop=false){
 const box=$('#use .mw');
 if(box){$('.tapc',box)?.remove();$('.clu-list',box)?.remove()}
 if(clusterOpen){clusterOpen=false;syncOverlayPop(fromPop)}
}
// 손가락으로 누르면 지도 아래에 붙는 카드. 작은 지도에서 창이 잘리거나 단추에 가리지 않는다
function tapCard(m,p){closeTapCard();const box=m.getContainer().parentNode,el=document.createElement('div'),meta=[priceOf(p),p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · '),act=planAddBtn(p);el.className='tapc';
 el.innerHTML=`<button type="button" class="tapc-go" data-open="${p.id}">${p.photos[0]?`<span class="im">${pic(p)}</span>`:''}<span><b>${esc(placeTitle(p))}</b><span class="sub sm num">${esc([p.kind,meta].filter(Boolean).join(' · '))}</span><span class="tapc-m">자세히 보기</span></span></button>${act?`<div class="tapc-a">${act}</div>`:''}<button type="button" class="tapc-x" aria-label="닫기">✕</button>`;
 box.appendChild(el);$('.tapc-x',el).onclick=()=>closeTapCard();m.once('click',()=>closeTapCard())}
function openClusterList(m,list){
 closeTapCard();
 const box=m.getContainer().parentNode,el=document.createElement('div');
 el.className='clu-list';
 el.innerHTML=`<div class="clu-hd"><b>이 근처 ${list.length}곳</b><button type="button" class="tapc-x" aria-label="닫기">✕</button></div><div class="clu-bd">${list.map(p=>`<div class="clu-r"><button type="button" class="clu-go" data-open="${p.id}"><b>${esc(placeTitle(p))}</b><span class="sub sm num">${esc([p.kind,priceOf(p)].filter(Boolean).join(' · '))}</span></button>${planAddBtn(p)}</div>`).join('')}</div>`;
 box.appendChild(el);
 clusterOpen=true;
 cityOverlay.push('cluster');
 $('.tapc-x',el).onclick=()=>closeTapCard();
 m.once('click',()=>closeTapCard());
}
const HOV=matchMedia('(hover:hover)').matches;
const isStopPlace=p=>p?.kind==='역·터미널';
function pins(m,g,items,o){g.clearLayers();const put=[],r={},z=m.getZoom(),B=m.getBounds().pad(.15),isPh=phone();
 const prio=p=>{const n=o.num?.(p.id)||0;if(o.hot===p.id)return 0;if(n)return 1;if(p.id===Y.base)return 1.5;if(isStopPlace(p))return 1.8;if(kindOf(p)==='see')return 2+(p.tier||3);return 10};
 const ordered=[...items].filter(p=>hasPin(p)&&B.contains([p.lat,p.lng])).sort((a,b)=>prio(a)-prio(b));
 const renderSingle=(p,q)=>{
  if(isStopPlace(p)&&window.TransitMap){
   const hot=o.hot===p.id,mode=p.mode||'bus',aria=window.TransitMap.stopAriaLabel(p.name,mode),hit=isPh?32:22;
   if(z>10||hot)put.push([q.x,q.y,24,24]); // 멀리서는 작은 점으로 줄여 근처 도시를 가리지 않는다
   let showName=false;
   if(z>=14||hot){
    const nw=Math.min(140,p.name.length*11+14);
    const nmBox=[q.x,q.y+21,nw,18];
    if(hot||!put.some(([x,y,a,b])=>Math.abs(x-nmBox[0])<(a+nmBox[2])/2&&Math.abs(y-nmBox[1])<(b+nmBox[3])/2)){showName=true;put.push(nmBox)}
   }
   const k=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'st-hit',iconSize:[hit,hit],html:z<=10&&!hot?`<span class="st-dot k-${mode==='rail'?'rail':'bus'}"></span>`:window.TransitMap.stopIconHtml(mode,{hot,label:showName?p.name:''})}),zIndexOffset:hot?2000:z<=10?-100:900,title:HOV?'':aria,alt:aria}).addTo(g);
   if(HOV){k.on('click',()=>o.pick(p.id));k.bindTooltip(tip(p),{direction:'top',offset:[0,-14],className:'tip',opacity:1})}
   else k.on('click',()=>o.tap?o.tap(p):tapCard(m,p));
   r[p.id]=k;return;
  }
  const K=kindOf(p),n=o.num?.(p.id)||0,hot=o.hot===p.id,t=tagOf(p),disp=placeTitle(p).split('(')[0],ph=K==='see'&&p.photos.length||(n||hot)&&p.photos.length,nmw=Math.min(150,disp.length*13+8),s=hot?56:n?46:K==='see'?(p.tier===1?46:38):42,c=[];
  const dtS=isPh?32:(n?26:13);
  if(K==='see'){
   const maxF=TripLogic.seePin(p.tier||3,z,{hot,day:n>0});
   if(ph){if(maxF==='name')c.push(['ph nm',Math.max(s,nmw),s+20]);if(maxF!=='dot')c.push(['ph',s,s])}
   else if(maxF!=='dot'){c.push(['tx',Math.max(isPh?32:0,nmw),isPh?32:24])}
   c.push(['dt',dtS,dtS]);
  }else{
   if(ph){if(z>=15||hot||n)c.push(['ph nm',Math.max(s,nmw),s+20]);c.push(['ph',s,s])}
   if(t&&!ph&&z>10)c.push(['pl',Math.max(isPh?32:0,t.length*8.5+22),isPh?32:24]);
   c.push(['dt',dtS,dtS]);
  }
  const f=c.find(([,w,h],i)=>i===c.length-1||hot||!put.some(([x,y,a,b])=>Math.abs(x-q.x)<(a+w)/2-2&&Math.abs(y-q.y)<(b+h)/2-2));put.push([q.x,q.y,f[1],f[2]]);
  const [cl,w,h]=f,num=n?`<em>${n}</em>`:'',html=cl[0]==='p'&&cl[1]==='h'?`<div class="mk ${K} ${n?'day':''} ${hot?'hot':''}" style="width:${s}px;height:${s}px;margin:0 auto"><span>${pic(p)}</span>${num}</div>${cl==='ph nm'?`<div class="nmx${hot?' hot':''}">${esc(disp)}</div>`:''}`:cl==='pl'?`<div class="pl1 ${K} ${hot?'hot':''}">${esc(t)}${num}</div>`:cl==='tx'?`<div class="pl1 ${K} ${hot?'hot':''}">${esc(disp)}${num}</div>`:`<div class="mk ${K} ${n?'day':''} ${hot?'hot':''} ${isPh&&!n?'dt-dot':''}">${num}</div>`;
  const k=L.marker([p.lat,p.lng],{icon:L.divIcon({className:cl==='dt'&&isPh?'mi dt-hit':'mi',iconSize:[w,h],html}),zIndexOffset:hot?2000:n?1200:p.id===Y.base?1100:cl==='dt'?0:500,title:HOV?'':placeTitle(p),alt:placeTitle(p)}).addTo(g);
  if(HOV){k.on('click',()=>o.pick(p.id));k.bindTooltip(tip(p),{direction:'top',offset:[0,-h/2],className:'tip',opacity:1})}
  else k.on('click',()=>o.tap?o.tap(p):tapCard(m,p));
  r[p.id]=k;
 };
 if(isPh){
  const pts=ordered.map(p=>{const q=m.latLngToContainerPoint([p.lat,p.lng]);const n=o.num?.(p.id)||0;return {id:p.id,p,x:q.x,y:q.y,locked:Boolean(o.hot===p.id||n>0||p.id===Y.base||isStopPlace(p))}});
  for(const cl of TripLogic.clusterPins(pts,36)){
   if(!cl.isCluster){renderSingle(cl.members[0].p,{x:cl.x,y:cl.y});continue}
   const ms=cl.members.map(x=>x.p);
   const lat=ms.reduce((a,p)=>a+p.lat,0)/ms.length,lng=ms.reduce((a,p)=>a+p.lng,0)/ms.length;
   const mk=L.marker([lat,lng],{icon:L.divIcon({className:'mi',iconSize:[36,36],html:`<div class="clu num">${ms.length}</div>`}),zIndexOffset:400,alt:`${ms.length}곳 묶음`}).addTo(g);
   mk.on('click',()=>{
    const maxD=Math.max(0,...ms.map(p=>km(ms[0],p)));
    if(z>=17||maxD<0.02)openClusterList(m,ms);
    else m.fitBounds(L.latLngBounds(ms.map(p=>[p.lat,p.lng])).pad(.25),{maxZoom:17});
   });
  }
  return r;
 }
 for(const p of ordered){renderSingle(p,m.latLngToContainerPoint([p.lat,p.lng]))}
 return r}
function areaMap(el,l){const pinned=l.filter(hasPin);if(!pinned.length)return;el.innerHTML='<div class="map"></div>';const m=createMap(el.firstChild,{zoomControl:false,dragging:!phone()});m.attributionControl.setPrefix('');L.control.zoom({position:'topright',zoomInTitle:'확대',zoomOutTitle:'축소'}).addTo(m);const g=L.layerGroup().addTo(m);m.fitBounds(L.latLngBounds(pinned.map(p=>[p.lat,p.lng])).pad(.12),{maxZoom:16});tiles(m);let dead=false;const dr=()=>{if(dead||!m._container)return;pins(m,g,pinned,{pick:i=>location.hash='#info/l/'+kindOf(by[i])+'/'+i})};dr();m.on('moveend',dr);figMaps.push(()=>{dead=true;m.off('moveend',dr);try{m.stop()}catch{}try{m.remove()}catch{}})}
/* 알아보기: A. 국가 이해하기 · B. 도시 이해하기 · C. 음식 · D. 준비 */
const HAS_FOODS=Array.isArray(D.foods)&&D.foods.length>0;
const ORDER=['도착과 출발','오토바이로 다녀도 되나','오토바이를 두고 갈 때','돈','음식','시기','안전·법·예절','앱','근교','근처 도시'].filter(k=>D.info[k]&&!(k==='음식'&&HAS_FOODS));
const TITLE={'오토바이로 다녀도 되나':'오토바이','오토바이를 두고 갈 때':'대중교통'};
let pendingMapKind=null;

function findLearnSection(doc,targetId){
 if(!doc?.chapters||!targetId)return null;
 for(const ch of doc.chapters){
  if(ch.id===targetId&&ch.sections?.[0])return {ch,sec:ch.sections[0]};
  const sec=(ch.sections||[]).find(s=>s.id===targetId);
  if(sec)return {ch,sec};
 }
 return null;
}

function learnInlineHtml(text,curScope=''){
 let s=esc(text||'');
 let removed=false;
 s=s.replace(/\[\[(country|city):([^\]]+)\]\]/g,(_,scope,tid)=>{
  const doc=scope==='country'?D.learnCountry:D.learnCity;
  const hit=findLearnSection(doc,tid);
  if(hit){
   const prefix=scope===curScope?'':(scope==='country'?(D.countryName||'국가'):NAME);
   const shortT=TripLogic.shortXrefTitle(hit.sec.title);
   const secNo=hit.ch.id==='0'?'':hit.sec.id;
   const head=[prefix,secNo].filter(Boolean).join(' ');
   const label=head?`${head} · ${shortT}`:shortT;
   return `<a class="xref" href="#info/${scope}/${esc(hit.ch.id)}/${esc(hit.sec.id)}" title="${esc(hit.sec.title)}">${esc(label)}</a>`;
  }
  removed=true;
  return '';
 });
 s=s.replace(/\[\[(?:place:)?([^\]]+)\]\]/g,(_,pid)=>{
  const p=by[pid];
  if(p)return `<a class="ln" href="#map/${esc(p.id)}">${esc(p.name.split('(')[0])}</a>`;
  removed=true;
  return '';
 });
 if(removed)s=TripLogic.cleanRemovedLinks(s);
 s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
 s=s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
 s=s.replace(/==([^=\n]*?)==/g,(_,inner)=>inner.trim()?`<mark class="hl">${inner}</mark>`:'');
 return removed?TripLogic.cleanRemovedLinks(s):s;
}

function rail(cur,activeChId='',activeSecId=''){
 const a=(h,t,n='',c='')=>`<a href="#info${h}" class="${c} ${cur===h?'on':''}"><span>${t}</span>${n!==''?`<i class="num">${n}</i>`:''}</a>`;
 const cChs=D.learnCountry?.chapters||[];
 const tChs=D.learnCity?.chapters||[];
 const countChs=chs=>chs.filter(c=>c.id!=='0').length;
 const chList=(scope,chs)=>chs.length?`<div class="rail-chs">${chs.map(ch=>{
  const chOn=activeChId===ch.id;
  const isZero=ch.id==='0';
  const chLabel=isZero?esc(ch.shortTitle||ch.title||'한눈에'):`${esc(ch.id)}. ${esc(ch.shortTitle||ch.title)}`;
  const secsHtml=chOn&&ch.sections?.length?`<div class="rail-secs">${ch.sections.map(s=>`<a href="#info/${scope}/${esc(ch.id)}/${esc(s.id)}" class="rail-sec ${activeSecId===s.id?'on':''}"><span>${isZero?esc(s.title):`${esc(s.id)} ${esc(s.title)}`}</span></a>`).join('')}</div>`:'';
  return `<a href="#info/${scope}/${esc(ch.id)}" class="rail-ch ${chOn?'on':''}"><span>${chLabel}</span></a>${secsHtml}`;
 }).join('')}</div>`:'';
 const cCnt=countChs(cChs),tCnt=countChs(tChs);
 return `<nav class="rail" aria-label="알아보기 목차">`+
  a('/country','국가 이해하기',cCnt?`${cCnt}장`:'')+
  (cur==='/country'?chList('country',cChs):'')+
  a('/city','도시 이해하기',tCnt?`${tCnt}장`:'')+
  (cur==='/city'?chList('city',tChs):'')+
  a('/food','음식',HAS_FOODS?D.foods.length:'')+
  a('/p','준비')+
  `</nav>`;
}

function renderChapterLinkChip(ref){
 const doc=ref.scope==='country'?D.learnCountry:D.learnCity;
 const hit=findLearnSection(doc,ref.id);
 if(!hit)return '';
 const secNo=hit.ch.id==='0'?'':`${hit.sec.id} · `;
 const shortT=TripLogic.shortXrefTitle(hit.sec.title);
 const label=`${ref.scope==='country'?(D.countryName||'국가'):NAME} ${secNo}${shortT}`;
 return `<a class="xref" href="#info/${esc(ref.scope)}/${esc(hit.ch.id)}/${esc(hit.sec.id)}" title="${esc(hit.sec.title)}">${esc(label)}</a>`;
}

function renderFoodTab(focusId=''){
 const title=`${NAME} 음식`;
 if(!HAS_FOODS){
  return `<div class="wrap ed-wrap"><header class="ed-plain-hd"><h1>${esc(title)}</h1><p class="sub">아직 정리된 음식 자료가 없습니다.</p></header></div>`;
 }
 const renderItem=f=>{
  const isHot=Boolean(focusId&&f.id===focusId);
  const imgSrc=f.photos?.[0]||'';
  const imgHtml=imgSrc?`<button type="button" class="fd-art-im" data-zoom-img="${esc(imgSrc)}" data-zoom-cap="${esc(f.name)}" aria-label="${esc(f.name)} 사진 크게 보기"><img loading="lazy" src="${esc(imgSrc)}" alt="${esc(f.name)}" onerror="this.closest('.fd-art-im')?.remove()"></button>`:'';
  const loc=f.local?`<span class="loc sub">${esc(f.local)}</span>`:'';
  const pr=f.price?`<p class="fd-pr num">${esc(f.price)}${f.krw?` <small class="sub">${esc(won(f.krw))}</small>`:''}</p>`:'';
  const storyPs=String(f.story||'').split(/\n+/).filter(Boolean).map(p=>`<p>${learnInlineHtml(p)}</p>`).join('');
  const how=f.how?`<div class="fd-how"><b>먹는 법</b><p>${learnInlineHtml(f.how)}</p></div>`:'';
  const chLinks=(f.chapters||[]).map(renderChapterLinkChip).filter(Boolean);
  const chHtml=chLinks.length?`<div class="fd-chs">${chLinks.join('')}</div>`:'';
  const eats=(f.eats||[]).map(id=>by[id]).filter(Boolean).slice(0,5);
  const eatsHtml=eats.length?`<div class="fd-eats"><span class="sm sub">지도에서 파는 곳</span><div class="ed-rel-ls">${eats.map(p=>`<a class="ed-rel-chip" href="#map/${esc(p.id)}"><b>${esc(p.name)}</b>${priceOf(p)?`<span class="sub num">${esc(priceOf(p))}</span>`:''}</a>`).join('')}</div></div>`:'';
  const srcs=(f.src||[]).filter(u=>typeof u==='string'&&u.startsWith('http'));
  const srcHtml=srcs.length?`<details class="ed-src"><summary>출처 (${srcs.length})</summary><ul>${srcs.map(u=>{try{return `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.',''))}</a></li>`}catch{return ''}}).filter(Boolean).join('')}</ul></details>`:'';
  return `<article class="fd-art${isHot?' is-hot':''}${imgSrc?'':' no-im'}" id="food-${esc(f.id)}">${imgSrc?`<div class="fd-art-media">${imgHtml}</div>`:''}<div class="fd-art-col"><header class="fd-art-head"><div class="fd-art-nm"><h3>${esc(f.name)}</h3>${loc}</div>${pr}<p class="fd-art-lead">${learnInlineHtml(f.line)}</p></header><div class="fd-art-body">${storyPs}${how}${chHtml}${eatsHtml}${srcHtml}</div></div></article>`;
 };
 const localFoods=D.foods.filter(f=>f.tier===1),dailyFoods=D.foods.filter(f=>f.tier!==1);
 const toc=D.foods.map(f=>`<button type="button" class="ed-toc-btn" data-jump-food="${esc(f.id)}">${esc(f.name)}</button>`).join('');
 const secs=[];
 if(localFoods.length)secs.push(`<section class="fd-sec"><h2 class="h2">이 고장 대표 음식 <span class="num sub">${localFoods.length}</span></h2><div class="fd-list">${localFoods.map(renderItem).join('')}</div></section>`);
 if(dailyFoods.length)secs.push(`<section class="fd-sec"><h2 class="h2">${D.countryName?`${esc(D.countryName)} 일상 음식`:'날마다 먹는 음식'} <span class="num sub">${dailyFoods.length}</span></h2><div class="fd-list">${dailyFoods.map(renderItem).join('')}</div></section>`);
 return `<div class="wrap ed-wrap"><header class="ed-plain-hd"><h1>음식</h1><p class="sub">${esc(NAME)}과 ${esc(D.countryName||'현지')}의 밥상과 거리 음식 ${D.foods.length}가지</p><div class="fd-toc">${toc}</div></header>${secs.join('')}</div>`;
}

const isLearnArtImg=src=>/(?:^|\/)photos\/learn-/.test(String(src||''));
function renderLearnFigure(imgItem,single=true){
 const isArt=isLearnArtImg(imgItem.src);
 const capText=TripLogic.stripHl(imgItem.cap||'');
 const cap=capText?`<figcaption>${esc(capText)}</figcaption>`:'';
 return `<figure class="ed-fig${single?'':' ed-fig-half'}${isArt?' ed-fig-art':''}"><button type="button" class="ed-img-btn" data-zoom-img="${esc(imgItem.src)}" data-zoom-cap="${esc(capText)}" aria-label="${esc(capText||'사진 크게 보기')}"><img loading="lazy" src="${esc(imgItem.src)}" alt="${esc(capText)}"></button>${cap}</figure>`;
}

function renderLearnView(scope,learnDoc,legacyDoc,chId=''){
 if(learnDoc&&learnDoc.chapters?.length){
  const chs=learnDoc.chapters;
  const chIdx=Math.max(0,chs.findIndex(c=>c.id===chId));
  const ch=chs[chIdx];
  const isZero=ch.id==='0';
  const numberedChs=chs.filter(c=>c.id!=='0');
  const totalSecs=numberedChs.reduce((s,c)=>s+(c.sections?.length||0),0);
  const hero=chIdx===0?(learnDoc.cover?`<header class="ed-hero"><img src="${esc(learnDoc.cover)}" alt="${esc(learnDoc.title||'')}"><div class="ed-hero-in"><span class="ed-hero-kicker num">${numberedChs.length}장 · ${totalSecs}절</span><h1>${esc(learnDoc.title)}</h1>${learnDoc.subtitle?`<p>${esc(learnDoc.subtitle)}</p>`:''}</div></header>`:`<div class="wrap ed-wrap ed-hd-only"><header class="ed-plain-hd"><h1>${esc(learnDoc.title)}</h1>${learnDoc.subtitle?`<p class="sub">${esc(learnDoc.subtitle)}</p>`:''}</header></div>`):'';
  const chBar=`<div class="ed-ch-bar-wrap"><nav class="ed-ch-bar" aria-label="장 고르기">${chs.map((c,i)=>`<a href="#info/${scope}/${esc(c.id)}" class="${i===chIdx?'on':''}">${c.id==='0'?'':`<span class="num">${esc(c.id)}장</span>`}<b>${esc(c.shortTitle||c.title)}</b></a>`).join('')}</nav></div>`;
  const leadHtml=chIdx===0&&learnDoc.lead?`<div class="ed-lead">${learnDoc.lead.split(/\n+/).map(p=>`<p>${learnInlineHtml(p,scope)}</p>`).join('')}</div>`:'';
  const chTag=chIdx>0||!hero?'h1':'h2';
  const crumbHtml=chIdx>0?`<p class="ed-crumb">${esc(learnDoc.title)}</p>`:'';
  const secsHtml=ch.sections.map(sec=>{
   const secRefs=[];
   const seenRef=new Set([`${scope}:${ch.id}/${sec.id}`]);
   const collectRefs=raw=>{
    const {text,refs}=TripLogic.extractParenXrefs(raw);
    for(const r of refs){
     const doc=r.scope==='country'?D.learnCountry:D.learnCity;
     const hit=findLearnSection(doc,r.id);
     if(!hit)continue;
     const key=`${r.scope}:${hit.ch.id}/${hit.sec.id}`;
     if(seenRef.has(key))continue;
     seenRef.add(key);
     secRefs.push({scope:r.scope,ch:hit.ch,sec:hit.sec});
    }
    return text;
   };
   const blocksHtml=(sec.blocks||[]).map(b=>{
    if(b.type==='h')return `<h4>${esc(b.text)}</h4>`;
    if(b.type==='p')return `<p>${learnInlineHtml(collectRefs(b.text),scope)}</p>`;
    if(b.type==='img'){
     const items=b.items||[];
     if(items.length===2){
      const hasArt=items.some(it=>isLearnArtImg(it.src));
      return `<div class="ed-figs-2${hasArt?' ed-figs-2-art':''}">${items.map(it=>renderLearnFigure(it,false)).join('')}</div>`;
     }
     if(items.length===1)return renderLearnFigure(items[0],true);
    }
    return '';
   }).join('');
   const detHtml=sec.details?.length?`<aside class="ed-det"><h4>현장에서 눈에 들어올 디테일</h4><ul>${sec.details.map(d=>`<li>${learnInlineHtml(collectRefs(d),scope)}</li>`).join('')}</ul></aside>`:'';
   const refsHtml=secRefs.length?`<div class="ed-refs"><span class="sm sub">이어서 읽기</span><div class="ed-ref-ls">${secRefs.map(r=>{
    const prefix=r.scope===scope?'':(r.scope==='country'?(D.countryName||'국가'):NAME);
    const secTag=r.ch.id==='0'?(prefix?`${prefix} 한눈에`:'한눈에'):[prefix,r.sec.id].filter(Boolean).join(' ');
    const shortT=TripLogic.shortXrefTitle(r.sec.title);
    return `<a class="ed-ref-chip" href="#info/${esc(r.scope)}/${esc(r.ch.id)}/${esc(r.sec.id)}" title="${esc(r.sec.title)}"><span class="ed-ref-tag num">${esc(secTag)}</span><b>${esc(shortT)}</b><span class="ed-ref-go" aria-hidden="true">↗</span></a>`;
   }).join('')}</div></div>`:'';
   const relPlaces=(sec.places||[]).map(pid=>by[pid]).filter(Boolean);
   const relHtml=relPlaces.length?`<div class="ed-rel"><span class="sm sub">지도에서 관련 장소 보기</span><div class="ed-rel-ls">${relPlaces.map(p=>`<a class="ed-rel-chip" href="#map/${esc(p.id)}">${p.photos?.[0]?`<img src="${esc(p.photos[0])}" alt="">`:''}<b>${esc(p.name.split('(')[0])}</b></a>`).join('')}</div></div>`:'';
   const srcHtml=sec.sources?.length?`<details class="ed-src"><summary>출처 (${sec.sources.length})</summary><ul>${sec.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}</ul></details>`:'';
   return `<section class="ed-sec" id="sec-${esc(sec.id)}"><div class="ed-sec-hd">${isZero?'':`<span class="ed-sec-no num">${esc(sec.id)}</span>`}<h3>${esc(sec.title)}</h3></div><div class="ed-prose">${blocksHtml}</div>${detHtml}${refsHtml}${relHtml}${srcHtml}</section>`;
  }).join('');
  const prevCh=chIdx>0?chs[chIdx-1]:null;
  const nextCh=chIdx<chs.length-1?chs[chIdx+1]:null;
  const chTitleForPager=c=>c.id==='0'?esc(c.shortTitle||c.title||'한눈에'):`${esc(c.id)}. ${esc(c.shortTitle||c.title)}`;
  const nextBridge=!nextCh?(scope==='country'?`<a class="ed-pg-btn ed-pg-next" href="#info/city"><span>다음 탭</span><b>${esc(NAME)} 이해하기 →</b></a>`:`<a class="ed-pg-btn ed-pg-next" href="#info/food"><span>다음 탭</span><b>음식 보기 →</b></a>`):`<a class="ed-pg-btn ed-pg-next" href="#info/${scope}/${esc(nextCh.id)}"><span>다음 장</span><b>${chTitleForPager(nextCh)} →</b></a>`;
  const prevHtml=prevCh?`<a class="ed-pg-btn" href="#info/${scope}/${esc(prevCh.id)}"><span>이전 장</span><b>← ${chTitleForPager(prevCh)}</b></a>`:'<span></span>';
  const pager=`<nav class="ed-pager" aria-label="장 이동">${prevHtml}${nextBridge}</nav>`;
  const eyebrow=isZero?`<span class="ed-ch-eyebrow">한눈에</span>`:`<span class="ed-ch-eyebrow num">제${esc(ch.id)}장</span>`;
  return `${hero}<div class="wrap ed-wrap">${chBar}${leadHtml}${crumbHtml}<header class="ed-ch-hd">${eyebrow}<${chTag}>${esc(ch.title)}</${chTag}>${ch.line?`<p class="ed-ch-line">${learnInlineHtml(ch.line)}</p>`:''}</header><div class="ed-secs">${secsHtml}</div>${pager}</div>`;
 }
 if(legacyDoc){
  const title=scope==='country'?`${legacyDoc.name} 이해하기`:`${legacyDoc.name} 이해하기`;
  const coreHtml=legacyDoc.core?.length?`<ul class="core">${legacyDoc.core.map(x=>`<li>${learnInlineHtml(x)}</li>`).join('')}</ul>`:'';
  const backHtml=legacyDoc.back?.length?`<div class="ed-legacy-ls">${legacyDoc.back.map(b=>`<section class="ed-legacy-sec"><h3>${esc(b.title)}</h3><p>${learnInlineHtml(b.text)}</p></section>`).join('')}</div>`:'';
  return `<div class="wrap ed-wrap country-doc"><header class="ed-plain-hd"><h1>${esc(title)}</h1></header>${coreHtml}${backHtml}</div>`;
 }
 const emptyTitle=scope==='country'?(D.countryName?`${D.countryName} 이해하기`:'국가 이해하기'):`${NAME} 이해하기`;
 return `<div class="wrap ed-wrap"><header class="ed-plain-hd"><h1>${esc(emptyTitle)}</h1><p class="sub">아직 정리된 내용이 없습니다.</p></header></div>`;
}

// 준비는 한 쪽에 이어 붙인다. '- [[장소]] **이름** — 설명' 꼴의 목록은 사진 카드로 바꾼다
function prep(){const box=document.createElement('div');return `<div class="wrap doc"><h1>준비</h1>${window.TripOffline?.renderPhotoSaver?.(CITY,D)||''}${D.info['한눈에']?`<div class="gl">${D.info['한눈에']}</div>`:''}<nav class="pn" aria-label="준비 항목">${ORDER.map((k,i)=>`<button data-p="${i}">${TITLE[k]||k}</button>`).join('')}</nav>${ORDER.map((k,i)=>{box.innerHTML=D.info[k];for(const t of $$('table',box)){const h=$$('th',t).map(x=>x.textContent);for(const tr of $$('tr',t))$$('td',tr).forEach((d,n)=>{if(n)d.dataset.l=h[n]||''})}for(const li of $$('li',box)){const b=li.firstElementChild;if(!b?.matches('.ln')||li.firstChild!==b||b.nextElementSibling?.tagName!=='B')continue;const p=by[b.dataset.open];b.remove();li.className='fc';li.innerHTML=`<a href="#map/${p.id}"><span class="im">${pic(p)}</span><span>${li.innerHTML.replace(' — ','<br>')}</span><em>${esc(p.name)}${p.fee?' · '+esc(p.fee):''}</em></a>`;li.parentNode.classList.add('fcs')}return `<section class="ps" id="p-${i}"><h2>${TITLE[k]||k}</h2>${box.innerHTML}</section>`}).join('')}</div>`}
function groupedSeeHtml(items,render){
 const out=[];
 for(const t of [1,2,3]){
  const g=items.filter(p=>(t===3?(p.tier!==1&&p.tier!==2):p.tier===t));
  if(g.length)out.push(`<h3 class="grp">${esc(TripLogic.seeGroup(t))} <span class="num">${g.length}</span></h3>`+g.map(render).join(''));
 }
 return out.join('');
}
function scrollToTarget(el){
 if(!el)return;
 requestAnimationFrame(()=>{
  const h=($('#top')?.offsetHeight||60)+(phone()?($('.rail')?.offsetHeight||0):0)+16;
  const top=el.getBoundingClientRect().top+scrollY-h;
  scrollTo({top:Math.max(0,top),behavior:'auto'});
 });
}
function info(r){figMaps.forEach(f=>f());figMaps=[];if(backObs){backObs.disconnect();backObs=null}const [,t,k,id]=r,el=$('#info');let cur='',activeChId='',activeSecId='',h,after;
 document.body.dataset.p='';delete document.body.dataset.det;
 if(t==='l'){
  if(id&&by[id]){location.replace('#map/'+id);return}
  if(COLS.includes(k)){pendingMapKind=k}
  location.replace('#map');return;
 }
 if(t==='f'||t==='food'){
  cur='/food';
  const focusId=k?decodeURIComponent(k):'';
  h=renderFoodTab(focusId);
  if(focusId)after=()=>scrollToTarget(document.getElementById('food-'+focusId));
 }else if(t==='p'){
  cur='/p';
  h=prep();
  after=()=>{window.TripOffline?.mountPhotoSaver?.(el,CITY,D);const go=x=>{const e=document.getElementById('p-'+x);if(e)scrollTo(0,e.getBoundingClientRect().top+scrollY-($('.pn',el).offsetHeight+$('#top').offsetHeight+(phone()?$('.rail',el).offsetHeight:0)+16))};
   el.querySelector('.pn').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.p)};const on=()=>{const l=$$('.ps',el),c=innerHeight+scrollY>=document.documentElement.scrollHeight-4?l.at(-1):l.filter(x=>x.getBoundingClientRect().top<innerHeight*.4).at(-1)||l[0];if(c.id===on.c)return;on.c=c.id;$$('.pn button',el).forEach(b=>{const y='p-'+b.dataset.p===c.id;b.classList.toggle('on',y);if(y)b.parentNode.scrollLeft=b.offsetLeft-60})};addEventListener('scroll',on,{passive:true});figMaps.push(()=>removeEventListener('scroll',on));on();if(k)go(ORDER.indexOf(decodeURIComponent(k)))};
 }else if(t==='city'||(t==='s'&&k==='about')){
  cur='/city';
  const chArg=t==='city'?(k||''):'';
  const secArg=t==='city'?(id||''):'';
  const hit=secArg?findLearnSection(D.learnCity,secArg):null;
  activeChId=hit?hit.ch.id:(chArg||(D.learnCity?.chapters?.[0]?.id||''));
  activeSecId=hit?hit.sec.id:'';
  h=renderLearnView('city',D.learnCity,D.about,activeChId);
  after=()=>{
   const onCh=$('.ed-ch-bar a.on',el);if(onCh)onCh.scrollIntoView({inline:'center',block:'nearest'});
   if(secArg)scrollToTarget(document.getElementById('sec-'+secArg));
  };
 }else{
  cur='/country';
  const chArg=t==='country'?(k||''):'';
  const secArg=t==='country'?(id||''):'';
  const hit=secArg?findLearnSection(D.learnCountry,secArg):null;
  activeChId=hit?hit.ch.id:(chArg||(D.learnCountry?.chapters?.[0]?.id||''));
  activeSecId=hit?hit.sec.id:'';
  h=renderLearnView('country',D.learnCountry,D.country,activeChId);
  after=()=>{
   const onCh=$('.ed-ch-bar a.on',el);if(onCh)onCh.scrollIntoView({inline:'center',block:'nearest'});
   if(secArg)scrollToTarget(document.getElementById('sec-'+secArg));
  };
 }
 el.innerHTML=rail(cur,activeChId,activeSecId)+`<div class="page">${h}</div>`;scrollTo(0,0);const on=$('.rail .on',el),rl=$('.rail',el);if(on&&phone())rl.scrollLeft=on.offsetLeft-60;after?.()}
/* 지도·하루 */
let U=null,myPos=null;const COLS=['see','eat','rent','etc'].filter(k=>tabCount(k)>0);
function sheetMetrics(){
 const el=$('#use'),isDay=el?.dataset.t==='d',short=innerHeight<=750;
 const fullTop=isDay?(short?64:68):(short?116:120);
 let midTop;
 if(isDay&&short){
  midTop=Math.max(192,Math.min(Math.round(innerHeight*0.33),260));
 }else if(short){
  midTop=Math.max(206,Math.min(Math.round(innerHeight*0.475),innerHeight-334));
 }else{
  midTop=Math.max(340,Math.min(Math.round(innerHeight*0.453),408));
 }
 const minTop=innerHeight-(short?124:132);
 return {fullTop,midTop,minTop};
}
function syncCarouselToId(id,{smooth=false}={}){
 const track=$('#b1-carousel');
 if(!track||!id)return;
 const card=track.querySelector(`.place-hero-card[data-pid="${CSS.escape(id)}"]`);
 if(!card)return;
 const padL=parseFloat(getComputedStyle(track).paddingLeft)||18;
 const left=Math.max(0,card.offsetLeft-padL);
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(smooth&&!reduce){if(U)U.carouselLockUntil=performance.now()+320;track.scrollTo({left,behavior:'smooth'})}
 else{if(U)U.carouselLockUntil=0;track.scrollLeft=left}
 for(const c of track.querySelectorAll('.place-hero-card'))c.classList.toggle('is-active',c===card);
 const hd=$('#b1-cat-heading'),ht=$('#b1-cat-hint');
 if(hd)hd.innerHTML=`${esc(card.dataset.grp||'')} <span class="num" style="color:var(--go-text)">${esc(card.dataset.gt||'')}</span>`;
 if(ht)ht.textContent=`옆으로 넘기기 · ${card.dataset.gi}/${card.dataset.gt}`;
}
function syncSheetChrome(){
 const el=$('#use'),topEl=$('#top');
 if(!el)return;
 const b1=isB1Phone();
 const st=U?.sheet||'mid';
 el.dataset.sheet=st;
 if(topEl){
  topEl.classList.toggle('is-stuck',b1&&!U?.sel&&st==='full');
  topEl.classList.toggle('is-day',b1&&!U?.sel&&el.dataset.t==='d');
 }
 for(const btn of $$('[data-map-size]',el)){
  const on=phone()&&mapLarge;
  if(U?.sel)btn.textContent=on?'상세 보기':'지도 크게';
  else if(b1)btn.textContent=on?(el.dataset.t==='d'?'일정':'목록'):'크게';
  else btn.textContent=on?'목록 크게':'지도 크게';
  btn.setAttribute('aria-pressed',String(on));
 }
 for(const hb of $$('[data-sheet-toggle]',el)){
  hb.setAttribute('aria-expanded',String(st==='full'));
  hb.setAttribute('aria-label',st==='min'?'목록 시트 올리기':st==='mid'?'목록 시트 펼치기':'목록 시트 중간으로 내리기');
 }
}
function setSheet(next,{pushHist=true,fromPop=false,skipFit=false}={}){
 const el=$('#use');if(!el||!U)return;
 const state=['min','mid','full'].includes(next)?next:'mid';
 const prev=U.sheet;
 U.sheet=state;
 closeTapCard(fromPop);
 const isMin=state==='min';
 mapLarge=isB1Phone()&&isMin;
 setFold('mapLg',mapLarge);
 el.classList.toggle('map-lg',phone()&&mapLarge);
 for(const sh of $$('.sd,.dy',el)){sh.style.transform='';sh.style.height=''}
 syncSheetChrome();
 if(pushHist){
  if(mapLarge)cityOverlay.push('map-lg');
  else syncOverlayPop(fromPop);
 }
 if(U&&!U.sel){
  if(state==='mid'&&el.dataset.t==='p'){
   const sdSc=$('.sd .b1-sheet-scroll',el);if(sdSc)sdSc.scrollTop=0;
   if(U.carouselId){
    syncCarouselToId(U.carouselId);
    requestAnimationFrame(()=>{if(U&&!U.sel&&U.sheet==='mid'&&U.carouselId)syncCarouselToId(U.carouselId)});
   }
  }
  U.m.invalidateSize({animate:false});
  if(!skipFit&&prev!==state&&state!=='full'){
   if(state==='mid'&&el.dataset.t==='p'&&U.carouselId&&by[U.carouselId])panPinIntoView(by[U.carouselId],false);
   else if(day().ids.length)fitDay();
  }
  drawPins();
 }
}
function applyMapLarge(pushHist=true,fromPop=false){
 const el=$('#use');if(!el)return;
 const on=phone()&&mapLarge;
 if(isB1Phone()&&U&&!U.sel){
  setSheet(on?'min':'mid',{pushHist,fromPop});
  return;
 }
 const c=U?.m.getCenter();
 for(const n of $$('.sd,.b1-det-dock,.b1-det-peek',el)){n.style.transform='';n.style.opacity=''}
 el.classList.toggle('map-lg',on);
 syncSheetChrome();
 if(pushHist){
  if(on)cityOverlay.push('map-lg');
  else syncOverlayPop(fromPop);
 }
 if(U){
  U.m.invalidateSize({animate:false});
  if(U.sel&&by[U.sel]&&hasPin(by[U.sel]))U.m.setView([by[U.sel].lat,by[U.sel].lng],Math.max(15,U.m.getZoom()),{animate:false});
  else if(!U.sel&&day().ids.length)fitDay();
  else if(c)U.m.setView(c,U.m.getZoom(),{animate:false});
  drawPins();
 }
}
function setMapLarge(v,fromPop=false){
 mapLarge=Boolean(v);
 setFold('mapLg',mapLarge);
 applyMapLarge(true,fromPop);
}
function renderCatRibbon(){
 const rb=$('#b1-cat-ribbon');
 if(!rb||!U)return;
 rb.innerHTML=COLS.map(x=>`<button type="button" role="tab" aria-selected="${U.k===x}" class="cat-chip ${U.k===x?'is-active':''}" data-k="${x}">${LAY[x]} <small class="num">${tabCount(x)}</small></button>`).join('');
}
function panPinIntoView(p,animate=true){
 if(!U||!hasPin(p)||!isB1Phone()||U.sel||U.sheet==='full')return;
 const {midTop,minTop}=sheetMetrics();
 const topLim=U.sheet==='mid'?118:118;
 const botLim=(U.sheet==='mid'?midTop:minTop)-26;
 const pt=U.m.latLngToContainerPoint([p.lat,p.lng]);
 if(pt.x>=36&&pt.x<=innerWidth-76&&pt.y>=topLim&&pt.y<=botLim)return;
 const targetY=(topLim+botLim)/2;
 const targetX=(innerWidth-40)/2;
 const dx=pt.x-targetX,dy=pt.y-targetY;
 U.m.panBy([dx,dy],{animate});
}
function syncDetailStuck(){
 const bk=$('#use .sd .back');
 if(!bk)return;
 bk.classList.toggle('is-stuck',isB1Phone()&&Boolean(U?.sel)&&!mapLarge&&scrollY>120);
}
function bindSheetGesture(){
 const el=$('#use');if(!el)return;
 let dg=null;
 el.addEventListener('pointerdown',e=>{
  if(!isB1Phone()||!U||pickingStay||e.button>0)return;
  if(U.sel){
   if(!mapLarge){
    const grip=e.target.closest('.b1-det-grip');
    if(!grip)return;
    const sheet=$('.sd',el);if(!sheet)return;
    dg={mode:'det-down',pid:e.pointerId,sheet,dock:$('.b1-det-dock',el),startY:e.clientY,lastY:e.clientY,lastT:performance.now(),vy:0,moved:false};
    try{grip.setPointerCapture(e.pointerId)}catch{}
   }else{
    const peek=e.target.closest('.b1-det-peek');
    if(!peek)return;
    dg={mode:'det-up',pid:e.pointerId,sheet:peek,startY:e.clientY,lastY:e.clientY,lastT:performance.now(),vy:0,moved:false};
    try{peek.setPointerCapture(e.pointerId)}catch{}
   }
   return;
  }
  const grip=e.target.closest('.b1-sheet-grip,.b1-mid-view .sheet-sec-hd');
  if(!grip)return;
  const sheet=grip.closest('.sd,.dy');if(!sheet)return;
  const m=sheetMetrics();
  const curTop=U.sheet==='full'?m.fullTop:U.sheet==='min'?m.minTop:m.midTop;
  dg={mode:'sheet',pid:e.pointerId,sheet,startY:e.clientY,lastY:e.clientY,lastT:performance.now(),vy:0,curTop,moved:false,m};
  try{grip.setPointerCapture(e.pointerId)}catch{}
 });
 el.addEventListener('pointermove',e=>{
  if(!dg||e.pointerId!==dg.pid)return;
  const dy=e.clientY-dg.startY;
  if(!dg.moved&&Math.abs(dy)<6)return;
  if(!dg.moved){dg.moved=true;$('#use')?.classList.add('is-dragging');if(dg.mode==='det-down')U?.m.invalidateSize({animate:false,pan:false})}
  const now=performance.now(),dt=Math.max(1,now-dg.lastT);
  dg.vy=(e.clientY-dg.lastY)/dt;dg.lastY=e.clientY;dg.lastT=now;
  if(dg.mode==='det-down'){
   const pull=Math.max(0,dy);
   dg.sheet.style.transform=pull?`translate3d(0,${Math.round(pull)}px,0)`:'';
   if(dg.dock){
    const p=Math.min(1,pull/160);
    dg.dock.style.transform=pull?`translate3d(0,${Math.round(p*88)}px,0)`:'';
    dg.dock.style.opacity=pull?String(Math.max(0,1-p*1.2)):'';
   }
   return;
  }
  if(dg.mode==='det-up'){
   const lift=Math.min(0,Math.max(-180,dy));
   dg.sheet.style.transform=lift?`translate3d(0,${Math.round(lift)}px,0)`:'';
   return;
  }
  const clamped=Math.max(dg.m.fullTop,Math.min(dg.m.minTop,dg.curTop+dy));
  dg.sheet.style.height=`${Math.round(innerHeight-clamped)}px`;
 });
 const finish=e=>{
  if(!dg||e.pointerId!==dg.pid)return;
  const d=dg;dg=null;
  $('#use')?.classList.remove('is-dragging');
  if(d.mode==='det-down'){
   d.sheet.style.transform='';
   if(d.dock){d.dock.style.transform='';d.dock.style.opacity=''}
   if(!d.moved)return;
   suppressClickUntil=performance.now()+220;
   const dy=e.clientY-d.startY;
   if(e.type!=='pointercancel'&&(dy>=64||d.vy>0.35))setMapLarge(true);
   else U?.m.invalidateSize({animate:false,pan:false});
   return;
  }
  if(d.mode==='det-up'){
   d.sheet.style.transform='';
   if(!d.moved)return;
   suppressClickUntil=performance.now()+220;
   const dy=e.clientY-d.startY;
   if(e.type!=='pointercancel'&&(dy<=-48||d.vy<-0.35))setMapLarge(false);
   return;
  }
  d.sheet.style.height='';
  if(!d.moved||e.type==='pointercancel')return;
  suppressClickUntil=performance.now()+220;
  const cur=Math.max(d.m.fullTop,Math.min(d.m.minTop,d.curTop+(e.clientY-d.startY)));
  let next='mid';
  if(d.vy>0.38){next=U.sheet==='full'?'mid':'min'}
  else if(d.vy<-0.38){next=U.sheet==='min'?'mid':'full'}
  else{
   const pts=[['full',d.m.fullTop],['mid',d.m.midTop],['min',d.m.minTop]];
   pts.sort((a,b)=>Math.abs(a[1]-cur)-Math.abs(b[1]-cur));
   next=pts[0][0];
  }
  setSheet(next);
 };
 el.addEventListener('pointerup',finish);
 el.addEventListener('pointercancel',finish);
}
function use(id){const el=$('#use');if(!U){grow();el.innerHTML=`<aside class="sd" aria-label="장소"></aside><div class="mw"><div class="mp map"></div><div class="map-scrim-top" aria-hidden="true"></div><div class="ly" role="group" aria-label="지도에 보일 것"></div><div class="pick-bar" hidden><span>숙소 자리를 누르세요</span><button type="button" class="btn" data-stay-pick-cancel>취소</button></div><button type="button" class="map-sz" data-map-size aria-pressed="false">지도 크게</button><button type="button" class="pane-tog l" data-fold="l"></button><button type="button" class="pane-tog r" data-fold="r"></button></div><div class="pt seg" role="tablist" aria-label="장소와 내 하루"><div class="dock-seg"><button type="button" role="tab" aria-selected="true" class="dock-seg-btn on" data-t="p"><span class="b1-use-mob">${IC_PIN}</span><span>장소</span></button><button type="button" role="tab" aria-selected="false" class="dock-seg-btn" data-t="d"><span class="b1-use-mob">${IC_CAL}</span><span>내 하루</span><span class="dock-count b1-use-mob num" id="b1-day-cnt" hidden></span></button></div></div><section class="dy" aria-label="내 하루"></section>`;el.dataset.t='p';el.dataset.sheet='mid';
  const m=createMap($('.mp',el),{zoomControl:false}).setView([D.center.lat,D.center.lng],14);m.attributionControl.setPrefix('');tiles(m);L.control.zoom({position:'bottomright'}).addTo(m);addMapToggle(m,$('.mw',el));window.TripLocate?.attach?.(m,$('.mw',el),{minZoom:14,cityName:NAME,cityCenter:D.center,onPosition:pos=>{myPos=pos;if(U&&!$('#use').hidden){if(!U.sel)side();plan()}},toast});
  U={m,rail:L.layerGroup().addTo(m),metro:L.layerGroup().addTo(m),stops:L.layerGroup().addTo(m),g:L.layerGroup().addTo(m),ln:L.layerGroup().addTo(m),k:pendingMapKind&&COLS.includes(pendingMapKind)?pendingMapKind:(COLS[0]||'see'),on:new Set(['see','eat','etc'].filter(k=>COLS.includes(k))),sel:null,returnTab:null,sheet:'mid',carouselId:null,scroll:0,dyScroll:0,mk:{}};pendingMapKind=null;m.on('moveend',drawPins);m.on('railbase',()=>{if(U)window.TransitMap?.drawRail?.(m,U.rail)});window.TripTheme?.subscribe?.(()=>{if(U)drawPins()});
  new ResizeObserver(()=>m.invalidateSize({animate:false})).observe($('.mp',el));applyUseFold();mapLarge=phone()&&getFold('mapLg');U.sheet=isB1Phone()&&mapLarge?'min':'mid';applyMapLarge(false);bindDayDrag();bindSheetGesture();if(day().ids.length)fitDay();setTab('p')}
 closeTapCard(true);closeDetMoreModal(true);
 const prevSel=U.sel;
 U.sel=by[id]?id:null;
 if(!prevSel&&U.sel)U.returnTab=el.dataset.t||'p';
 if(U.sel){document.body.dataset.det='map';if(phone()&&mapLarge)setMapLarge(false,true)}else delete document.body.dataset.det;
 if(U.sel){const sk=kindOf(by[id]);if(COLS.includes(sk)){U.k=sk;U.on.add(sk);U.carouselId=id}}else if(pendingMapKind&&COLS.includes(pendingMapKind)){U.k=pendingMapKind;U.on.add(pendingMapKind);pendingMapKind=null}
 syncCityBrand();renderCatRibbon();layers();side();plan();syncSheetChrome();syncDockCount();U.m.invalidateSize();
 if(!U.sel&&U.returnTab){const backTab=U.returnTab;U.returnTab=null;if(phone()&&backTab==='d'){setTab('d');const dySc=isB1Phone()?($('.dy .b1-sheet-scroll')||$('.dy')):$('.dy');if(dySc)dySc.scrollTop=U.dyScroll||0}}
 const sig=Y.d+day().ids.join();if(!U.sel&&U.sig!==undefined&&U.sig!==sig)fitDay();U.sig=sig;
 if(U.sel){if(phone())setTab('p');scrollTo(0,0);syncDetailStuck();if(hasPin(by[id])){const target=[by[id].lat,by[id].lng];U.m.setView(target,Math.max(15,U.m.getZoom()),{animate:false});requestAnimationFrame(()=>{U.m.invalidateSize({animate:false});if(U.sel===id)U.m.setView(target,Math.max(15,U.m.getZoom()),{animate:false})})}}
 drawPins()}
function applyUseFold(){const el=$('#use'),fl=getFold('useL'),fr=getFold('useR');el.classList.toggle('fold-l',fl);el.classList.toggle('fold-r',fr);const bl=$('[data-fold="l"]',el),br=$('[data-fold="r"]',el);if(bl){bl.textContent=fl?'›':'‹';bl.setAttribute('aria-label',fl?'장소 목록 펼치기':'장소 목록 접기');bl.setAttribute('aria-expanded',String(!fl))}if(br){br.textContent=fr?'‹':'›';br.setAttribute('aria-label',fr?'내 하루 펼치기':'내 하루 접기');br.setAttribute('aria-expanded',String(!fr))}U?.m.invalidateSize()}
function setUseFold(side,v){setFold(side==='l'?'useL':'useR',v);applyUseFold()}
const setTab=t=>{closeTapCard();if(phone()&&mapLarge){if(isB1Phone()&&!U?.sel)setSheet('mid',{skipFit:true});else setMapLarge(false)}$('#use').dataset.t=t;$$('.pt button').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))});syncSheetChrome();if(U&&!U.sel){if(t==='p'&&U.sheet==='mid'&&U.carouselId){syncCarouselToId(U.carouselId);requestAnimationFrame(()=>{if(U&&!U.sel&&U.sheet==='mid'&&$('#use')?.dataset.t==='p'&&U.carouselId)syncCarouselToId(U.carouselId)})}drawPins()}};
const layers=()=>$('.ly').innerHTML=COLS.map(k=>`<button data-ly="${k}" class="${k} ${U.on.has(k)?'on':''}" aria-pressed="${U.on.has(k)}"><i></i>${LAY[k]}</button>`).join('');
const fitDay=()=>{const l=[...day().ids,Y.base].filter(i=>hasPin(by[i])).map(i=>[by[i].lat,by[i].lng]);if(!l.length)return;if(isB1Phone()&&!U.sel){const {midTop,minTop}=sheetMetrics();const visBot=U.sheet==='min'?innerHeight-minTop+46:innerHeight-midTop+54;if(l.length===1){U.m.setView(l[0],Math.max(14,U.m.getZoom()),{animate:false});panPinIntoView({lat:l[0][0],lng:l[0][1]},false);return}U.m.fitBounds(L.latLngBounds(l),{paddingTopLeft:[24,118],paddingBottomRight:[66,visBot],maxZoom:14.5,animate:false});return}if(l.length<=2){const b=U.m.getBounds();if(l.some(ll=>!b.contains(ll)))U.m.panTo(L.latLngBounds(l).getCenter());return}const padTL=phone()?(mapLarge?[16,56]:[28,52]):[40,60],padBR=phone()?(mapLarge?[56,72]:[28,28]):[60,48];U.m.fitBounds(L.latLngBounds(l),{paddingTopLeft:padTL,paddingBottomRight:padBR,maxZoom:14,animate:false})};
const anchor=()=>[...day().ids].reverse().map(i=>by[i]).find(hasPin)||(hasPin(by[Y.base])?by[Y.base]:null);
const ORD={see:'tier',eat:'reviews',rent:'price',etc:'near'};
function sorted(k,a){const o=ORD[k],v=p=>p.v??1e9,d=p=>hasPin(p)&&hasPin(a)?km(a,p):1e9;return [...LIST[k]].sort((x,y)=>o==='near'?d(x)-d(y):o==='reviews'?byReviews(x,y):o==='price'?v(x)-v(y)||!x.fee-!y.fee||d(x)-d(y):0)}
function updateCarouselHeader(track){
 if(!track||!track.offsetWidth)return;
 if(U&&(U.sheet!=='mid'||performance.now()<(U.carouselLockUntil||0)))return;
 const cards=[...track.querySelectorAll('.place-hero-card')];
 if(!cards.length)return;
 const padL=parseFloat(getComputedStyle(track).paddingLeft)||18;
 const targetX=track.scrollLeft+padL;
 let best=cards[0],bestD=Infinity;
 for(const c of cards){const d=Math.abs(c.offsetLeft-targetX);if(d<bestD){bestD=d;best=c}}
 const pid=best.dataset.pid;
 for(const c of cards)c.classList.toggle('is-active',c===best);
 const hd=$('#b1-cat-heading'),ht=$('#b1-cat-hint');
 if(hd)hd.innerHTML=`${esc(best.dataset.grp||'')} <span class="num" style="color:var(--go-text)">${esc(best.dataset.gt||'')}</span>`;
 if(ht)ht.textContent=`옆으로 넘기기 · ${best.dataset.gi}/${best.dataset.gt}`;
 if(U&&pid&&U.carouselId!==pid){
  U.carouselId=pid;
  drawPins();
  if(by[pid])panPinIntoView(by[pid],true);
 }
}
function focusPlaceCard(id){
 const p=by[id];if(!p||!U)return;
 const pk=kindOf(p);
 if($('#use').dataset.t!=='p')setTab('p');
 if(U.sheet==='full')setSheet('mid',{skipFit:true});
 if(COLS.includes(pk)&&U.k!==pk){
  U.k=pk;U.on.add(pk);U.scroll=0;
  renderCatRibbon();layers();
 }
 U.carouselId=id;
 side();
 syncCarouselToId(id,{smooth:true});
 drawPins();
 panPinIntoView(p,true);
}
function side(){const s=$('.sd');
 if(U.sel){
  s.innerHTML=backBar(by[U.sel])+detail(by[U.sel]);
  s.scrollTop=0;
  observeBack($('.back',s),$('.acts',s),s);
  syncDetailStuck();
  const strip=$('.strip',s),cnt=$('.b1-ph-cnt',s),total=by[U.sel]?.photos?.length||0;
  if(strip&&cnt&&total>1){
   let raf=0;
   strip.addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const slides=[...strip.querySelectorAll('.pd-ph')];let bi=0,bd=Infinity;slides.forEach((sl,i)=>{const d=Math.abs(sl.offsetLeft-strip.scrollLeft-20);if(d<bd){bd=d;bi=i}});cnt.textContent=`${bi+1} / ${total}장`})},{passive:true});
  }
  return;
 }
 if(backObs){backObs.disconnect();backObs=null}
 const k=U.k,a=anchor(),c=U.m.getCenter(),from=a||{lat:c.lat,lng:c.lng};
 const l=sorted(k,from);
 if(!U.carouselId||!l.some(p=>p.id===U.carouselId))U.carouselId=l[0]?.id||null;
 const head=`<div class="hd"><div class="tb7">${COLS.map(x=>`<button data-k="${x}" class="${k===x?'on':''}">${LAY[x]}<small class="num">${tabCount(x)}</small></button>`).join('')}</div></div>`;
 const row=p=>{const d=hasPin(p)&&hasPin(myPos||from)?dist(km(myPos||from,p)):'',myDist=myPos&&d?` · <span class="nw">내 위치 ${esc(d)}</span>`:'',shut=hours(p,wd(Y.d))?.length===0;
  if(k==='eat'){
   const noIm=!p.photos.length,dl=eatDishLine(p);
   return `<div class="cd eat-cd${noIm?' no-im':''}" data-hov="${p.id}">${noIm?'':`<button class="im" data-open="${p.id}" aria-label="${esc(p.name)} 자세히">${pic(p)}</button>`}<button class="bd" data-open="${p.id}"><b>${esc(p.name)}</b>${localSub(p)}<span class="sm num sub">${esc(dl)}${myDist}</span></button><div class="cd-r">${gmapLink(p)}${addBtn(p.id)}</div></div>`;
  }
  if(k==='see')return `<div class="cd" data-hov="${p.id}"><button class="im" data-open="${p.id}" aria-label="${esc(p.name)} 자세히">${pic(p)}</button><button class="bd" data-open="${p.id}"><b>${esc(p.name)}</b>${localSub(p)}${priceOf(p)?`<span class="px num">${esc(priceOf(p))} ${inWon(p)}</span>`:''}<span class="sm num sub">${shut?'<b class="bad">'+esc(hourText(p,wd(Y.d),true))+'</b>':esc(hourText(p,wd(Y.d),true))}${myDist}</span><span class="w sub">${esc(TripLogic.stripHl(p.why))}</span></button>${addBtn(p.id)}</div>`;
  const title=placeTitle(p);
  const sub=k==='rent'?[p.deposit&&'보증금 '+p.deposit,p.minAge&&p.minAge+'세부터',rating(p)[0]]:[p.kind,p.hours];
  const right=TripLogic.canPlanKind(k)?`<div class="cd-r"><span class="sm sub num">${d}</span>${addBtn(p.id)}</div>`:`<span class="sm sub num">${d}</span>`;
  return `<div class="cd np${TripLogic.canPlanKind(k)?' rent-cd':''}" data-hov="${p.id}"><button data-open="${p.id}"><b>${esc(title)}</b>${k==='rent'?'':localSub(p,title)}${priceOf(p)?`<span class="px num">${esc(priceOf(p))} ${k==='rent'?inWon(p):''}</span>`:''}<span class="sub sm num">${sub.filter(Boolean).map(esc).join(' · ')}</span></button>${right}</div>`};
 const listHtml=k==='see'?groupedSeeHtml(l,row):l.map(row).join('');
 const tierCounts=k==='see'?[1,2,3].map(t=>l.filter(p=>(t===3?(p.tier!==1&&p.tier!==2):p.tier===t)).length):[];
 const tierSeen={1:0,2:0,3:0};
 const heroCards=l.map((p,idx)=>{
  const title=placeTitle(p),K=kindOf(p),plan=TripLogic.canPlanKind(K),shut=hours(p,wd(Y.d))?.length===0;
  let grpName=LAY[k],gi=idx+1,gt=l.length;
  if(k==='see'){const t=p.tier===1?1:p.tier===2?2:3;grpName=TripLogic.seeGroup(t);tierSeen[t]++;gi=tierSeen[t];gt=tierCounts[t-1]}
  else if(k==='rent')grpName='오토바이 대여점';
  else if(k==='etc')grpName='역·터미널';
  const savedTxt=cardSavedBadge(p.id),leftTxt=p.area||p.kind||'',rTxt=p.rating?`구글 ${String(p.rating).split(' ')[0]}`:'';
  const photoHtml=p.photos.length?`<button type="button" class="place-hero-photo" data-open="${p.id}" aria-label="${esc(title)} 자세히 보기">${pic(p)}<div class="place-hero-scrim" aria-hidden="true"></div><div class="photo-tag-row">${leftTxt?`<span class="photo-badge">${esc(leftTxt)}</span>`:'<span></span>'}${savedTxt?`<span class="photo-badge is-saved num">${esc(savedTxt)}</span>`:(rTxt?`<span class="photo-badge num">${esc(rTxt)}</span>`:'')}</div></button>`:'';
  const pr=priceOf(p),wTxt=p.v&&K!=='bed'?won(p.v):'',hTxt=hourText(p,wd(Y.d),true);
  const metaParts=[];
  if(pr)metaParts.push(`<b>${esc(pr)}</b>${wTxt?`<span>${esc(wTxt)}</span>`:''}`);
  if(hTxt)metaParts.push(`<span${shut?' class="bad"':''}>${esc(hTxt)}</span>`);
  if(rTxt&&(!p.photos.length||savedTxt))metaParts.push(`<span>${esc(rTxt)}</span>`);
  if(K==='rent'&&p.deposit)metaParts.push(`<span>보증금 ${esc(p.deposit)}</span>`);
  const desc=p.why||(K==='eat'?eatDishLine(p):'')||p.address||'';
  const actHtml=plan?`${cardDayBtn(p.id)}<button type="button" class="card-detail-btn" data-open="${p.id}">자세히</button>`:`${hasPin(p)?`<a class="card-add-btn" target="_blank" rel="noopener" href="${go2(p)}">${IC_DIR}<span>길 찾기</span></a>`:''}<button type="button" class="card-detail-btn" data-open="${p.id}">자세히</button>`;
  return `<article class="place-hero-card cd${p.photos.length?'':' no-photo'}${U.carouselId===p.id?' is-active':''}" data-pid="${p.id}" data-grp="${esc(grpName)}" data-gi="${gi}" data-gt="${gt}">${photoHtml}<div class="place-hero-body"><h2 class="place-hero-title"><button type="button" data-open="${p.id}">${esc(title)}</button></h2>${metaParts.length?`<p class="place-hero-meta num">${metaParts.join('<span>·</span>')}</p>`:''}${desc?`<p class="place-hero-desc">${esc(desc)}</p>`:''}<div class="place-hero-acts">${actHtml}</div></div></article>`;
 }).join('');
 const activeIdx=Math.max(0,l.findIndex(p=>p.id===U.carouselId));
 const firstP=l[activeIdx]||l[0];
 const firstGrp=firstP?(k==='see'?TripLogic.seeGroup(firstP.tier===1?1:firstP.tier===2?2:3):k==='rent'?'오토바이 대여점':k==='etc'?'역·터미널':LAY[k]):LAY[k];
 const firstGt=firstP&&k==='see'?tierCounts[(firstP.tier===1?1:firstP.tier===2?2:3)-1]:l.length;
 const gripHtml=`<div class="b1-sheet-grip b1-use-mob"><button type="button" class="b1-handle-btn" data-sheet-toggle aria-label="시트 높이 바꾸기" aria-expanded="${U.sheet==='full'}"><span class="sheet-handle" aria-hidden="true"></span></button><button type="button" class="b1-peek-bar" data-sheet-open="mid"><strong class="num">${esc(LAY[k])} ${l.length}곳</strong><span class="b1-peek-cta">목록 보기 ⌃</span></button></div>`;
 const midHtml=`<div class="b1-mid-view b1-use-mob"><div class="sheet-sec-hd"><h1 id="b1-cat-heading">${esc(firstGrp)} <span class="num" style="color:var(--go-text)">${firstGt}</span></h1><span id="b1-cat-hint" class="num">옆으로 넘기기 · 1/${firstGt}</span></div><div class="carousel-track" id="b1-carousel" tabindex="0" role="region" aria-label="장소 가로 목록">${heroCards}</div></div>`;
 s.innerHTML=`${gripHtml}${midHtml}<div class="b1-full-view b1-sheet-scroll">${head}<div class="b1-full-rows">${listHtml}</div></div>`;
 const fullScroll=$('.b1-sheet-scroll',s);
 if(isB1Phone()&&fullScroll)fullScroll.scrollTop=U.scroll;
 else s.scrollTop=U.scroll;
 $('.tb7 .on',s)?.scrollIntoView?.({inline:'nearest',block:'nearest'});
 const track=$('#b1-carousel',s);
 if(track){
  const curId=U.carouselId;
  if(curId){
   syncCarouselToId(curId);
   requestAnimationFrame(()=>{if(U&&!U.sel&&U.sheet==='mid'&&U.carouselId===curId)syncCarouselToId(curId)});
  }
  let tm=0;
  track.addEventListener('scroll',()=>{clearTimeout(tm);tm=setTimeout(()=>updateCarouselHeader(track),90)},{passive:true});
 }
}
const IC_GRIP='<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="3" r="1.15"/><circle cx="9.5" cy="3" r="1.15"/><circle cx="4.5" cy="7" r="1.15"/><circle cx="9.5" cy="7" r="1.15"/><circle cx="4.5" cy="11" r="1.15"/><circle cx="9.5" cy="11" r="1.15"/></svg>';
const IC_MORE='<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="12.5" cy="8" r="1.3"/></svg>';
const IC_EXT='<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4"/></svg>';
function plan(){const d=day(),w=wd(Y.d),L0=d.ids.map(i=>by[i]).filter(Boolean),b=by[Y.base],r=TL(),dt=dateOf(Y.d);let sum=0,prev=hasPin(b)?b:null;const leg=(x,y)=>{if(!hasPin(x)||!hasPin(y))return '';const k=km(x,y);sum+=k;return `<div class="gap num"><span>직선 ${dist(k)}</span><a class="gap-go" target="_blank" rel="noopener" href="${go2(y,x)}">길 보기${IC_EXT}</a></div>`};
 const rows=L0.map((p,i)=>{const g=i===0&&myPos&&hasPin(p)?`<div class="gap num"><span>내 위치에서 직선 ${dist(km(myPos,p))}</span><a class="gap-go" target="_blank" rel="noopener" href="${go2(p)}">길 보기${IC_EXT}</a></div>`:prev&&hasPin(p)?leg(prev,p):'';if(hasPin(p))prev=p;const title=placeTitle(p),bad=hours(p,w)?.length===0,hTxt=hourText(p,w,true),fTxt=p.fee||'',metaHtml=[hTxt&&`<span class="st-m ${bad?'bad':'sub'}">${esc(hTxt)}</span>`,fTxt&&`<span class="st-m sub">${esc(fTxt)}</span>`].filter(Boolean).join('<span class="st-sep sub">·</span>');return `<div class="st-w" data-i="${i}">${g}<div class="st1" data-i="${i}" data-id="${p.id}"><button type="button" class="st-h" data-st-h="${i}" aria-label="${esc(title)} 순서 옮기기" title="끌어서 순서 바꾸기">${IC_GRIP}</button><i class="st-num num">${i+1}</i><button type="button" class="im" data-open="${p.id}" aria-label="${esc(title)} 자세히">${pic(p)}</button><button type="button" class="st-tx" data-open="${p.id}" title="${esc(title)}"><b>${esc(title)}</b>${metaHtml?`<span class="st-meta sm num">${metaHtml}</span>`:''}</button><button type="button" class="st-more" data-move-day="${p.id}" aria-label="${esc(title)} 옮기기·빼기" title="날짜 옮기기·빼기">${IC_MORE}</button></div></div>`}).join('');
 const back=hasPin(b)&&L0.length&&prev?leg(prev,b)+'<div class="gap-end sm sub"><i></i><span>숙소로 돌아옴</span></div>':'',n=r?.s.n??null,k=cost(CITY,n),spend=L0.reduce((a,p)=>a+(kindOf(p)==='rent'||kindOf(p)==='etc'?0:(p.v||0)),0),pass=L0.some(p=>p.pass);
 const tripUrl=TripLogic.tripComStayUrl(CITY,r?.arrive,r?.leave);
 const stayAddBig=tripUrl?`<a class="btn main stay-add-big" target="_blank" rel="noopener" href="${esc(tripUrl)}" data-stay-add>숙소 직접 넣기</a>`:`<button type="button" class="btn main stay-add-big" data-stay-add>숙소 직접 넣기</button>`;
 const stayAddSm=tripUrl?`<a class="btn sm-stay" target="_blank" rel="noopener" href="${esc(tripUrl)}" data-stay-add aria-label="숙소 직접 넣기" title="숙소 추가">+</a>`:`<button type="button" class="btn sm-stay" data-stay-add aria-label="숙소 직접 넣기" title="숙소 추가">+</button>`;
 const baseHtml=CUSTOM_STAYS.length?`<div class="base-row"><select aria-label="출발하는 숙소"><option value="">출발 숙소 없음</option>${CUSTOM_STAYS.map(p=>`<option value="${p.id}" ${p.id===Y.base?'selected':''}>${esc(p.name)} · ${p.krw.toLocaleString()}원</option>`).join('')}</select>${stayAddSm}${b?.custom?`<button type="button" class="btn sm-stay" data-stay-edit="${b.id}">고치기</button>`:''}</div>`:stayAddBig;
 const dateNote=!r?'':r.arrive===null?'앞 도시의 박 수를 정하면 날짜가 나옵니다.':n===null?`${mdw(r.arrive)} 도착`:n===0?`${mdw(r.arrive)} 당일치기`:`${mdw(r.arrive)} ~ ${mdw(r.leave)}`;
 const shortDate=r&&r.arrive!==null;
 const cs=cityStops(),curIdx=cs.find(x=>x.r===r)?.i??null;
 const visitsHtml=cs.length>1?`<div class="stay-visits" role="tablist" aria-label="방문 회차">${cs.map((x,k)=>{const arr=x.r.arrive;const lbl=arr!==null?`${k+1}차 · ${md(arr)}`:`${k+1}차`;return `<button type="button" role="tab" aria-selected="${x.i===curIdx}" class="num ${x.i===curIdx?'on':''}" data-stop-idx="${x.i}">${esc(lbl)}</button>`}).join('')}</div>`:'';
 const dyGrip=`<div class="b1-sheet-grip b1-use-mob"><button type="button" class="b1-handle-btn" data-sheet-toggle aria-label="시트 높이 바꾸기" aria-expanded="${U?.sheet==='full'}"><span class="sheet-handle" aria-hidden="true"></span></button><button type="button" class="b1-peek-bar" data-sheet-open="mid"><strong class="num">${esc(dayName(Y.d))} · ${L0.length}곳</strong><span class="b1-peek-cta">일정 보기 ⌃</span></button></div>`;
 const dyHeadMob=`<div class="sheet-sec-hd b1-use-mob b1-day-hd"><h2>${esc(NAME)} 내 하루</h2>${shortDate?`<span class="num">${esc(dateNote)}${n>0?` · ${n}박`:n===0?' · 당일':''}</span>`:''}</div>`;
 $('.dy').innerHTML=`${dyGrip}<div class="b1-sheet-scroll">${dyHeadMob}<div class="stay">${visitsHtml}<div class="stay-hd"><span class="stay-title">${NAME}에서 자는 밤</span>${shortDate?`<span class="stay-dates sub sm num">${dateNote}</span>`:''}</div>${r?`<div class="nt2"><div class="nt-step"><button type="button" data-n="-1" aria-label="하루 줄이기" ${n===null?'disabled':''}>−</button><output class="num">${n===null?'미정':n===0?'0박':n+'박'}</output><button type="button" data-n="1" aria-label="하루 늘리기">+</button></div><button type="button" class="dt-tog ${n===0?'on':''}" data-daytrip aria-pressed="${n===0}">당일치기</button></div>${!shortDate?`<p class="stay-note sub sm">${dateNote}</p>`:''}`:'<p class="stay-note sub sm">전체 여행에 들어 있지 않은 도시입니다.</p><button type="button" class="btn main stay-add-trip" data-add-trip>전체 여행에 넣기</button>'}</div>
 <div class="dt2" role="tablist" aria-label="날짜">${Y.days.map((_,i)=>{const x=dateOf(i);return `<button type="button" role="tab" aria-selected="${i===Y.d}" data-d="${i}" class="num ${i===Y.d?'on':''} ${n!==null&&i>n?'out':''}">${x===null?`${i+1}일차`:`<span>${md(x)}</span><small>${W[wdOf(x)]}</small>`}</button>`}).join('')}<button type="button" class="dt-add" data-newday aria-label="하루 더하기" title="하루 더하기">+</button></div>${n!==null&&Y.d>n?'<p class="bad sm dy-warn">머무는 날 밖의 하루입니다.</p>':''}${dt===null?`<div class="wd" role="group" aria-label="요일">${W.map((x,i)=>`<button type="button" data-wd="${i}" class="${i===d.wd?'on':''}">${x}</button>`).join('')}</div>`:''}<div class="base"><i aria-hidden="true"></i>${baseHtml}</div><div class="st-ls">${rows||'<div class="dy-empty"><p>아직 담은 곳이 없습니다</p><span class="sub sm">장소 목록에서 담으면 이 날 일정에 순서대로 들어갑니다.</span></div>'}</div>${back}${L0.length?`<div class="sum dy-sum num"><b>${L0.length}곳 · 직선 합계 ${dist(sum)}</b><p class="sub sm">입장료와 식당 ${won(spend)}${pass?' + 앙코르 입장권':''}. 실제 길은 직선보다 깁니다.</p></div>`:''}${Y.days.length>1&&!L0.length&&(n===null||Y.days.length>n+1)?`<button type="button" class="btn dy-delday" data-delday>이 하루 지우기</button>`:''}
 <div class="sum dy-budget"><p class="num"><b class="big">${n>0?`${NAME} 약 ${won(k.sum)}`:n===0?`${NAME} 당일치기${k.sum?` · 약 ${won(k.sum)}`:''}`:`하루 약 ${won(k.perDay)}`}</b></p>${n!==null?costRows(k,CITY):'<p class="sub sm">자는 밤을 정하면 이 도시에서 쓸 돈이 나옵니다.</p>'}</div></div>`;
 syncCityBrand();syncDockCount();
 const bSel=$('.base select');if(bSel)bSel.onchange=e=>{Y.base=e.target.value;syncStays();save();plan();side();drawPins();fitDay()};
 const onDay=$('.dy .dt2 .on');if(onDay&&phone())onDay.scrollIntoView({inline:'center',block:'nearest'})}
/* Pointer Events 드래그 앤 드롭 정렬 (사이에 끼워 넣기 + 날짜 탭 드롭) */
let stDrag=null,suppressClickUntil=0;
function startStDrag(d){
 const rect=d.cardEl.getBoundingClientRect();
 d.active=true;
 d.offsetX=d.startX-rect.left;
 d.offsetY=d.startY-rect.top;
 const ghost=d.cardEl.cloneNode(true);
 ghost.className='st1 st-ghost';
 ghost.style.cssText=`position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;margin:0;z-index:2200;pointer-events:none;`;
 document.body.appendChild(ghost);
 d.ghostEl=ghost;
 const ls=$('.dy .st-ls');
 if(ls){
  const line=document.createElement('div');
  line.className='st-drop-line';
  line.hidden=true;
  ls.appendChild(line);
  d.lineEl=line;
 }
 d.rowEl.classList.add('dragging');
 document.body.classList.add('st-dragging');
 const dy=isB1Phone()?($('.dy .b1-sheet-scroll')||$('.dy')):$('.dy');
 if(dy){
  d.timer=setInterval(()=>{
   if(!stDrag||!stDrag.active)return;
   const r=dy.getBoundingClientRect();
   let scrolled=false;
   if(stDrag.curY<r.top+56){dy.scrollTop-=10;scrolled=true}
   else if(stDrag.curY>r.bottom-56){dy.scrollTop+=10;scrolled=true}
   if(scrolled)updateStDrag(stDrag.curX,stDrag.curY);
  },24);
 }
}
function clearStShift(){
 for(const el of $$('.dy .st-w.shift-up,.dy .st-w.shift-dn'))el.classList.remove('shift-up','shift-dn');
}
function updateStDrag(clientX,clientY){
 const d=stDrag;if(!d||!d.active)return;
 const dx=clientX-d.startX,dyMove=clientY-d.startY;
 if(d.ghostEl)d.ghostEl.style.transform=`translate3d(${dx}px,${dyMove}px,0) scale(1.01)`;
 // 날짜 탭 위로 드래그했는지 확인
 const dayBtns=[...$$('.dy .dt2 button[data-d]')];
 let hitDay=null;
 for(const btn of dayBtns){
  const br=btn.getBoundingClientRect();
  if(clientX>=br.left&&clientX<=br.right&&clientY>=br.top&&clientY<=br.bottom){
   if(+btn.dataset.d!==Y.d)hitDay=btn;
   break;
  }
 }
 if(d.hoverDayBtn&&d.hoverDayBtn!==hitDay)d.hoverDayBtn.classList.remove('drop-target');
 d.hoverDayBtn=hitDay;
 if(hitDay){
  hitDay.classList.add('drop-target');
  if(d.lineEl)d.lineEl.hidden=true;
  clearStShift();
  d.targetIdx=null;
  return;
 }
 // 같은 날 일정 항목 사이 삽입 위치 계산
 const ls=$('.dy .st-ls');
 if(!ls||!d.lineEl)return;
 const rows=[...ls.querySelectorAll(':scope > .st-w')];
 const cards=rows.map(w=>w.querySelector(':scope > .st1')).filter(Boolean);
 if(!cards.length){d.lineEl.hidden=true;clearStShift();d.targetIdx=null;return}
 const lsRect=ls.getBoundingClientRect();
 const rects=cards.map(c=>c.getBoundingClientRect());
 let slot=rects.length;
 for(let i=0;i<rects.length;i++){
  if(clientY<rects[i].top+rects[i].height/2){slot=i;break}
 }
 d.targetIdx=slot;
 clearStShift();
 if(slot===d.idx||slot===d.idx+1){
  d.lineEl.hidden=true;
  return;
 }
 if(slot>0)rows[slot-1]?.classList.add('shift-up');
 if(slot<rows.length)rows[slot]?.classList.add('shift-dn');
 let y;
 if(slot===0)y=rects[0].top-lsRect.top-4;
 else if(slot===rects.length)y=rects[rects.length-1].bottom-lsRect.top+4;
 else y=(rects[slot-1].bottom+rects[slot].top)/2-lsRect.top;
 d.lineEl.style.top=`${Math.round(y)}px`;
 d.lineEl.hidden=false;
}
function stopStDrag(cancel=false){
 const d=stDrag;if(!d)return;
 stDrag=null;
 if(d.timer)clearInterval(d.timer);
 clearStShift();
 d.ghostEl?.remove();
 d.lineEl?.remove();
 d.rowEl?.classList.remove('dragging');
 d.hoverDayBtn?.classList.remove('drop-target');
 document.body.classList.remove('st-dragging');
 if(!d.active){window.TripSync?.flushRedraw?.();return}
 suppressClickUntil=performance.now()+260;
 if(cancel){window.TripSync?.flushRedraw?.();return}
 if(d.hoverDayBtn){
  const to=+d.hoverDayBtn.dataset.d,snap=snapshotDays();
  const res=TripLogic.movePlaceToDay(Y.days,d.id,to);
  if(res.changed){
   Y.days=res.days;
   refresh();side();
   toast(`${dayName(res.toIdx)}로 옮겼습니다`,{actionLabel:'되돌리기',ms:6000,onAction:()=>restoreDays(snap)});
  }
  window.TripSync?.flushRedraw?.();
  return;
 }
 if(d.targetIdx!==null&&d.targetIdx!==d.idx&&d.targetIdx!==d.idx+1){
  const a=day().ids;
  const [moved]=a.splice(d.idx,1);
  const insertAt=d.targetIdx>d.idx?d.targetIdx-1:d.targetIdx;
  a.splice(insertAt,0,moved);
  refresh();
  const landed=$(`.dy .st1[data-id="${moved}"]`);
  if(landed){
   landed.classList.add('st-landed');
   setTimeout(()=>landed.classList.remove('st-landed'),420);
  }
 }
 window.TripSync?.flushRedraw?.();
}
function bindDayDrag(){
 const dy=$('.dy');if(!dy)return;
 dy.addEventListener('pointerdown',e=>{
  if(stDrag||e.button>0)return;
  const h=e.target.closest('.st-h');
  const card=e.target.closest('.st1');
  if(!card)return;
  if(!h){
   if(e.pointerType==='touch')return;
   if(e.target.closest('.st-more'))return;
  }
  const rowEl=card.closest('.st-w');if(!rowEl)return;
  const idx=+card.dataset.i,id=card.dataset.id;
  if(h)e.preventDefault();
  try{(h||card).setPointerCapture(e.pointerId)}catch{}
  stDrag={idx,id,pid:e.pointerId,startX:e.clientX,startY:e.clientY,curX:e.clientX,curY:e.clientY,active:false,fromHandle:Boolean(h),rowEl,cardEl:card,ghostEl:null,lineEl:null,offsetX:0,offsetY:0,targetIdx:null,hoverDayBtn:null,timer:null};
  if(h){startStDrag(stDrag);updateStDrag(e.clientX,e.clientY)}
 });
 addEventListener('pointermove',e=>{
  if(!stDrag||e.pointerId!==stDrag.pid)return;
  stDrag.curX=e.clientX;stDrag.curY=e.clientY;
  if(!stDrag.active){
   if(Math.hypot(e.clientX-stDrag.startX,e.clientY-stDrag.startY)<6)return;
   e.preventDefault();
   startStDrag(stDrag);
  }
  updateStDrag(e.clientX,e.clientY);
 });
 addEventListener('pointerup',e=>{if(stDrag&&e.pointerId===stDrag.pid)stopStDrag(false)});
 addEventListener('pointercancel',e=>{if(stDrag&&e.pointerId===stDrag.pid)stopStDrag(true)});
}
function drawPins(){if(!U)return;const {m}=U;window.TransitMap?.drawRail?.(m,U.rail);window.TransitMap?.drawMetro?.(m,U.metro,CITY);if(pickingStay){U.g.clearLayers();U.stops.clearLayers();return}const ids=day().ids.filter(i=>by[i]),sel=U.sel&&by[U.sel];U.ln.clearLayers();const path=[by[Y.base],...ids.map(i=>by[i]),by[Y.base]].filter(hasPin);if(ids.length&&path.length>1){const dark=Boolean(window.TripTheme?.isDark?.());const ll=path.map(p=>[p.lat,p.lng]);L.polyline(ll,{color:dark?'#0b0c0d':'#fff',weight:7,opacity:.85,interactive:false}).addTo(U.ln);L.polyline(ll,{color:dark?'#34d399':'#0b6e4f',weight:4,dashArray:'2 9',interactive:false}).addTo(U.ln)}
 if(m.getZoom()<=13)window.TransitMap?.drawStops?.(m,U.stops,window.TRANSIT?.stops,{excludeCity:CITY,showBusMinZoom:7,nameMinZoom:11});
 else U.stops.clearLayers();
 const ks=[U.k,...COLS.filter(k=>k!==U.k)].filter(k=>U.on.has(k)),pool=ks.flatMap(k=>LIST[k]),set=[...new Set([sel,...ids.map(i=>by[i]),by[Y.base],...pool].filter(Boolean))];
 const useB1Tap=isB1Phone()&&!U.sel&&U.sheet!=='min';
 const hotId=U.sel||(isB1Phone()&&!U.sel&&$('#use')?.dataset.t==='p'&&U.sheet==='mid'?U.carouselId:null);
 U.mk=pins(m,U.g,set,{hot:hotId,num:i=>ids.indexOf(i)+1,pick:i=>{if(getFold('useL'))setUseFold('l',false);location.hash='#map/'+i},tap:useB1Tap?p=>focusPlaceCard(p.id):null})}
/* 이미지 확대 모달 */
function ensureImgModal(){
 let el=$('#img-modal');
 if(!el){
  el=document.createElement('div');el.id='img-modal';el.className='modal img-modal';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-img-close]'))closeImgModal()});
 }
 return el;
}
function openImgModal(src,cap=''){
 if(!src)return;
 const el=ensureImgModal();
 el.innerHTML=`<button type="button" class="img-x" data-img-close aria-label="닫기">✕</button><div class="imbox" role="dialog" aria-modal="true" aria-label="${esc(cap||'사진 크게 보기')}"><img src="${esc(src)}" alt="${esc(cap||'')}">${cap?`<p class="imcap">${esc(cap)}</p>`:''}</div>`;
 el.hidden=false;
 cityOverlay.push('img');
 el.querySelector('.img-x')?.focus();
}
function closeImgModal(fromPop=false){
 const el=$('#img-modal');
 if(el&&!el.hidden){el.hidden=true;syncOverlayPop(fromPop)}
}
/* 숙소 직접 넣기 */
let stayDraft=null,pickingStay=false,stayTrigger=null,pickHandler=null;
function ensureStayModal(){
 let el=$('#stay-modal');
 if(!el){
  el=document.createElement('div');el.id='stay-modal';el.className='modal';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el)closeStayModal()});
  el.addEventListener('keydown',e=>{
   if(e.key==='Tab'){
    const f=[...el.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);
    if(!f.length)return;
    const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  });
 }
 return el;
}
function closeStayModal(restoreFocus=true,fromPop=false){const el=$('#stay-modal');if(el&&!el.hidden){el.hidden=true;syncOverlayPop(fromPop)}if(restoreFocus&&stayTrigger&&stayTrigger.isConnected){stayTrigger.focus({preventScroll:true});stayTrigger=null}window.TripSync?.flushRedraw?.()}
function updatePosInfo(val,infoEl){
 if(!infoEl)return;
 const s=String(val||'').trim();
 if(!s){infoEl.textContent='';infoEl.className='sm sub';infoEl.hidden=true;return}
 if(TripLogic.isShortMapUrl(s)){
  infoEl.textContent='짧은 주소에는 자리가 들어 있지 않습니다. 구글 지도에서 숙소를 길게 누르면 나오는 숫자 두 개를 붙여 넣습니다.';
  infoEl.className='sm bad';infoEl.hidden=false;return;
 }
 const pos=TripLogic.parseLatLng(s);
 if(!pos){infoEl.textContent='';infoEl.className='sm sub';infoEl.hidden=true;return}
 const d=km(D.center,pos);
 if(d>50){
  infoEl.textContent=`${NAME} 가운데에서 ${Math.round(d).toLocaleString()}km 떨어진 자리입니다`;
  infoEl.className='sm bad num';
 }else{
  infoEl.textContent=`${NAME} 가운데에서 ${dist(d)}`;
  infoEl.className='sm sub num';
 }
 infoEl.hidden=false;
}
function openStayModal(init={},triggerEl=null){
 if(triggerEl)stayTrigger=triggerEl;
 const el=ensureStayModal();
 const editing=Boolean(init.id);
 const posStr=init.pos||(init.lat!=null&&init.lng!=null?`${init.lat}, ${init.lng}`:'');
 const r=TL(),tripUrl=!editing?TripLogic.tripComStayUrl(CITY,r?.arrive,r?.leave):'';
 const tripLinkHtml=tripUrl?`<p class="stay-trip-row"><a class="btn stay-trip-link" target="_blank" rel="noopener" href="${esc(tripUrl)}">Trip.com에서 숙소 보기</a></p>`:'';
 el.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-label="${editing?'숙소 고치기':'숙소 직접 넣기'}"><h2>${editing?'숙소 고치기':'숙소 직접 넣기'}</h2>${tripLinkHtml}<form id="stay-form" novalidate><label>이름<input type="text" id="st-name" value="${esc(init.name||'')}" placeholder="예: 사이공 호스텔"></label><label>1박 값 (원)<input type="text" inputmode="numeric" id="st-krw" value="${esc(init.krw!=null?String(init.krw):'')}" placeholder="예: 15,000"></label><label>자리 (구글 지도 주소 또는 위도, 경도)<div class="pos-row"><input type="text" id="st-pos" value="${esc(posStr)}" placeholder="10.7712, 106.6981 또는 구글 지도 주소"><button type="button" class="btn" data-stay-pick>지도에서 고르기</button></div><span id="st-pos-info" class="sm sub" hidden></span></label><p class="bad sm" id="st-err" role="alert" hidden></p><div class="macts"><button type="submit" class="btn main">저장</button><button type="button" class="btn" data-stay-cancel>취소</button></div></form></div>`;
 el.hidden=false;
 cityOverlay.push('stay');
 const posInp=$('#st-pos',el),posInfo=$('#st-pos-info',el);
 updatePosInfo(posInp.value,posInfo);
 posInp.oninput=()=>updatePosInfo(posInp.value,posInfo);
 $('#st-name',el)?.focus();
 $('#stay-form',el).onsubmit=e=>{
  e.preventDefault();
  const name=$('#st-name',el).value.trim(),krw=TripLogic.parseKrw($('#st-krw',el).value),posVal=$('#st-pos',el).value,pos=TripLogic.parseLatLng(posVal),err=$('#st-err',el);
  if(!name||!krw){err.textContent='이름과 1박 값(원)을 적습니다.';err.hidden=false;return}
  if(!pos){err.textContent=TripLogic.isShortMapUrl(posVal)?'짧은 주소에는 자리가 들어 있지 않습니다. 구글 지도에서 숙소를 길게 누르면 나오는 숫자 두 개를 붙여 넣습니다.':'구글 지도 주소나 "위도, 경도"를 넣거나 지도에서 고릅니다.';err.hidden=false;return}
  const saved=TripLogic.saveCustomStay(localStorage,CITY,{id:init.id,name,krw,lat:pos.lat,lng:pos.lng});
  if(!editing)Y.base=saved.id;
  syncStays();save();closeStayModal(true,true);stayDraft=null;
  toast(editing?'숙소를 고쳤습니다':'숙소를 저장했습니다');
  if(!$('#use').hidden){
   const nextHash=`#map/${saved.id}`;
   if(location.hash===nextHash){if(cityOverlay.isActive())cityOverlay.pop();use(saved.id)}
   else cityOverlay.replaceTo(nextHash);
  }
 };
}
function endStayPick(reopen=false){
 if(!pickingStay)return;
 pickingStay=false;
 if(U&&pickHandler){U.m.off('click',pickHandler);pickHandler=null}
 const useEl=$('#use');
 if(useEl){
  useEl.classList.remove('picking');
  $('.mp',useEl)?.classList.remove('pick-stay');
  const pb=$('.pick-bar',useEl);if(pb)pb.hidden=true;
 }
 if(U){U.m.invalidateSize();drawPins()}
 if(reopen&&stayDraft)openStayModal({...stayDraft});
}
function startStayPick(){
 const el=$('#stay-modal');
 stayDraft={id:stayDraft?.id||'',name:$('#st-name',el)?.value||'',krw:$('#st-krw',el)?.value||'',pos:$('#st-pos',el)?.value||''};
 closeStayModal(false);
 pickingStay=true;
 if($('#use').hidden)location.hash='#map';
 const attach=()=>{
  if(!U||!pickingStay)return;
  const useEl=$('#use');
  useEl.classList.add('picking');
  $('.mp',useEl).classList.add('pick-stay');
  const pb=$('.pick-bar',useEl);if(pb)pb.hidden=false;
  U.g.clearLayers();
  U.m.invalidateSize();
  pickHandler=e=>{
   const lat=Math.round(e.latlng.lat*1e6)/1e6,lng=Math.round(e.latlng.lng*1e6)/1e6;
   endStayPick(false);
   openStayModal({...stayDraft,pos:`${lat}, ${lng}`,lat,lng});
  };
  U.m.on('click',pickHandler);
 };
 if(U)attach();else setTimeout(attach,50);
}
/* 다른 날로 옮기기 메뉴 */
function ensureDayMenu(){
 let el=$('#day-menu');
 if(!el){
  el=document.createElement('div');el.id='day-menu';el.className='modal';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el)closeDayMenu()});
 }
 return el;
}
function closeDayMenu(fromPop=false){
 const el=$('#day-menu');
 if(el&&!el.hidden){el.hidden=true;dayMenuOpen=false;syncOverlayPop(fromPop)}
 if(dayMenuTrigger&&dayMenuTrigger.isConnected){dayMenuTrigger.focus({preventScroll:true});dayMenuTrigger=null}
 window.TripSync?.flushRedraw?.();
}
function openDayMenu(id,triggerEl=null){
 const p=by[id];if(!p)return;
 if(triggerEl)dayMenuTrigger=triggerEl;
 const el=ensureDayMenu(),cur=inDay(id),idx=cur===Y.d?day().ids.indexOf(id):-1;
 const ordHtml=idx>=0?`<p class="dm-sec">순서</p><div class="dm-ord"><button type="button" class="dm-it" data-dm-mv="-1" data-dm-id="${id}" ${idx===0?'disabled':''}>위로</button><button type="button" class="dm-it" data-dm-mv="1" data-dm-id="${id}" ${idx>=day().ids.length-1?'disabled':''}>아래로</button></div>`:'';
 el.innerHTML=`<div class="mbox dm-box" role="dialog" aria-modal="true" aria-label="${esc(placeTitle(p))} 날짜 고르기"><h2>${esc(placeTitle(p))}</h2>${ordHtml}<p class="dm-sec">날짜 옮기기</p><div class="dm-ls">${Y.days.map((_,i)=>`<button type="button" class="dm-it ${i===cur?'on':''}" data-dm-to="${i}" data-dm-id="${id}"><span>${esc(dayName(i))}</span>${i===cur?'<span class="sub sm">현재</span>':''}</button>`).join('')}<button type="button" class="dm-it" data-dm-to="new" data-dm-id="${id}"><span>새 날에 넣기</span></button></div>${cur>=0?`<button type="button" class="dm-it dm-rm" data-dm-to="-1" data-dm-id="${id}"><span>일정에서 빼기</span></button>`:''}<div class="macts"><button type="button" class="btn" data-dm-close>닫기</button></div></div>`;
 el.hidden=false;dayMenuOpen=true;
 cityOverlay.push('day-menu');
 el.querySelector('.dm-it:not(:disabled)')?.focus();
}
/* 상세 더 보기 메뉴 (모바일 B1) */
function ensureDetMoreModal(){
 let el=$('#det-more-modal');
 if(!el){
  el=document.createElement('div');el.id='det-more-modal';el.className='modal b1-popover-backdrop';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el)closeDetMoreModal()});
 }
 return el;
}
function closeDetMoreModal(fromPop=false){
 const el=$('#det-more-modal');
 if(el&&!el.hidden){el.hidden=true;detMoreOpen=false;syncOverlayPop(fromPop)}
 if(detMoreTrigger&&detMoreTrigger.isConnected){detMoreTrigger.focus({preventScroll:true});detMoreTrigger=null}
}
function openDetMoreModal(id,triggerEl=null){
 const p=by[id];if(!p)return;
 if(triggerEl)detMoreTrigger=triggerEl;
 const el=ensureDetMoreModal(),K=kindOf(p),plan=TripLogic.canPlanKind(K),dark=Boolean(window.TripTheme?.isDark?.());
 const items=[];
 if(p.address)items.push(`<button type="button" class="dm-it" data-copy="${esc(p.address)}" data-det-more-close><span>주소 복사하기</span></button>`);
 if(plan)items.push(`<button type="button" class="dm-it" data-det-more-day="${esc(p.id)}"><span>다른 날짜로 옮기기</span></button>`);
 if(p.web&&K!=='bed')items.push(`<a class="dm-it" target="_blank" rel="noopener" href="${esc(p.web)}"><span>홈페이지 열기</span></a>`);
 if(p.phone&&K!=='eat')items.push(`<a class="dm-it" href="tel:${esc(p.phone.replace(/[^+\d]/g,''))}"><span>전화 걸기</span></a>`);
 if(p.custom){
  items.push(`<button type="button" class="dm-it" data-stay-edit="${esc(p.id)}" data-det-more-close><span>숙소 고치기</span></button>`);
  items.push(`<button type="button" class="dm-it dm-rm" data-stay-del="${esc(p.id)}" data-det-more-close><span>숙소 지우기</span></button>`);
 }
 items.push(`<button type="button" class="dm-it" data-det-theme><span>${dark?'라이트 모드로 전환':'다크 모드로 전환'}</span></button>`);
 el.innerHTML=`<div class="mbox dm-box b1-more-sheet" role="dialog" aria-modal="true" aria-label="더 보기"><div class="sheet-handle" aria-hidden="true"></div><div class="b1-more-hd"><h2>더 보기</h2><button type="button" class="b1-more-x" data-det-more-close aria-label="닫기">✕</button></div><div class="dm-ls">${items.join('')}</div></div>`;
 el.hidden=false;detMoreOpen=true;
 cityOverlay.push('det-more');
 el.querySelector('.dm-it')?.focus();
}
/* 누르기 */
const refresh=()=>{save();syncBtns();if(U){plan();drawPins();if(!$('#use').hidden)U.sig=Y.d+day().ids.join()}};
document.addEventListener('click',e=>{if(performance.now()<suppressClickUntil&&(e.target.closest('.dy')||e.target.closest('.b1-sheet-grip')||e.target.closest('.b1-det-grip')||e.target.closest('.b1-det-peek')||e.target.closest('.b1-mid-view .sheet-sec-hd'))){e.preventDefault();e.stopPropagation();return}
 const stayAdd=e.target.closest('[data-stay-add]');if(stayAdd){stayDraft=null;openStayModal({},stayAdd);return}
 const t=e.target.closest('button');if(!t)return;const d=t.dataset,inUse=!$('#use').hidden;
 if('detMoreClose'in d){closeDetMoreModal();if(d.copy!==undefined){copyText(d.copy);return}if(!d.stayEdit&&!d.stayDel)return}
 if(d.detMore){openDetMoreModal(d.detMore,t);return}
 if(d.detMoreDay){const pid=d.detMoreDay;closeDetMoreModal(true);openDayMenu(pid);return}
 if('detTheme'in d){window.TripTheme?.toggle?.();closeDetMoreModal();return}
 if('sheetToggle'in d){if(U&&!U.sel){setSheet(U.sheet==='min'?'mid':U.sheet==='mid'?'full':'mid')}return}
 if('detSheetToggle'in d){if(isB1Phone()&&U&&U.sel){setMapLarge(!mapLarge)}return}
 if(d.sheetOpen){if(U&&!U.sel){setSheet(d.sheetOpen)}return}
 if('dmClose'in d){closeDayMenu();return}
 if(d.dmMv&&d.dmId){
  const a=day().ids,i=a.indexOf(d.dmId),j=i+ +d.dmMv;
  if(i>=0&&j>=0&&j<a.length){[a[i],a[j]]=[a[j],a[i]];refresh()}
  closeDayMenu();
  return;
 }
 if(d.dmId){
  const id=d.dmId,to=d.dmTo==='new'?'new':+d.dmTo,snap=snapshotDays();
  const res=TripLogic.movePlaceToDay(Y.days,id,to);
  closeDayMenu();
  if(res.changed){
   Y.days=res.days;
   if(to==='new')Y.d=res.toIdx;
   refresh();if(inUse)side();
   const msg=res.toIdx<0?'일정에서 뺐습니다':`${dayName(res.toIdx)}로 옮겼습니다`;
   toast(msg,{actionLabel:'되돌리기',ms:6000,onAction:()=>restoreDays(snap)});
  }
  return;
 }
 if(d.moveDay){openDayMenu(d.moveDay,t);return}
 if('mapSize'in d){if(isB1Phone()&&U&&!U.sel){setSheet(U.sheet==='min'?'mid':'min')}else setMapLarge(!mapLarge);return}
 if(d.day){
  const id=d.day,n=inDay(id);
  if(n>=0&&n!==Y.d&&!('x'in d)){openDayMenu(id,t);return}
  if(n>=0){
   const snap=snapshotDays();
   Y.days[n].ids=Y.days[n].ids.filter(i=>i!==id);
   refresh();
   toast('일정에서 뺐습니다',{actionLabel:'되돌리기',ms:6000,onAction:()=>restoreDays(snap)});
  }else{
   day().ids.push(id);
   toast(`${dayName(Y.d)}에 담았습니다`);
   refresh();
   if(inUse){
    const p=by[id];
    if(hasPin(p)){
     if(day().ids.length<=2){if(!U.m.getBounds().contains([p.lat,p.lng]))U.m.panTo([p.lat,p.lng])}
     else if(!U.m.getBounds().contains([p.lat,p.lng]))fitDay();
    }
   }
  }
  if(inUse&&!U.sel&&U.k==='etc'){U.scroll=$('.sd').scrollTop;side()}
  return;
 }
 if(d.fold){setUseFold(d.fold,!getFold(d.fold==='l'?'useL':'useR'));return}
 if(d.open){if(inUse&&t.closest('.tapc')&&getFold('useL'))setUseFold('l',false);if(inUse&&!U.sel){const sdSc=isB1Phone()?($('.sd .b1-sheet-scroll')||$('.sd')):$('.sd');const dySc=isB1Phone()?($('.dy .b1-sheet-scroll')||$('.dy')):$('.dy');U.scroll=sdSc?.scrollTop||0;if(dySc)U.dyScroll=dySc.scrollTop}const p=by[d.open];if(!p)return;closeTapCard(true);cityOverlay.replaceTo('#map/'+d.open);return}
 if(d.zoomImg){openImgModal(d.zoomImg,d.zoomCap||'');return}
 if(d.jumpFood){const fe=document.getElementById('food-'+d.jumpFood);if(fe)scrollToTarget(fe);return}
 if(d.course){const l=d.course.split(',').filter(i=>inDay(i)<0);day().ids.push(...l);refresh();toast(l.length?`${l.length}곳을 ${dayName(Y.d)}에 담았습니다`:'이미 일정에 있습니다');return}
 if(d.copy!==undefined){copyText(d.copy);return}
 if('taleTog'in d){const more=t.previousElementSibling;if(more){const exp=t.getAttribute('aria-expanded')==='true';more.hidden=exp;t.setAttribute('aria-expanded',String(!exp));t.textContent=exp?'이야기 더 읽기':'접기'}return}
 if('backTog'in d){const more=t.previousElementSibling;if(more){const exp=t.getAttribute('aria-expanded')==='true';more.hidden=exp;t.setAttribute('aria-expanded',String(!exp));t.textContent=exp?`더 깊이 알기 (${more.querySelectorAll('.bk-item').length})`:'접기'}return}
 if('addTrip'in d){const getPt=c=>c==='family'?T.family:T.cities[c];const res=TripLogic.insertCityInStops(S.stops,CITY,getPt);if(res.inserted){S.stops=res.stops;S.homeLeg=null;save();plan();toast(`${NAME}${eulReul(NAME)} 전체 여행에 넣었습니다`)}return}
 if(d.stayEdit){const p=by[d.stayEdit];if(p){stayDraft={id:p.id};openStayModal(p,t)}return}
 if(d.stayDel){const id=d.stayDel,old=by[id],wasBase=Y.base===id;if(!old)return;TripLogic.deleteCustomStay(localStorage,CITY,id);if(wasBase)Y.base='';syncStays();save();toast('숙소를 지웠습니다',{ms:6000,actionLabel:'되돌리기',onAction:()=>{TripLogic.saveCustomStay(localStorage,CITY,{id:old.id,name:old.name,krw:old.krw,lat:old.lat,lng:old.lng});if(wasBase)Y.base=old.id;syncStays();save();if(!$('#use').hidden){side();plan();drawPins()}toast('숙소를 되살렸습니다')}});if(inUse){if(U.sel===id){U.sel=null;location.hash='#map'}side();plan();drawPins()}return}
 if('stayPick'in d){startStayPick();return}
 if('stayPickCancel'in d){endStayPick(true);return}
 if('stayCancel'in d){closeStayModal();return}
 if(d.base){Y.base=Y.base===d.base?'':d.base;syncStays();refresh();toast(Y.base?'묵을 숙소로 정했습니다':'숙소를 비웠습니다');if(inUse){U.scroll=U.sel?U.scroll:$('.sd').scrollTop;side()}return}
 if(d.stopIdx!==undefined){activeStopIdx=+d.stopIdx;grow();refresh();side();return}
 if(d.n){const s=TL().s;s.n=TripLogic.stepNights(s.n,+d.n);grow();refresh();return}if('daytrip'in d){const s=TL().s;s.n=TripLogic.toggleDayTrip(s.n);grow();refresh();return}if(d.bike){const curN=TL()?.s.n,maxB=curN===0?1:(curN||0),defB=curN||0;Y.bike=Math.max(0,Math.min(maxB,Math.min(Y.bike??defB,maxB)+ +d.bike));refresh();return}
 if(d.ly){U.on.has(d.ly)?U.on.delete(d.ly):U.on.add(d.ly);layers();drawPins();return}
 if('unsel'in d){location.hash='#map';return}
 if(d.k){
  U.k=d.k;U.on.add(d.k);U.scroll=0;U.carouselId=null;
  renderCatRibbon();layers();side();drawPins();
  if(isB1Phone()&&U.sheet==='mid'&&U.carouselId&&by[U.carouselId])panPinIntoView(by[U.carouselId],true);
  return;
 }
 if(d.t)return setTab(d.t);
 if(d.d){closeTapCard();Y.d=+d.d;refresh();side();fitDay();return}if('newday'in d){closeTapCard();Y.days.push({wd:(Y.days.at(-1).wd+1)%7,ids:[]});Y.d=Y.days.length-1;refresh();side();return}if('delday'in d){const snap=snapshotDays();closeTapCard();Y.days.splice(Y.d,1);Y.d=Math.max(0,Y.d-1);refresh();side();toast('하루를 지웠습니다',{actionLabel:'되돌리기',ms:6000,onAction:()=>restoreDays(snap)});return}
 if(d.wd){day().wd=+d.wd;refresh();if(!U.sel){U.scroll=$('.sd').scrollTop;side()}return}
 if(d.mv){const a=day().ids,i=+d.mv;[a[i-1],a[i]]=[a[i],a[i-1]];refresh()}});
document.addEventListener('mouseover',e=>{if(!U)return;const c=e.target.closest('[data-hov]');const id=c?.dataset.hov;if(id===U.hov)return;U.mk[U.hov]?.getElement()?.classList.remove('hh');U.hov=id;U.mk[id]?.getElement()?.classList.add('hh')});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(stDrag){stopStDrag(true);return}
  if(detMoreOpen){closeDetMoreModal();return}
  if(dayMenuOpen){closeDayMenu();return}
  if(clusterOpen){closeTapCard();return}
  if(pickingStay){endStayPick(true);return}
  const im=$('#img-modal');if(im&&!im.hidden){closeImgModal();return}
  const m=$('#stay-modal');if(m&&!m.hidden){closeStayModal();return}
  if(phone()&&mapLarge){if(isB1Phone()&&U&&!U.sel)setSheet('mid');else setMapLarge(false);return}
 }
});
addEventListener('scroll',syncDetailStuck,{passive:true});
addEventListener('resize',()=>{if(U&&!$('#use').hidden){syncSheetChrome();syncDetailStuck();U.m.invalidateSize({animate:false})}});
function route(){if(pickingStay&&location.hash!=='#map')endStayPick(false);const r=location.hash.slice(1).split('/'),m=r[0]==='map';document.body.classList.toggle('use-on',m);$('#info').hidden=m;$('#use').hidden=!m;$$('.mode a').forEach(a=>a.classList.toggle('on',(a.dataset.m==='map')===m));document.title=NAME+(m?' 지도·하루':' 알아보기');if(!m){const topEl=$('#top');if(topEl)topEl.classList.remove('is-stuck','is-day')}if(m){document.body.dataset.p='';scrollTo(0,0);use(r[1])}else info(r)}
addEventListener('hashchange',route);route();
window.TripSync?.init?.({
 onRedraw:()=>{
  const nextY=plan0(CITY);
  if(nextY!==Y){window.TripSync.syncInPlace(Y,nextY);S.city[CITY]=Y}
  if(!Y.days[Y.d])Y.d=0;
  syncStays();syncBtns();
  if(U&&!$('#use').hidden){
   const sdSc=isB1Phone()?($('.sd .b1-sheet-scroll')||$('.sd')):$('.sd');
   const dySc=isB1Phone()?($('.dy .b1-sheet-scroll')||$('.dy')):$('.dy');
   const sdS=sdSc?.scrollTop||0,dyS=dySc?.scrollTop||0;
   side();plan();drawPins();
   const sdSc2=isB1Phone()?($('.sd .b1-sheet-scroll')||$('.sd')):$('.sd');
   const dySc2=isB1Phone()?($('.dy .b1-sheet-scroll')||$('.dy')):$('.dy');
   if(sdSc2)sdSc2.scrollTop=sdS;
   if(dySc2)dySc2.scrollTop=dyS;
  }else{
   info(location.hash.slice(1).split('/'));
  }
 },
 canRedraw:()=>!stDrag&&!detMoreOpen&&!dayMenuOpen&&!clusterOpen&&!pickingStay&&!($('#stay-modal')&&!$('#stay-modal').hidden),
});
