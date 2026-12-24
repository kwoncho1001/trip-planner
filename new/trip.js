// 전체 여행: 도시 고르기, 순서, 박 수, 도시 사이 이동. 도시 안 일정은 도시 화면에서 짜고 여기에는 금액만 올라온다.
$('#top').innerHTML='<a class="city" href="index.html">전체 여행</a><span class="sub num hd2"></span><button type="button" class="btn main pk-open" data-open-picker>도시 고르기</button>';
$('#trip').hidden=false;document.body.classList.add('tr');

const nm=c=>c==='family'?T.family.name:(T.cities[c]?.name||c);
const pt=c=>c==='family'?T.family:T.cities[c];
const countryOf=c=>c==='family'?'베트남':c==='home'?'한국':(T.cities[c]?.country||'');
const ALL_CITIES=Object.values(T.cities);
const COUNTRIES=[...new Set(ALL_CITIES.map(c=>c.country).filter(Boolean))];
const MAJOR=new Set(['대도시','중소도시']);

$('#trip').innerHTML='<div class="mw"><div class="mp map"></div><button type="button" class="pane-tog r" data-fold="r"></button></div><section class="tl" aria-label="여행 일정"></section><aside class="picker" aria-label="도시 고르기" hidden></aside>';
const m=L.map($('.mp'),{zoomControl:false}).setView([12,103],5);
m.attributionControl.setPrefix('');
tiles(m,{overview:true});
L.control.zoom({position:'bottomright'}).addTo(m);
addMapToggle(m,$('.mw'));
const gRoute=L.layerGroup().addTo(m);
const gCand=L.layerGroup().addTo(m);
new ResizeObserver(()=>m.invalidateSize()).observe($('.mp'));
function applyTripFold(){const fr=getFold('tripR');$('#trip').classList.toggle('fold-r',fr);const br=$('#trip [data-fold="r"]');if(br){br.textContent=fr?'‹':'›';br.setAttribute('aria-label',fr?'여행 일정 펼치기':'여행 일정 접기');br.setAttribute('aria-expanded',String(!fr))}m.invalidateSize()}
function setTripFold(v){setFold('tripR',v);applyTripFold()}
applyTripFold();

let pickerOpen=false,gapIdx=null,qText='',selCountry='',onlyRail=false,showSmall=false,lastTimeline=null,pickerTrigger=null;
const open=new Set();

function isInRoute(id){return S.stops.some(s=>s.c===id)}
function insertCity(id,atIdx){
 const res=TripLogic.insertCityInStops(S.stops,id,pt,atIdx);
 if(!res.inserted)return;
 S.stops=res.stops;
 S.homeLeg=null;
 const idx=res.idx;
 const prev=idx>0?nm(S.stops[idx-1].c):null;
 const next=idx<S.stops.length-1?nm(S.stops[idx+1].c):null;
 const where=prev&&next?`${prev}${eulReul(prev)==='을'?'과':'와'} ${next} 사이에`:prev?`${prev} 뒤에`:next?`${next} 앞에`:'일정에';
 toast(`${nm(id)}${eulReul(nm(id))} ${where} 넣었습니다`);
 if(gapIdx!==null){closePicker()}
 fit(again());
}
function removeCityById(id){
 const i=S.stops.findIndex(s=>s.c===id);
 if(i<0||S.stops[i].c==='family')return;
 const [x]=S.stops.splice(i,1);
 S.stops.forEach(s=>s.leg=null);
 S.homeLeg=null;
 toast(`${nm(x.c)} 뺌`);
 fit(again());
}

function detourText(d,hasA,hasB){
 const r=Math.round(d);
 if(hasA&&hasB)return r<=5?'거의 일직선':`약 ${r.toLocaleString()}km 돌아감(직선)`;
 return `약 ${r.toLocaleString()}km(직선)`;
}

function legCard(r,i,toId){
 const l=r.leg,fromId=r.prev;
 const fromPt=fromId==='home'?null:pt(fromId),toPt=toId==='home'?null:pt(toId);
 const gapBtn=typeof i==='number'?`<button type="button" class="gap-add" data-gap="${i}">+ 사이에 넣기</button>`:`<button type="button" class="gap-add" data-gap="${S.stops.length}">+ 뒤에 넣기</button>`;
 if(!l){
  const d=fromPt&&toPt?`<span class="sub sm num">직선 약 ${Math.round(km(fromPt,toPt)).toLocaleString()}km</span>`:'';
  return `<div class="leg"><i></i><div>${d}${gapBtn}</div></div>`;
 }
 const flt=isFlight(l)&&!/비행기/.test(l.how)?' <span class="flt">비행기</span>':'';
 const head=r.legs.length>1
  ?`<select data-leg="${i}" aria-label="이동편 고르기">${r.legs.map((x,n)=>`<option value="${n}" ${n===r.legIdx?'selected':''}>${esc(x.how)}${isFlight(x)&&!/비행기/.test(x.how)?' (비행기)':''}</option>`).join('')}</select>${flt}`
  :`<b>${esc(l.how)}${flt}</b>`;
 return `<div class="leg"><i></i><div>${head}<span class="sub sm num">${[l.time,l.text].filter(Boolean).map(esc).join(' · ')}${l.night?' · 이동하며 1박':''}${l.src?` · <a href="${l.src}" target="_blank" rel="noopener">출처</a>`:''}</span>${gapBtn}</div><b class="num">${l?.krw?won(l.krw):'값 없음'}</b></div>`;
}

function bar(t){
 const N=END-START,x=d=>(d-START)/N*100,b=[];
 for(const r of t.stops){
  if(r.arrive===null||r.leave===null)continue;
  b.push(`<a class="${r.s.c==='family'?'fam':''}" href="#s-${r.s.c}" style="left:${x(r.arrive)}%;width:${x(r.leave)-x(r.arrive)}%" title="${esc(nm(r.s.c))} ${mdw(r.arrive)}~${mdw(r.leave)}"><span>${esc(nm(r.s.c).split('·')[0])}</span></a>`);
 }
 const wk=[];for(let d=START;d<=END;d+=7)wk.push(`<i style="left:${x(d)}%">${md(d)}</i>`);
 return `<div class="bar" aria-label="47일 달력">${b.join('')}</div><div class="wk num">${wk.join('')}</div>`;
}

function draw(){
 const t=timeline(),name=['가족 여행 전','가족 여행 뒤'];
 lastTimeline=t;
 let city=0,move=0,missLeg=0,missCity=0;
 const rows=t.stops.map((r,i)=>{
  const c=r.s.c;
  if(r.leg?.krw)move+=r.leg.krw;else missLeg++;
  if(c==='family')return legCard(r,i,c)+`<article class="tc fam" id="s-family"><div class="tb"><h2>${esc(T.family.name)}</h2><p class="num">${mdw(FAM[0])} ~ ${mdw(FAM[1])}, ${FAM[1]-FAM[0]}박 · 날짜 고정</p><p class="sub sm">${esc(T.family.note)}${r.due!==null&&r.due>FAM[0]?`</p><p class="bad sm">앞 일정대로면 ${mdw(r.due)}에 도착합니다. ${r.due-FAM[0]}박을 줄여야 합니다.`:''}</p></div></article>`;
  const C=T.cities[c],k=cost(c,r.s.n),n=r.s.n;
  if(k&&n)city+=k.sum;else if(!C.data)missCity++;
  const D=C.data,cnt=k?.placed||0,img=D?.cover||C.photos?.[0];
  return legCard(r,i,c)+`<article class="tc" id="s-${c}">${img?(D?`<a class="im" href="index.html?c=${c}#map" aria-label="${esc(C.name)} 일정 짜기"><img src="${img}" alt="${esc(C.name)}"></a>`:`<div class="im"><img src="${img}" alt="${esc(C.name)}"></div>`):''}<div class="tb"><div class="th"><h2>${esc(C.name)}</h2><span class="mv"><button type="button" data-mv="${i}" data-by="-1" aria-label="${esc(C.name)} 앞으로" ${i?'':'disabled'}>↑</button><button type="button" data-mv="${i}" data-by="1" aria-label="${esc(C.name)} 뒤로" ${i<t.stops.length-1?'':'disabled'}>↓</button><button type="button" data-rm="${i}" aria-label="${esc(C.name)} 빼기">✕</button></span></div>
   <div class="nt2"><button type="button" data-n="${i}" data-by="-1" aria-label="${esc(C.name)} 하루 줄이기" ${n?'':'disabled'}>−</button><output class="num">${n===null?'며칠?':n+'박'}</output><button type="button" data-n="${i}" data-by="1" aria-label="${esc(C.name)} 하루 늘리기">+</button><span class="num ${r.arrive===null?'sub':''}">${r.arrive===null?'앞 도시의 박 수를 정하면 날짜가 나옵니다':n===null?`${mdw(r.arrive)} 도착`:`${mdw(r.arrive)} ~ ${mdw(r.leave)}`}</span></div>
   ${k?`<div class="ct"><p class="num">${n?`<b class="big">약 ${won(k.sum)}</b> <span class="sub sm">하루 ${won(k.sum/n)}</span>`:`<b class="big">하루 약 ${won(k.perDay)}</b> <span class="sub sm">숙소·세 끼·오토바이</span>`}</p><a class="btn ${n?'main':''}" href="index.html?c=${c}#map">${cnt?`일정 보기 · ${cnt}곳`:'일정 짜기'}</a></div>${n?`<details ${open.has(c)?'open':''} data-c="${c}"><summary>금액 내역</summary>${costRows(k)}</details>`:''}`:'<p class="sub sm">이 도시의 생활비는 들어 있지 않습니다.</p>'}</div></article>`;
 }).join('');
 if(t.home.leg?.krw)move+=t.home.leg.krw;else missLeg++;
 const all=city+move,un=S.stops.filter(s=>s.c!=='family'&&s.n===null&&T.cities[s.c]?.data),over=all>T.budget;
 const missParts=[];
 if(missLeg)missParts.push(`이동편을 모르는 구간 ${missLeg}개`);
 if(missCity)missParts.push(`생활비를 모르는 도시 ${missCity}곳`);
 const missText=missParts.length?`${missParts.join(', ')} 값은 아직 빠져 있습니다.`:'';
 $('.hd2').textContent=`${md(START)}~${md(END)}`;
 $('.tl').innerHTML=`<div class="sum2"><div class="tot num"><div><span class="sub sm">지금까지 정한 것</span><b class="big2">약 ${won(all)}</b><span class="sub sm">예산 250만원에서 ${over?`<b class="bad">${won(all-T.budget)} 넘음</b>`:won(T.budget-all)+' 남음'}</span></div><div><span class="sub sm">도시에서 쓰는 돈</span><b>${city?won(city):'박 수 미정'}</b></div><div><span class="sub sm">도시 사이 이동·비행기</span><b>${won(move)}</b></div></div><div class="pg"><i style="width:${Math.min(100,move/T.budget*100)}%"></i><i class="b" style="width:${Math.min(100-Math.min(100,move/T.budget*100),city/T.budget*100)}%"></i></div>${un.length?`<p class="sm sub">박 수를 안 정한 ${un.map(s=>nm(s.c)).join(', ')}의 생활비는 아직 안 들어 있습니다.</p>`:''}${missText?`<p class="sm sub">${missText}</p>`:''}</div>
 ${bar(t)}<div class="sg">${t.segs.map((s,i)=>`<p class="num"><b>${t.segs.length>1?name[i]:'전체'}</b> ${md(s.from)}~${md(s.to)} · 잘 수 있는 밤 ${s.to-s.from-s.move}${s.move?` (이동 중 ${s.move}박은 뺌)`:''} · ${s.left<0?`<b class="bad">${-s.left}박 넘침</b>`:s.left?`<b>${s.left}박 남음</b>`:'<b>딱 맞음</b>'}</p>`).join('')}</div>
 <p class="hm">${mdw(START)} 한국 출발</p>${rows}${legCard({...t.home},'home','home')}<p class="hm">${mdw(END)} 한국 도착${t.home.arrive!==null&&t.home.arrive>END?` <span class="bad sm num">지금 일정대로면 ${mdw(t.home.arrive)}</span>`:''}</p>
 <div class="ad"><button type="button" class="btn main" data-open-picker>도시 고르기</button></div><p class="sub sm">금액은 1명 기준 어림입니다. 여행자 보험, 비자, 통신, 기름값, ATM 수수료, 선물은 들어 있지 않습니다.</p>`;

 const pts=t.stops.map(r=>[pt(r.s.c).lat,pt(r.s.c).lng]);
 drawMapLayers();
 if(pickerOpen)drawPickerList();
 return pts;
}

function boxesOverlap(a,b){return Math.abs(a[0]-b[0])<(a[2]+b[2])/2&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2}

/* 지도 위 경로 카드(겹침 회피) + 고를 수 있는 도시 점(줌별 필터 + 겹침 회피) */
function popupHtml(c){
 const added=isInRoute(c.id);
 const img=c.photos?.[0]?`<img src="${c.photos[0]}" alt="${esc(c.name)}">`:'';
 const tags=[c.country,c.rail?'기차역':'',c.data?'도시 화면 있음':'',isFamilyCity(c)?'가족 여행에 있음':''].filter(Boolean).join(' · ');
 return `<div class="cpop">${img}<div class="cpop-b"><b>${esc(c.name)}</b><span class="sub sm">${esc(tags)}</span>${c.desc?`<p class="sm">${esc(c.desc)}</p>`:''}<div class="cpop-a">${added?`<button type="button" class="btn on" data-pop-rm="${c.id}">넣음 · 빼기</button>`:`<button type="button" class="btn main" data-pop-add="${c.id}">넣기</button>`}${c.data?`<a class="btn" href="index.html?c=${c.id}#map">도시 보기</a>`:''}</div></div></div>`;
}
function drawMapLayers(){
 const t=lastTimeline||timeline();
 gRoute.clearLayers();
 const pts=t.stops.map(r=>[pt(r.s.c).lat,pt(r.s.c).lng]);
 if(pts.length>1){
  L.polyline(pts,{color:'#fff',weight:7,opacity:.85,interactive:false}).addTo(gRoute);
  L.polyline(pts,{color:'#0b6e4f',weight:4,dashArray:'2 9',interactive:false}).addTo(gRoute);
 }
 const put=[];
 const sz=m.getSize(),mapSize={w:sz.x,h:sz.y};
 const avoidBoxes=[[sz.x-32,sz.y-56,64,112],[65,sz.y-46,120,48]];
 t.stops.forEach((r,i)=>{
  const fam=r.s.c==='family',q=m.latLngToContainerPoint(pts[i]);
  const label=nm(r.s.c).split('·')[0],d=r.arrive===null?'':r.leave===null?md(r.arrive)+'~':md(r.arrive)+'~'+md(r.leave);
  const cw=Math.min(132,Math.max(label.length*13,d.length*7)+46),ch=d?40:30;
  const chosen=TripLogic.pickTripLabelDir(q,cw,ch,put,mapSize,avoidBoxes);
  put.push([chosen[1],chosen[2],cw,ch]);
  put.push([q.x,q.y,30,30]);
  L.marker(pts[i],{title:nm(r.s.c),zIndexOffset:1000,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div class="tp ${fam?'fam':''} ${chosen[0]}"><em>${i+1}</em><span>${esc(label)}${d?`<small class="num">${d}</small>`:''}</span></div>`})}).on('click',()=>{
   if(pickerOpen)closePicker();
   const e=$('#s-'+r.s.c);if(e){e.scrollIntoView({block:'center',behavior:'smooth'});e.classList.add('fl');setTimeout(()=>e.classList.remove('fl'),900)}
  }).addTo(gRoute);
 });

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

 for(const c of visible){
  const q=m.latLngToContainerPoint([c.lat,c.lng]);
  const nw=Math.min(110,c.name.length*11+18);
  const labelBox=[q.x+nw/2+4,q.y,nw,22];
  const showLabel=!put.some(p=>boxesOverlap(p,labelBox));
  if(showLabel)put.push(labelBox);
  const mk=L.marker([c.lat,c.lng],{
   title:c.name,
   zIndexOffset:c.data?300:c.kind==='대도시'?200:100,
   icon:L.divIcon({className:'cdm',iconSize:[12,12],html:`<i class="${c.data?'ok':''}"></i>${showLabel?`<span>${esc(c.name)}</span>`:''}`})
  }).addTo(gCand);
  mk.on('click',()=>openMapPopup(m,[c.lat,c.lng],popupHtml(c),{maxWidth:260,className:'cp-wrap',autoPanPaddingTopLeft:[8,8],autoPanPaddingBottomRight:[56,24]}));
 }
}
m.on('moveend zoomend',drawMapLayers);
$('.mp').addEventListener('click',e=>{
 const add=e.target.closest('[data-pop-add]');
 if(add){m.closePopup();insertCity(add.dataset.popAdd,gapIdx);return}
 const rm=e.target.closest('[data-pop-rm]');
 if(rm){m.closePopup();removeCityById(rm.dataset.popRm);return}
});

/* 도시 고르기 패널 */
function pickerTitle(){
 const hasA=gapIdx!==null&&gapIdx>0,hasB=gapIdx!==null&&gapIdx<S.stops.length;
 return gapIdx===null?'도시 고르기':hasA&&hasB?`${nm(S.stops[gapIdx-1].c)} → ${nm(S.stops[gapIdx].c)} 사이`:hasA?`${nm(S.stops[gapIdx-1].c)} 뒤`:`${nm(S.stops[gapIdx].c)} 앞`;
}
function openPicker(atGap=null,triggerEl=null){
 if(triggerEl)pickerTrigger=triggerEl;
 if(getFold('tripR'))setTripFold(false);
 pickerOpen=true;gapIdx=atGap;showSmall=false;
 const el=$('.picker');
 el.hidden=false;
 $('.tl').hidden=!phone()?true:false;
 document.body.classList.add('pk-on');
 el.innerHTML=`<div class="pk-hd"><div><h2>${esc(pickerTitle())}</h2></div><button type="button" class="btn" data-pk-close aria-label="도시 고르기 닫기">닫기</button></div>
 <div class="pk-ft"><input type="search" value="${esc(qText)}" placeholder="도시 이름 검색 (한국어·영문)" aria-label="도시 검색"><div class="pk-row"><select aria-label="나라 고르기"><option value="">모든 나라</option>${COUNTRIES.map(c=>`<option value="${esc(c)}" ${c===selCountry?'selected':''}>${esc(c)}</option>`).join('')}</select><button type="button" class="btn ${onlyRail?'on':''}" data-pk-rail aria-pressed="${onlyRail}">기차역 있는 곳만</button></div></div>
 <div class="pk-ls"></div>`;
 drawPickerList();
 if(!phone())$('.picker input[type="search"]')?.focus();
}
function closePicker(){
 pickerOpen=false;gapIdx=null;
 $('.picker').hidden=true;
 $('.tl').hidden=false;
 document.body.classList.remove('pk-on');
 if(pickerTrigger&&pickerTrigger.isConnected){pickerTrigger.focus({preventScroll:true});pickerTrigger=null}
}
function cityCard(c,detour,hasA,hasB){
 const added=isInRoute(c.id);
 const img=c.photos?.[0]?`<div class="pk-im"><img loading="lazy" src="${c.photos[0]}" alt="${esc(c.name)}"></div>`:`<div class="pk-im"><span class="none">${esc(c.country)}</span></div>`;
 const meta=[c.country,c.rail?'기차역':'',c.data?'도시 화면 있음':'',gapIdx===null&&isFamilyCity(c)?'가족 여행에 있음':'',detour!=null?detourText(detour,hasA,hasB):''].filter(Boolean).join(' · ');
 return `<article class="pk-c">${img}<div class="pk-bd"><b>${esc(c.name)}</b><span class="sub sm num">${esc(meta)}</span>${c.desc?`<p class="sm sub pk-d">${esc(c.desc)}</p>`:''}</div><div class="pk-bt">${added?`<button type="button" class="btn on" data-pk-rm="${c.id}">넣음</button>`:`<button type="button" class="btn main" data-pk-add="${c.id}">넣기</button>`}</div></article>`;
}
function drawPickerList(){
 const el=$('.picker'),ls=el?.querySelector('.pk-ls');
 if(!ls)return;
 const hasA=gapIdx!==null&&gapIdx>0,hasB=gapIdx!==null&&gapIdx<S.stops.length;
 const ptA=hasA?pt(S.stops[gapIdx-1].c):null,ptB=hasB?pt(S.stops[gapIdx].c):null;
 const q=qText.trim();
 let list=ALL_CITIES.filter(c=>{
  if(selCountry&&c.country!==selCountry)return false;
  if(onlyRail&&!c.rail)return false;
  return TripLogic.matchesCityQuery(c,q);
 });
 if(gapIdx!==null){
  list=filterGapCandidates(list,new Set(S.stops.map(s=>s.c)));
 }
 let smallCount=0;
 if(!q&&!showSmall){
  const major=list.filter(c=>MAJOR.has(c.kind)||Boolean(c.data));
  smallCount=list.length-major.length;
  list=major;
 }
 let bodyHtml='';
 if(!list.length){
  bodyHtml='<p class="sub" style="padding:20px 0">조건에 맞는 도시가 없습니다.</p>';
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

const again=()=>{save();const s=$('.tl').scrollTop,y=scrollY;const p=draw();$('.tl').scrollTop=s;scrollTo(0,y);return p};
const SEA_BOUNDS=[[1,97],[21,110]];
const fit=p=>p.length<2?m.fitBounds(SEA_BOUNDS,{padding:[20,20]}):m.fitBounds(L.latLngBounds(p).pad(.16),{maxZoom:7});
fit(draw());

document.addEventListener('click',e=>{
 if(e.target.closest('[data-fold="r"]')){setTripFold(!getFold('tripR'));return}
 const openBtn=e.target.closest('[data-open-picker]');
 if(openBtn){openPicker(null,openBtn);return}
 const gBtn=e.target.closest('[data-gap]');
 if(gBtn){openPicker(+gBtn.dataset.gap,gBtn);return}
 if(e.target.closest('[data-pk-close]')){closePicker();return}
 const railBtn=e.target.closest('[data-pk-rail]');
 if(railBtn){onlyRail=!onlyRail;railBtn.classList.toggle('on',onlyRail);railBtn.setAttribute('aria-pressed',String(onlyRail));drawPickerList();return}
 if(e.target.closest('[data-pk-more]')){showSmall=true;drawPickerList();return}
 const add=e.target.closest('[data-pk-add]');
 if(add){insertCity(add.dataset.pkAdd,gapIdx);return}
 const rm=e.target.closest('[data-pk-rm]');
 if(rm){removeCityById(rm.dataset.pkRm);return}
});
$('.picker').addEventListener('input',e=>{
 if(e.target.matches('input[type="search"]')){qText=e.target.value;drawPickerList()}
});
$('.picker').addEventListener('change',e=>{
 if(e.target.matches('select')){selCountry=e.target.value;drawPickerList()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pickerOpen)closePicker()});

$('.tl').addEventListener('toggle',e=>{const c=e.target.dataset?.c;if(c)e.target.open?open.add(c):open.delete(c)},true);
$('.tl').addEventListener('change',e=>{
 const s=e.target;
 if(s.dataset.leg==='home')S.homeLeg=+s.value;
 else if(s.dataset.leg)S.stops[s.dataset.leg].leg=+s.value;
 else return;
 again();
});
$('.tl').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.n){const s=S.stops[d.n];s.n=Math.max(0,(s.n??0)+ +d.by)||null;again();$(`[data-n="${d.n}"][data-by="${d.by}"]`)?.focus({preventScroll:true})}
 else if(d.mv){const a=S.stops,i=+d.mv,j=i+ +d.by;[a[i],a[j]]=[a[j],a[i]];a.forEach(s=>s.leg=null);S.homeLeg=null;fit(again())}
 else if(d.rm){const [x]=S.stops.splice(+d.rm,1);S.stops.forEach(s=>s.leg=null);S.homeLeg=null;fit(again());toast(`${nm(x.c)} 뺌. ‘도시 고르기’에서 다시 넣을 수 있습니다`)}
});
