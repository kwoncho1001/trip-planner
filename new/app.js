// 도시 화면: '알아보기'(이야기·장소·준비)와 '지도·하루'(값이 적힌 지도 + 일정). 주소의 # 뒤가 현재 위치라 뒤로 가기가 된다. 공통 함수는 common.js
const D=window.DATA,RAW_P=D.places,by=Object.fromEntries(RAW_P.map(p=>[p.id,p])),Y=plan0(CITY),NAME=D.city;
const KIND={'오토바이 대여':'rent','주차장':'park','ATM':'atm'},GKEY={'볼 곳':'see','먹는 곳':'eat','자는 곳':'bed'};
const GR={see:['볼 곳','볼 곳'],eat:['먹는 곳','먹는 곳'],bed:['자는 곳','자는 곳']},LAY={see:'볼 곳',eat:'먹는 곳',bed:'자는 곳',rent:'대여점',park:'주차장',atm:'ATM',etc:'역·기타',near:'근처 도시'};
const NEAR_CITIES=TripLogic.nearbyCities(CITY,T.cities,{center:D.center});
const NEAR_BY=Object.fromEntries(NEAR_CITIES.map(c=>[c.id,c]));
const of=k=>RAW_P.filter(p=>kindOf(p)===k),up=(a,b)=>(a.v??1e9)-(b.v??1e9),LIST=Object.fromEntries(['see','eat','bed','rent','park','atm','etc'].map(k=>[k,k==='rent'?of(k).filter(p=>p.price):of(k)]));
const tabCount=k=>k==='near'?NEAR_CITIES.length:LIST[k].length;
LIST.see.sort((a,b)=>a.tier-b.tier||b.photos.length-a.photos.length);LIST.rent.sort((a,b)=>up(a,b)||!a.fee-!b.fee);LIST.park.sort((a,b)=>(b.bike==='전용')-(a.bike==='전용')||up(a,b));
const RENT_NAMES=TripLogic.shopNames(LIST.rent);
const placeTitle=p=>kindOf(p)==='atm'&&p.atm?.bank||(kindOf(p)==='rent'?(RENT_NAMES[p.id]||p.name):p.name);
let CUSTOM_STAYS=[];
function syncStays(){
 for(const p of CUSTOM_STAYS)delete by[p.id];
 CUSTOM_STAYS=TripLogic.getCustomStays(localStorage,CITY);
 for(const p of CUSTOM_STAYS)by[p.id]=p;
 LIST.bed=[...RAW_P.filter(p=>kindOf(p)==='bed'),...CUSTOM_STAYS].filter(p=>TripLogic.isVisibleStay(p,Y.base)).sort(up);
}
syncStays();
const allVisiblePlaces=()=>[...RAW_P,...CUSTOM_STAYS].filter(p=>TripLogic.isVisibleStay(p,Y.base));
const localSub=(p,title)=>{const l=TripLogic.displayLocal(title??p.name,p.local);return l?`<span class="loc sub sm">${esc(l)}</span>`:''};
const bedNotice=()=>'<div class="bed-note"><p class="sub sm">1박 만 원 이하만 보입니다. 다른 숙소는 Trip.com에서 찾아 직접 넣습니다.</p><button type="button" class="btn main" data-stay-add>숙소 직접 넣기</button></div>';
function copyText(text){
 const done=()=>toast('복사했습니다');
 const fallback=()=>{const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0;left:-9999px';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch{}ta.remove();done()};
 if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(done,fallback)}else fallback();
}
// ATM 수수료는 카드 종류마다 다르다
const CUR=D.cur||'밧',UNIT=D.unit||39.5;
const fmtPrice=s=>String(s).replace(/\d+/g,x=>Number(x)>=1000?Number(x).toLocaleString():x);
const fmtCur=n=>(CUR==='밧'&&n<1000?String(n):Number(n).toLocaleString())+CUR;
const atmFee=p=>{const a=p.atm;if(!a)return null;const v=a[S.card];return v??null},atmTag=p=>atmFee(p)!==null?(atmFee(p)?fmtCur(atmFee(p)):'무료'):p.atm?.tag||'';
const tagOf=p=>kindOf(p)==='atm'?atmTag(p):p.tag||'';
const score=p=>{const t=p.trip?.rating||p.rating;if(!t)return 0;const [a,b]=String(t).split(' ');return parseFloat(a)/(a.includes('/10')?2:1)};
const TL=()=>timeline().stops.find(r=>r.s.c===CITY),dateOf=i=>{const r=TL();return r&&r.arrive!==null?r.arrive+i:null},wd=i=>{const d=dateOf(i);return d===null?Y.days[i].wd:wdOf(d)};
const grow=()=>{const n=TL()?.s.n;if(n)while(Y.days.length<n+1)Y.days.push({wd:(Y.days.at(-1).wd+1)%7,ids:[]})};
$('#top').innerHTML=`<a class="up" href="index.html" aria-label="전체 여행으로">‹ 전체 여행</a><a class="city" href="#info">${NAME}</a><nav class="mode" aria-label="화면"><a href="#info" data-m="info">알아보기</a><a href="#map" data-m="map">지도·하루</a></nav><span id="sync-city-err" class="sync-err-badge" hidden></span><div class="find"><input type="search" id="q" placeholder="장소나 정보 찾기" aria-label="장소나 정보 찾기" autocomplete="off"><div id="hits" hidden></div></div>`;
const dayName=i=>{const d=dateOf(i);return d===null?`${i+1}일차`:mdw(d)};
const dayShort=i=>{const d=dateOf(i);return d===null?`${i+1}일`:md(d)};
const day=()=>Y.days[Y.d],inDay=id=>TripLogic.findPlaceDay(Y.days,id);
const snapshotDays=()=>({days:Y.days.map(d=>({...d,ids:[...d.ids]})),d:Y.d});
function restoreDays(snap){Y.days=snap.days.map(d=>({...d,ids:[...d.ids]}));Y.d=Math.min(snap.d,Math.max(0,Y.days.length-1));refresh();if(U&&!$('#use').hidden)side();toast('되돌렸습니다')}
const pic=(p,i=0)=>p.photos[i]?`<img loading="lazy" src="${p.photos[i]}" alt="${esc(placeTitle(p))}" onerror="this.outerHTML='<span class=none>사진 못 불러옴</span>'">`:`<span class="none">${esc(p.kind)}</span>`;
const hourText=(p,wd,short=false)=>{const r=hours(p,wd);return r===null?'':!r.length?W[wd]+'요일 쉼':p.hours==='24시간'?'24시간':(short?r[0]:r.join(', '))};
const fact=p=>[p.group==='자는 곳'?(p.priceNote?p.fee:'1박 '+p.fee):p.fee,p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · ');
const dayBtn=(id,small=false)=>{const n=inDay(id),nm=by[id]?.name||'';return `<button type="button" class="btn ${small?'sm-btn ':''}${n>=0?'on':'main'}" data-day="${id}" aria-label="${esc(nm)} ${n>=0?`${dayShort(n)} 일정에 있음`:`${dayName(Y.d)}에 담기`}">${n>=0?`${dayName(n)}에 담음`:`${dayName(Y.d)}에 담기`}</button>`};
const baseBtn=(id,small=false)=>{const on=Y.base===id,nm=by[id]?.name||'';return `<button type="button" class="btn ${small?'sm-btn ':''}${on?'on':''}" data-base="${id}" aria-label="${esc(nm)} ${on?'숙소 해제':'여기서 묵기'}">${on?'여기서 묵음':'여기서 묵기'}</button>`};
const addBtn=id=>{const n=inDay(id),nm=by[id]?.name||'';return `<button type="button" class="add ${n>=0?'on has-d':''}" data-day="${id}" aria-label="${esc(nm)} ${n>=0?`${dayShort(n)} 일정에 있음`:`${dayName(Y.d)}에 담기`}">${n>=0?`✓<small>${esc(dayShort(n))}</small>`:'+'}</button>`};
const bedAddBtn=id=>{const on=Y.base===id,nm=by[id]?.name||'';return `<button type="button" class="add ${on?'on':''}" data-base="${id}" aria-label="${esc(nm)} ${on?'숙소 해제':'여기서 묵기'}">${on?'✓':'+'}</button>`};
const planAddBtn=p=>{const K=kindOf(p);return K==='bed'?bedAddBtn(p.id):['see','eat'].includes(K)?addBtn(p.id):''};
const backBar=(p,inMap,infoK)=>{const K=kindOf(p),act=K==='bed'?baseBtn(p.id,true):['see','eat'].includes(K)?dayBtn(p.id,true):'';return `<div class="back ${inMap?'':'bk'}">${inMap?'<button type="button" class="bk-go" data-unsel>‹ 목록</button>':`<a class="bk-go" style="text-decoration:none" href="#info/l/${infoK}">‹ 목록</a>`}${act}</div>`};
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
const syncBtns=()=>{for(const b of $$('[data-day]')){if(b.hasAttribute('data-x'))continue;const h=b.classList.contains('add')?addBtn(b.dataset.day):dayBtn(b.dataset.day,b.classList.contains('sm-btn')),t=document.createElement('template');t.innerHTML=h;const n=t.content.firstChild;if(b.outerHTML!==n.outerHTML){const f=document.activeElement===b;b.replaceWith(n);if(f)n.focus({preventScroll:true})}}for(const b of $$('button[data-base]')){const h=b.classList.contains('add')?bedAddBtn(b.dataset.base):baseBtn(b.dataset.base,b.classList.contains('sm-btn')),t=document.createElement('template');t.innerHTML=h;const n=t.content.firstChild;if(b.outerHTML!==n.outerHTML){const f=document.activeElement===b;b.replaceWith(n);if(f)n.focus({preventScroll:true})}}};
const storyOf=id=>D.stories.findIndex(s=>s.scenes.some(x=>(x.course||[]).includes(id)||[...(x.steps||[]),...(x.cols||[])].some(c=>c.img?.includes(`${CITY}-${id}/`)||(c.show||[]).some(l=>D.layers[l].pin===id))));
/* 장소 상세: 두 화면이 같이 쓴다 */
const go2=(p,q)=>`https://www.google.com/maps/dir/?api=1${q?`&origin=${q.lat},${q.lng}`:''}&destination=${p.lat},${p.lng}&travelmode=two-wheeler`;
const viewCtx=p=>({cityName:NAME,cur:CUR,unit:UNIT,by,rents:LIST.rent,parkingUsual:D.parkingUsual||null,card:S.card,shortName:p&&kindOf(p)==='rent'?RENT_NAMES[p.id]:undefined});
const priceOf=p=>TripLogic.priceText(p,viewCtx(p));
const inWon=p=>p.v&&!['bed','park'].includes(kindOf(p))?`<small>${won(p.v)}</small>`:'';
const rating=p=>[p.trip?.rating&&`Trip.com ${p.trip.rating}`,p.rating&&(kindOf(p)==='bed'?`Hostelworld ${p.rating}`:`구글 ${p.rating}`)].filter(Boolean);
const nearest=(p,k,n,ok=()=>true)=>LIST[k].filter(q=>q!==p&&ok(q)).map(q=>[km(p,q),q]).sort((a,b)=>a[0]-b[0]).slice(0,n);
function detail(p,inMap){
 const v=TripLogic.placeView(p,viewCtx(p)),K=v.kind,st=storyOf(p.id),plan=['see','eat','bed'].includes(K),web=p.web&&K!=='bed'?`<a class="btn" target="_blank" rel="noopener" href="${esc(p.web)}">홈페이지</a>`:'';
 const book=K==='bed'?`${p.trip?`<a class="btn main" target="_blank" rel="noopener" href="${esc(p.trip.web)}">Trip.com에서 예약</a>`:''}${p.web?`<a class="btn ${p.trip?'':'main'}" target="_blank" rel="noopener" href="${esc(p.web)}">Hostelworld에서 예약</a>`:''}`:'';
 const kvHtml=v.rows.map(r=>{
  let body='';
  if(r.facts)body=r.facts.map(x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')).join('<br>');
  else if(r.near)body=r.near.map(n=>`<button type="button" class="ln" data-open="${n.id}">${esc(n.name)}</button> ${n.m}m${n.fee?`, ${esc(n.fee)}`:''}`).join('<br>');
  else if(r.multiline)body=r.value.split('\n').map(esc).join('<br>');
  else body=esc(r.value);
  return `<div><span>${esc(r.label)}</span><span>${body}</span></div>`;
 }).join('');
 const foldTale=inMap&&v.tale.length>=2&&v.tale.join('').length>220;
 const taleHtml=v.tale.length?`<div class="tale">${foldTale?`<p>${esc(v.tale[0])}</p><div class="tale-more" hidden>${v.tale.slice(1).map(t=>`<p>${esc(t)}</p>`).join('')}</div><button type="button" class="btn tale-tog" data-tale-tog aria-expanded="false">이야기 더 읽기</button>`:v.tale.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:'';
 const coreMeta=[v.hoursCore,v.closedCore,...v.rating].filter(Boolean);
 return `${p.photos.length||(plan&&!p.custom)?`<div class="strip" ${p.photos.length?'':'style="--sh:72px"'}>${p.photos.length?p.photos.map((_,i)=>pic(p,i)).join(''):pic(p)}</div>`:''}<div class="pd"><p class="sub sm">${esc(v.sub)}</p><h1>${esc(v.title)}</h1>${v.local?`<p class="local sub sm"><span>${esc(v.local)}</span><button type="button" class="cp" data-copy="${esc(v.local)}">복사</button></p>`:''}
 <p class="pr num">${v.price?`<b>${esc(v.price)} ${v.priceWon?`<small>${esc(v.priceWon)}</small>`:''}</b>`:''}${coreMeta.map(r=>`<span>${esc(r)}</span>`).join('')}</p>${v.award?`<p class="aw">${esc(v.award)}</p>`:''}
 <div class="acts">${book}${K==='bed'?baseBtn(p.id):plan?dayBtn(p.id):''}${p.custom?`<button type="button" class="btn" data-stay-edit="${p.id}">고치기</button><button type="button" class="btn" data-stay-del="${p.id}">지우기</button>`:''}${inMap?`<a class="btn" target="_blank" rel="noopener" href="${go2(p)}">길 찾기</a>`:`<a class="btn" href="#map/${p.id}">지도에서 보기</a>`}${web}${p.phone?`<a class="btn" href="tel:${esc(p.phone.replace(/[^+\d]/g,''))}">전화</a>`:''}${st>=0?`<a class="btn" href="#info/s/${st}">이야기 읽기</a>`:''}</div>
 ${v.why?`<p class="why">${esc(v.why)}</p>`:''}${taleHtml}${v.look.length?`<h2 class="h3">볼 것</h2><ul class="look">${v.look.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${v.text?`<p class="t2">${esc(v.text)}</p>`:''}
 ${v.menu.length?`<h2 class="h3">메뉴와 값</h2><table class="mn num">${v.menu.map(m=>`<tr><td>${esc(m.name)}</td><td>${esc(m.local)}</td><td class="sub">${esc(m.won)}</td></tr>`).join('')}</table>`:''}
 ${p.rooms?.length?`<h2 class="h3">방과 값</h2><table class="mn num">${p.rooms.map(r=>`<tr><td>${esc(r.room)}</td><td>${r.beds}인</td><td><b>${r.krw.toLocaleString()}원</b></td></tr>`).join('')}</table><p class="sub sm">1명이 ${p.priceFor}에 묵는 1박 값입니다. 날짜에 따라 바뀌니 예약 화면에서 다시 확인합니다.</p>`:p.priceNote?`<p class="sub sm">날짜를 정하지 않은 최저가입니다. 방 종류와 날짜별 값은 예약 화면에서 확인합니다.</p>`:''}
 ${kvHtml?`<div class="kv">${kvHtml}</div>`:''}
 ${v.reviews.length?`<h2 class="h3">다녀온 사람들</h2><div class="rv">${v.reviews.map(r=>`<p>${esc(r.say)} <span class="sub sm num">${r.stars?'★'+r.stars+' ':''}${r.when}</span></p>`).join('')}</div>`:''}${p.src?.length?`<p class="sm sub sr">값과 설명의 출처: ${p.src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.',''))}</a>`).join(', ')}</p>`:''}</div>`}
/* 지도 공통 */
let figMaps=[];
const photoPin=(p,s)=>L.divIcon({className:'',iconSize:[s,s],html:`<div class="mk ${kindOf(p)}">${p.photos.length?`<span>${pic(p)}</span>`:''}</div>`});
// 이름표: 사진 핀 + 이름 → 사진 핀 → 점, 값 이름표 → 점. 겹치면 뒤의 것부터 줄인다
const tip=p=>{const title=placeTitle(p);const why=p.why||p.dish||'';const meta=[priceOf(p),rating(p)[0],p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · ');return `${p.photos[0]?`<img src="${p.photos[0]}" alt="">`:''}<div class="tip-b"><b>${esc(title)}</b>${localSub(p,title)}<span class="tip-k sub">${esc(p.kind||'')}</span>${why?`<p class="tip-w">${esc(why)}</p>`:''}${meta?`<span class="tip-m num">${esc(meta)}</span>`:''}</div>`};
/* 오버레이 뒤로가기: 공통 createOverlayHistory 사용 */
let mapLarge=false,dayMenuOpen=false,dayMenuTrigger=null,clusterOpen=false;
const hasAnyOverlay=()=>dayMenuOpen||clusterOpen||Boolean($('#stay-modal')&&!$('#stay-modal').hidden)||(phone()&&mapLarge);
const cityOverlay=createOverlayHistory('cityOverlay',()=>{
 if(dayMenuOpen){closeDayMenu(true);return}
 if(clusterOpen){closeTapCard(true);return}
 const sm=$('#stay-modal');if(sm&&!sm.hidden){closeStayModal(true,true);return}
 if(phone()&&mapLarge){setMapLarge(false,true)}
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
 const ordered=[...items].filter(p=>B.contains([p.lat,p.lng])).sort((a,b)=>prio(a)-prio(b));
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
   else k.on('click',()=>tapCard(m,p));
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
  const [cl,w,h]=f,num=n?`<em>${n}</em>`:'',html=cl[0]==='p'&&cl[1]==='h'?`<div class="mk ${K} ${n?'day':''} ${hot?'hot':''}" style="width:${s}px;height:${s}px;margin:0 auto"><span>${pic(p)}</span>${num}</div>${cl==='ph nm'?`<div class="nmx">${esc(disp)}</div>`:''}`:cl==='pl'?`<div class="pl1 ${K} ${hot?'hot':''}">${esc(t)}${num}</div>`:cl==='tx'?`<div class="pl1 ${K} ${hot?'hot':''}">${esc(disp)}${num}</div>`:`<div class="mk ${K} ${n?'day':''} ${hot?'hot':''} ${isPh&&!n?'dt-dot':''}">${num}</div>`;
  const k=L.marker([p.lat,p.lng],{icon:L.divIcon({className:cl==='dt'&&isPh?'mi dt-hit':'mi',iconSize:[w,h],html}),zIndexOffset:hot?2000:n?1200:p.id===Y.base?1100:cl==='dt'?0:500,title:HOV?'':placeTitle(p),alt:placeTitle(p)}).addTo(g);
  if(HOV){k.on('click',()=>o.pick(p.id));k.bindTooltip(tip(p),{direction:'top',offset:[0,-h/2],className:'tip',opacity:1})}
  else k.on('click',()=>tapCard(m,p));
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
function areaMap(el,l){el.innerHTML='<div class="map"></div>';const m=L.map(el.firstChild,{zoomControl:false,dragging:!phone()});m.attributionControl.setPrefix('');L.control.zoom({position:'topright',zoomInTitle:'확대',zoomOutTitle:'축소'}).addTo(m);const g=L.layerGroup().addTo(m);m.fitBounds(L.latLngBounds(l.map(p=>[p.lat,p.lng])).pad(.12),{maxZoom:16});tiles(m);let dead=false;const dr=()=>{if(dead||!m._container)return;pins(m,g,l,{pick:i=>location.hash='#info/l/'+kindOf(by[i])+'/'+i})};dr();m.on('moveend',dr);figMaps.push(()=>{dead=true;m.off('moveend',dr);try{m.stop()}catch{}try{m.remove()}catch{}})}
/* 알아보기 */
const ORDER=['도착과 출발','오토바이로 다녀도 되나','오토바이를 두고 갈 때','돈','음식','시기','안전·법·예절','앱','근교','근처 도시'].filter(k=>D.info[k]);
const TITLE={'오토바이로 다녀도 되나':'오토바이','오토바이를 두고 갈 때':'대중교통'};
const RAIL_GR=[['see','볼 곳'],['eat','먹는 곳'],['bed','숙소']];
function rail(cur){const a=(h,t,n='',c='')=>`<a href="#info${h}" class="${c} ${cur===h?'on':''}"><span>${t}</span>${n!==''?`<i class="num">${n}</i>`:''}</a>`;
 return `<nav class="rail" aria-label="알아보기 목차">${a('','표지')}${RAIL_GR.map(([k,t])=>a('/l/'+k,t,LIST[k].length)).join('')}${D.areas.length?a('/a/0','동네',D.areas.length):''}${a('/p','준비')}${D.stories.length?a('/s','이야기',D.stories.length):''}</nav>`}
const pc=p=>`<div class="pc"><a class="im" href="#info/l/${kindOf(p)}/${p.id}" aria-label="${esc(p.name)}">${pic(p)}</a><a style="text-decoration:none" href="#info/l/${kindOf(p)}/${p.id}"><b>${esc(p.name)}</b>${localSub(p)}<span class="sub sm num">${esc(fact(p)||p.kind)}</span><p class="w">${esc(p.why||p.dish||'')}</p></a>${planAddBtn(p)}</div>`;
function storyThumb(s,avoid){
 if(s.cover&&s.cover!==avoid)return s.cover;
 for(const sc of s.scenes||[]){
  for(const st of sc.steps||[]){if(st.img&&st.img!==avoid)return st.img}
  for(const cl of sc.cols||[]){if(cl.img&&cl.img!==avoid)return cl.img}
  for(const id of sc.course||[]){const ph=by[id]?.photos?.[0];if(ph&&ph!==avoid)return ph}
 }
 return '';
}
function storyList(){
 return `<div class="wrap"><h1>${NAME} 이야기</h1><div class="qs st-ls-grid">${D.stories.map((s,i)=>{const img=storyThumb(s,'');return `<a href="#info/s/${i}">${img?`<img src="${img}" alt="">`:''}<b>${s.q}</b></a>`}).join('')}</div></div>`;
}
const tabs=cur=>`<nav class="tabs" aria-label="동네">${D.areas.map((a,i)=>{const c=RAW_P.filter(p=>p.area===a&&p.photos.length),b=c.find(p=>p.group==='볼 곳')||c[0];return `<a href="#info/a/${i}" class="${i===cur?'on':''}" ${i===cur?'aria-current="true"':''}>${b?pic(b):a.startsWith('씰롬')?'<img src="photos/bangkok-media/silom-1967.jpg?v=b56ca6f6" alt="1967년 씰롬 거리">':''}<b>${a}</b></a>`}).join('')}</nav>`;
function area(i){const a=D.areas[i],l=allVisiblePlaces().filter(p=>p.area===a&&p.group!=='필요한 곳'),desc=[...new DOMParser().parseFromString(D.info['동네'],'text/html').querySelectorAll('li')].map(x=>x.textContent).find(t=>t.startsWith(a.slice(0,2))||t.startsWith('톤부리')&&a.includes('톤부리'))?.replace(/^[^:]+:\s*/,''),c=k=>LIST[k].filter(q=>l.some(p=>km(q,p)<1)).length;
 return {html:`<div class="wrap">${tabs(i)}<section class="ar"><div class="tx"><h1>${a}</h1>${desc?`<p>${esc(desc)}</p>`:''}<p class="sub" style="font-size:16px">이 동네 장소에서 직선 1km 안: ${[['오토바이 대여점','rent'],['주차장','park'],['ATM','atm']].map(([n,k])=>`${n} ${c(k)?c(k)+'곳':'못 찾음'}`).join(' · ')}</p></div><div class="fg am"></div></section>${Object.values(GR).map(([g])=>{const x=l.filter(p=>p.group===g);return x.length?`<h2 class="h2">${g}</h2><div class="pl">${x.map(pc).join('')}</div>`:''}).join('')}</div>`,l}}
// 준비는 한 쪽에 이어 붙인다. 음식처럼 '- [[장소]] **이름** — 설명' 꼴의 목록은 사진 카드로 바꾼다
function prep(){const box=document.createElement('div');return `<div class="wrap doc"><h1>준비</h1>${window.TripOffline?.renderPhotoSaver?.(CITY,D)||''}${D.info['한눈에']?`<div class="gl">${D.info['한눈에']}</div>`:''}<nav class="pn" aria-label="준비 항목">${ORDER.map((k,i)=>`<button data-p="${i}">${TITLE[k]||k}</button>`).join('')}</nav>${ORDER.map((k,i)=>{box.innerHTML=D.info[k];for(const t of $$('table',box)){const h=$$('th',t).map(x=>x.textContent);for(const tr of $$('tr',t))$$('td',tr).forEach((d,n)=>{if(n)d.dataset.l=h[n]||''})}for(const li of $$('li',box)){const b=li.firstElementChild;if(!b?.matches('.ln')||li.firstChild!==b||b.nextElementSibling?.tagName!=='B')continue;const p=by[b.dataset.open];b.remove();li.className='fc';li.innerHTML=`<a href="#info/l/${kindOf(p)}/${p.id}"><span class="im">${pic(p)}</span><span>${li.innerHTML.replace(' — ','<br>')}</span><em>${esc(p.name)}${p.fee?' · '+esc(p.fee):''}</em></a>`;li.parentNode.classList.add('fcs')}return `<section class="ps" id="p-${i}"><h2>${TITLE[k]||k}</h2>${box.innerHTML}</section>`}).join('')}</div>`}
function groupedSeeHtml(items,render){
 const out=[];
 for(const t of [1,2,3]){
  const g=items.filter(p=>(t===3?(p.tier!==1&&p.tier!==2):p.tier===t));
  if(g.length)out.push(`<h3 class="grp">${esc(TripLogic.seeGroup(t))} <span class="num">${g.length}</span></h3>`+g.map(render).join(''));
 }
 return out.join('');
}
function info(r){figMaps.forEach(f=>f());figMaps=[];if(backObs){backObs.disconnect();backObs=null}const [,t,k,id]=r,el=$('#info');let cur='',h,after;
 document.body.dataset.p=(t==='s'&&k!==undefined&&k!==''&&D.stories[+k])?'s':'';if(t==='l'&&id)document.body.dataset.det='info';else delete document.body.dataset.det;if(t==='s'){cur='/s';if(k!==undefined&&k!==''&&D.stories[+k]){h=story(+k);after=()=>runStory(el,+k)}else{h=storyList()}}else if(t==='a'){cur='/a/0';const x=area(+k);h=x.html;after=()=>areaMap($('.am',el),x.l)}
 else if(t==='l'){cur='/l/'+k;const sel=by[id]&&TripLogic.isVisibleStay(by[id],Y.base)?by[id]:LIST[k][0];
  if(!sel){h=`<div class="wrap">${k==='bed'?bedNotice():'<p class="sub">장소가 없습니다.</p>'}</div>`}
  else{const old=$('.dr',el);if(old?.dataset.k===k){old.dataset.v=id?2:1;$$('.it',old).forEach(b=>b.classList.toggle('on',b.dataset.id===sel.id));$('.dt',old).innerHTML=backBar(sel,false,k)+detail(sel);observeBack($('.dt .back',old),$('.dt .acts',old),null);if(id||phone())scrollTo(0,0);return}
   const infoItem=p=>`<div class="it-w"><a class="it ${p===sel?'on':''}" data-id="${p.id}" style="text-decoration:none" href="#info/l/${k}/${p.id}"><span class="im">${pic(p)}</span><span><b>${esc(p.name)}</b>${localSub(p)}<span class="sub sm num">${esc(fact(p)||p.area||p.kind)}</span></span></a>${planAddBtn(p)}</div>`;
   const listHtml=k==='see'?groupedSeeHtml(LIST.see,infoItem):LIST[k].map(infoItem).join('');
   h=`<div class="dr" data-k="${k}" data-v="${id?2:1}"><div class="ls">${k==='bed'?bedNotice():''}${listHtml}</div><div class="dt">${backBar(sel,false,k)}${detail(sel)}</div></div>`;after=()=>{observeBack($('.dt .back',el),$('.dt .acts',el),null);const o=$('.it.on',el),l=$('.ls',el);if(o&&!phone())l.scrollTop=o.offsetTop-l.clientHeight/3}}}
 else if(t==='p'){cur='/p';h=prep();after=()=>{window.TripOffline?.mountPhotoSaver?.(el,CITY,D);const go=x=>{const e=document.getElementById('p-'+x);if(e)scrollTo(0,e.getBoundingClientRect().top+scrollY-($('.pn',el).offsetHeight+$('#top').offsetHeight+(phone()?$('.rail',el).offsetHeight:0)+16))};
   el.querySelector('.pn').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.p)};const on=()=>{const l=$$('.ps',el),c=innerHeight+scrollY>=document.documentElement.scrollHeight-4?l.at(-1):l.filter(x=>x.getBoundingClientRect().top<innerHeight*.4).at(-1)||l[0];if(c.id===on.c)return;on.c=c.id;$$('.pn button',el).forEach(b=>{const y='p-'+b.dataset.p===c.id;b.classList.toggle('on',y);if(y)b.parentNode.scrollLeft=b.offsetLeft-60})};addEventListener('scroll',on,{passive:true});figMaps.push(()=>removeEventListener('scroll',on));on();if(k)go(ORDER.indexOf(decodeURIComponent(k)))}}
 else{const coverSrc=D.cover||D.stories[0]?.cover||'';h=`<div class="cv"><img src="${coverSrc}" alt="${NAME}"><h1>${NAME}</h1></div><div class="wrap">${D.stories.length?`<div class="qs">${D.stories.map((s,i)=>{const img=storyThumb(s,coverSrc);return `<a href="#info/s/${i}" class="${img?'':'no-img'}">${img?`<img src="${img}" alt="">`:''}<b>${s.q}</b></a>`}).join('')}</div>`:''}${D.areas.length?`<h2 class="h2">동네</h2>${tabs(-1)}`:''}<h2 class="h2">여기에만 있는 곳</h2><div class="pl">${LIST.see.filter(p=>p.tier===1).map(pc).join('')}</div></div>`}
 el.innerHTML=rail(cur)+`<div class="page">${h}</div>`;scrollTo(0,0);const on=$('.rail .on',el),rl=$('.rail',el);if(on&&phone())rl.scrollLeft=on.offsetLeft-60;after?.()}
/* 지도·하루 */
let U=null,myPos=null;const COLS=['see','eat','bed','etc','near','rent','park','atm'].filter(k=>k==='bed'||tabCount(k)>0);
const getCityPt=c=>c==='family'?T.family:T.cities[c];
const getCityCountry=c=>c==='family'?'베트남':c==='home'?'한국':(T.cities[c]?.country||'');
const isInTrip=id=>S.stops.some(s=>s.c===id);
function openCityCard(id){
 if(!U||!NEAR_BY[id])return;
 if(getFold('useL'))setUseFold('l',false);
 if(!U.sel&&!U.selCity)U.scroll=$('.sd')?.scrollTop||0;
 closeTapCard(true);
 cityOverlay.replaceTo('#map/city/'+id);
}
function addCityToTrip(id){
 const res=TripLogic.insertCityInStops(S.stops,id,getCityPt,null,{route:T.route,getCountry:getCityCountry});
 if(!res.inserted)return;
 const prevStops=S.stops.map(s=>({...s})),prevHome=S.homeLeg;
 S.stops=res.stops;S.homeLeg=null;save();plan();if(U?.selCity)side();
 const c=T.cities[id];
 toast(`${c?.name||id}${eulReul(c?.name||id)} 전체 여행에 넣었습니다`,{actionLabel:'되돌리기',ms:6000,onAction:()=>{S.stops=prevStops;S.homeLeg=prevHome;save();plan();if(U?.selCity)side();toast('되돌렸습니다')}});
}
function removeCityFromTrip(id){
 const i=S.stops.findIndex(s=>s.c===id);
 if(i<0||S.stops[i].c==='family')return;
 const snap={stops:S.stops.map(s=>({...s})),homeLeg:S.homeLeg};
 S.stops.splice(i,1);S.stops.forEach(s=>s.leg=null);S.homeLeg=null;save();plan();if(U?.selCity)side();
 const c=T.cities[id];
 toast(`${c?.name||id} 뺌`,{actionLabel:'되돌리기',ms:6000,onAction:()=>{S.stops=snap.stops;S.homeLeg=snap.homeLeg;save();plan();if(U?.selCity)side();toast('되돌렸습니다')}});
}
function applyMapLarge(pushHist=true,fromPop=false){
 const el=$('#use');if(!el)return;
 const on=phone()&&mapLarge;
 const c=U?.m.getCenter();
 el.classList.toggle('map-lg',on);
 const btn=$('[data-map-size]',el);
 if(btn){btn.textContent=on?'목록 크게':'지도 크게';btn.setAttribute('aria-pressed',String(on))}
 if(pushHist){
  if(on)cityOverlay.push('map-lg');
  else syncOverlayPop(fromPop);
 }
 if(U){U.m.invalidateSize({animate:false});if(day().ids.length)fitDay();else if(c)U.m.setView(c,U.m.getZoom(),{animate:false});drawPins()}
}
function setMapLarge(v,fromPop=false){
 mapLarge=Boolean(v);
 setFold('mapLg',mapLarge);
 applyMapLarge(true,fromPop);
}
function use(id,sub){const el=$('#use');if(!U){grow();el.innerHTML=`<aside class="sd" aria-label="장소"></aside><div class="mw"><div class="mp map"></div><div class="ly" role="group" aria-label="지도에 보일 것"></div><div class="pick-bar" hidden><span>숙소 자리를 누르세요</span><button type="button" class="btn" data-stay-pick-cancel>취소</button></div><button type="button" class="map-sz" data-map-size aria-pressed="false">지도 크게</button><button type="button" class="pane-tog l" data-fold="l"></button><button type="button" class="pane-tog r" data-fold="r"></button></div><div class="pt seg"><button data-t="p">장소</button><button data-t="d">내 하루</button></div><section class="dy" aria-label="내 하루"></section>`;el.dataset.t='p';
  const m=L.map($('.mp',el),{zoomControl:false}).setView([D.center.lat,D.center.lng],14);m.attributionControl.setPrefix('');tiles(m);L.control.zoom({position:'bottomright'}).addTo(m);addMapToggle(m,$('.mw',el));window.TripLocate?.attach?.(m,$('.mw',el),{minZoom:14,cityName:NAME,cityCenter:D.center,onPosition:pos=>{myPos=pos;if(U&&!$('#use').hidden){if(!U.sel&&!U.selCity)side();plan()}},toast});
  U={m,rail:L.layerGroup().addTo(m),metro:L.layerGroup().addTo(m),near:L.layerGroup().addTo(m),stops:L.layerGroup().addTo(m),g:L.layerGroup().addTo(m),ln:L.layerGroup().addTo(m),k:'see',on:new Set(['see','eat','bed','etc','near']),ord:'',seeKind:'',sel:null,selCity:null,scroll:0,mk:{},prevView:null};m.on('moveend',drawPins);m.on('railbase',()=>{if(U)window.TransitMap?.drawRail?.(m,U.rail)});
  new ResizeObserver(()=>m.invalidateSize({animate:false})).observe($('.mp',el));applyUseFold();mapLarge=phone()&&getFold('mapLg');applyMapLarge(false);bindDayDrag();if(day().ids.length)fitDay();setTab('p')}
 closeTapCard(true);
 const cityId=id==='city'&&sub&&NEAR_BY[sub]?sub:null;
 U.selCity=cityId;
 U.sel=!cityId&&by[id]?id:null;
 if(U.sel||U.selCity){document.body.dataset.det='map';if(phone()&&mapLarge)setMapLarge(false,true)}else delete document.body.dataset.det;
 if(U.sel){U.k=kindOf(by[id]);U.on.add(U.k)}else if(U.selCity){U.k='near';U.on.add('near')}
 layers();side();plan();U.m.invalidateSize();
 const sig=Y.d+day().ids.join();if(!U.sel&&!U.selCity&&U.sig!==undefined&&U.sig!==sig)fitDay();U.sig=sig;
 if(U.sel){if(phone())setTab('p');const target=[by[id].lat,by[id].lng];U.m.setView(target,Math.max(15,U.m.getZoom()),{animate:false});requestAnimationFrame(()=>{U.m.invalidateSize();if(U.sel===id)U.m.setView(target,Math.max(15,U.m.getZoom()),{animate:false})})}
 else if(U.selCity){if(phone())setTab('p');const c=NEAR_BY[U.selCity],target=[c.lat,c.lng],z=Math.min(10,U.m.getZoom());U.m.setView(target,z,{animate:false});requestAnimationFrame(()=>{U.m.invalidateSize();if(U.selCity===cityId)U.m.setView(target,Math.min(10,U.m.getZoom()),{animate:false})})}
 drawPins()}
function applyUseFold(){const el=$('#use'),fl=getFold('useL'),fr=getFold('useR');el.classList.toggle('fold-l',fl);el.classList.toggle('fold-r',fr);const bl=$('[data-fold="l"]',el),br=$('[data-fold="r"]',el);if(bl){bl.textContent=fl?'›':'‹';bl.setAttribute('aria-label',fl?'장소 목록 펼치기':'장소 목록 접기');bl.setAttribute('aria-expanded',String(!fl))}if(br){br.textContent=fr?'‹':'›';br.setAttribute('aria-label',fr?'내 하루 펼치기':'내 하루 접기');br.setAttribute('aria-expanded',String(!fr))}U?.m.invalidateSize()}
function setUseFold(side,v){setFold(side==='l'?'useL':'useR',v);applyUseFold()}
const setTab=t=>{closeTapCard();if(phone()&&mapLarge)setMapLarge(false);$('#use').dataset.t=t;$$('.pt button').forEach(b=>b.classList.toggle('on',b.dataset.t===t))};
const layers=()=>$('.ly').innerHTML=COLS.map(k=>`<button data-ly="${k}" class="${k} ${U.on.has(k)?'on':''}" aria-pressed="${U.on.has(k)}"><i></i>${LAY[k]}</button>`).join('');
const fitDay=()=>{const l=[...day().ids,Y.base].filter(i=>by[i]).map(i=>[by[i].lat,by[i].lng]);if(!l.length)return;if(l.length<=2){const b=U.m.getBounds();if(l.some(ll=>!b.contains(ll)))U.m.panTo(L.latLngBounds(l).getCenter());return}const padTL=phone()?(mapLarge?[16,56]:[28,52]):[40,60],padBR=phone()?(mapLarge?[56,72]:[28,28]):[60,48];U.m.fitBounds(L.latLngBounds(l),{paddingTopLeft:padTL,paddingBottomRight:padBR,maxZoom:14,animate:false})};
const anchor=()=>by[day().ids.at(-1)]||by[Y.base];
const ORD={see:['tier','near','rate','price'],eat:['price','near','rate'],bed:['price','near','rate'],rent:['price','near','rate'],park:['known','near','price'],atm:['near','price'],etc:['near']},ON={tier:'중요한 순',known:'값 아는 곳부터, 가까운 순',price:'싼 순',rate:'평점 높은 순'};
function sorted(k,o,a){if(o==='loc'&&myPos)return window.TripLocate?window.TripLocate.sortPlacesByPos(LIST[k],myPos):[...LIST[k]].sort((x,y)=>km(myPos,x)-km(myPos,y));const v=p=>k==='atm'?atmFee(p)??1e9:p.v??1e9,d=p=>km(a,p);return [...LIST[k]].sort((x,y)=>o==='near'?d(x)-d(y):o==='known'?!x.fee-!y.fee||(x.bike==='안 받음')-(y.bike==='안 받음')||d(x)-d(y):o==='rate'?score(y)-score(x):o==='price'?v(x)-v(y)||!x.fee-!y.fee||d(x)-d(y):0)}
function side(){const s=$('.sd');
 if(U.selCity&&NEAR_BY[U.selCity]){
  if(backObs){backObs.disconnect();backObs=null}
  const c=NEAR_BY[U.selCity];
  s.innerHTML=`<div class="back"><button type="button" class="bk-go" data-unsel>‹ 목록</button></div><div class="city-det">${cityPopupHtml(c,{added:isInTrip(c.id),distKm:c.distKm,addLabel:'전체 여행에 넣기'})}</div>`;
  s.scrollTop=0;return;
 }
 if(U.sel){s.innerHTML=backBar(by[U.sel],true)+detail(by[U.sel],true);s.scrollTop=0;observeBack($('.back',s),$('.acts',s),s);return}
 if(backObs){backObs.disconnect();backObs=null}
 const k=U.k,a=anchor(),c=U.m.getCenter(),from=a||{lat:c.lat,lng:c.lng};
 if(k==='near'){
  const head=`<div class="hd"><div class="tb7">${COLS.map(x=>`<button data-k="${x}" class="${k===x?'on':''}">${LAY[x]}<small class="num">${tabCount(x)}</small></button>`).join('')}</div></div>`;
  const rows=NEAR_CITIES.map(c=>{
   const img=c.photos?.[0]?`<img loading="lazy" src="${c.photos[0]}" alt="${esc(c.name)}">`:`<span class="none">${esc(c.kind||c.country)}</span>`;
   const meta=[`${Math.round(c.distKm)}km`,c.kind].filter(Boolean).join(' · ');
   return `<div class="cd nc-cd"><button type="button" class="im" data-near-city="${esc(c.id)}" aria-label="${esc(c.name)} 보기">${img}</button><button type="button" class="bd" data-near-city="${esc(c.id)}"><b>${esc(c.name)}</b><span class="sm num sub">${esc(meta)}</span>${c.desc?`<span class="w sub">${esc(c.desc)}</span>`:''}</button></div>`;
  }).join('');
  s.innerHTML=head+(rows||'<p class="sub" style="padding:16px">120km 안에 표시할 근처 도시가 없습니다.</p>');
  s.scrollTop=U.scroll;$('.tb7 .on',s)?.scrollIntoView?.({inline:'nearest',block:'nearest'});return;
 }
 const opts=myPos?['loc',...ORD[k]]:ORD[k],o=opts.includes(U.ord)?U.ord:ORD[k][0];
 let l=sorted(k,o,from);
 let kindSel='';
 if(k==='see'){
  const kc=new Map();
  for(const p of LIST.see)if(p.kind)kc.set(p.kind,(kc.get(p.kind)||0)+1);
  const kinds=[...kc.entries()].sort((x,y)=>y[1]-x[1]);
  if(U.seeKind&&!kc.has(U.seeKind))U.seeKind='';
  if(U.seeKind)l=l.filter(p=>p.kind===U.seeKind);
  kindSel=`<select class="kind-sel" aria-label="종류 고르기"><option value="">모든 종류</option>${kinds.map(([nm,cnt])=>`<option value="${esc(nm)}" ${nm===U.seeKind?'selected':''}>${esc(nm)} ${cnt}</option>`).join('')}</select>`;
 }
 const ordBar=(k==='bed'&&!LIST.bed.length)?'':`<div class="ord">${kindSel}<select class="ord-sel" aria-label="정렬">${opts.map(x=>`<option value="${x}" ${x===o?'selected':''}>${x==='loc'?'내 위치에서 가까운 순':x==='near'?`${a?esc(a.name.split('(')[0]):'지도 가운데'}에서 가까운 순`:ON[x]}</option>`).join('')}</select></div>`;
 const head=`<div class="hd"><div class="tb7">${COLS.map(x=>`<button data-k="${x}" class="${k===x?'on':''}">${LAY[x]}<small class="num">${tabCount(x)}</small></button>`).join('')}</div>${ordBar}${k==='atm'&&LIST.atm.some(p=>p.atm?.visa)?`<div class="ord"><span class="sub">카드에 적힌 상표</span><span class="seg cdx"><button data-card="master" class="${S.card==='master'?'on':''}">마스터카드</button><button data-card="visa" class="${S.card==='visa'?'on':''}">비자</button></span></div>`:''}</div>`;
 const row=p=>{const d=dist(km(myPos||from,p)),myDist=myPos?` · <span class="nw">내 위치 ${esc(d)}</span>`:'',shut=hours(p,wd(Y.d))?.length===0;if(['see','eat','bed'].includes(k))return `<div class="cd" data-hov="${p.id}"><button class="im" data-open="${p.id}" aria-label="${esc(p.name)} 자세히">${pic(p)}</button><button class="bd" data-open="${p.id}"><b>${esc(p.name)}</b>${localSub(p)}${priceOf(p)?`<span class="px num">${esc(priceOf(p))} ${inWon(p)}</span>`:''}<span class="sm num sub">${k==='bed'?esc([p.custom?'직접 넣은 숙소':p.rooms?.[0]?.room||(p.priceNote?'날짜 없는 최저가':''),rating(p)[0]].filter(Boolean).join(' · ')):`${shut?'<b class="bad">'+esc(hourText(p,wd(Y.d),true))+'</b>':esc(hourText(p,wd(Y.d),true))}${myDist}`}</span><span class="w sub">${k==='bed'?esc([p.area,d,p.parking?.state==='확인'?'오토바이 주차 됨':''].filter(Boolean).join(' · ')):k==='eat'?esc(p.menu?p.menu.slice(0,2).map(m=>`${m.name} ${fmtPrice(m.price)}${CUR}`).join(', '):p.dish):esc(p.why)}</span>${k==='eat'&&p.award?`<span class="aw">${esc(p.award)}</span>`:''}</button>${k==='bed'?`<button class="add ${Y.base===p.id?'on':''}" data-base="${p.id}" aria-label="${esc(p.name)}에서 묵기">${Y.base===p.id?'✓':'+'}</button>`:addBtn(p.id)}</div>`;
  const title=placeTitle(p);
  const sub=k==='rent'?[p.deposit&&'보증금 '+p.deposit,p.minAge&&p.minAge+'세부터',rating(p)[0]]:k==='park'?[{'전용':'오토바이 전용','받음':'오토바이 받음','안 받음':'오토바이 안 받음'}[p.bike],p.facts?.[0]]:k==='atm'?[p.atm?.note]:[p.kind,p.hours];
  return `<div class="cd np" data-hov="${p.id}"><button data-open="${p.id}"><b>${esc(title)}</b>${k==='rent'?'':localSub(p,title)}${priceOf(p)?`<span class="px num">${esc(priceOf(p))} ${k==='rent'?inWon(p):''}</span>`:''}<span class="sub sm num">${sub.filter(Boolean).map(esc).join(' · ')}</span></button><span class="sm sub num">${d}</span></div>`};
 const listHtml=k==='see'&&o==='tier'?groupedSeeHtml(l,row):l.map(row).join('');
 s.innerHTML=head+(k==='bed'?bedNotice():'')+listHtml;s.scrollTop=U.scroll;$('.tb7 .on',s)?.scrollIntoView?.({inline:'nearest',block:'nearest'});
 const os=$('.ord-sel',s);if(os)os.onchange=e=>{U.ord=e.target.value;U.scroll=0;side()};
 const ks=$('.kind-sel',s);if(ks)ks.onchange=e=>{U.seeKind=e.target.value;U.scroll=0;side();drawPins()}}
function plan(){const d=day(),w=wd(Y.d),L0=d.ids.map(i=>by[i]),b=by[Y.base],r=TL(),dt=dateOf(Y.d);let sum=0,prev=b;const leg=(x,y)=>{const k=km(x,y);sum+=k;return `<div class="gap num">직선 ${dist(k)} · <a target="_blank" rel="noopener" href="${go2(y,x)}">길 보기</a></div>`};
 const rows=L0.map((p,i)=>{const g=i===0&&myPos?`<div class="gap num">내 위치에서 직선 ${dist(km(myPos,p))} · <a target="_blank" rel="noopener" href="${go2(p)}">길 보기</a></div>`:prev?leg(prev,p):'';prev=p;const bad=hours(p,w)?.length===0,hTxt=hourText(p,w,true),fTxt=p.fee||'',metaHtml=[hTxt&&`<span class="st-m ${bad?'bad':'sub'}">${esc(hTxt)}</span>`,fTxt&&`<span class="st-m sub">${esc(fTxt)}</span>`].filter(Boolean).join('<span class="st-sep sub">·</span>');return `<div class="st-w" data-i="${i}">${g}<div class="st1" draggable="true" data-i="${i}"><button type="button" class="st-h" data-st-h="${i}" aria-label="${esc(p.name)} 순서 옮기기">⋮⋮</button><i>${i+1}</i><button class="im" data-open="${p.id}" aria-label="${esc(p.name)} 자세히">${pic(p)}</button><button class="st-tx" data-open="${p.id}"><b>${esc(p.name)}</b>${metaHtml?`<span class="st-meta sm num">${metaHtml}</span>`:''}</button><span class="mv"><button type="button" class="mv-d" data-move-day="${p.id}" aria-label="${esc(p.name)} 다른 날로 옮기기">옮기기</button><button type="button" data-mv="${i}" aria-label="위로" ${i?'':'disabled'}>↑</button><button type="button" data-day="${p.id}" data-x aria-label="빼기">✕</button><button type="button" class="mv-more" data-move-day="${p.id}" aria-label="${esc(p.name)} 옮기기·빼기">⋯</button></span></div></div>`}).join('');
 const back=b&&L0.length?leg(prev,b)+'<p class="sm sub" style="padding-left:36px">숙소로 돌아옴</p>':'',n=r?.s.n??null,k=cost(CITY,n),spend=L0.reduce((a,p)=>a+(p.v||0),0),pass=L0.some(p=>p.pass);
 const baseHtml=LIST.bed.length?`<select aria-label="출발하는 숙소"><option value="">묵을 숙소 고르기</option>${LIST.bed.map(p=>`<option value="${p.id}" ${p.id===Y.base?'selected':''}>${esc(p.name)} · ${p.priceNote?'최저 ':''}${p.krw.toLocaleString()}원</option>`).join('')}</select>`:`<button type="button" class="btn main" data-stay-add>숙소 직접 넣기</button>`;
 $('.dy').innerHTML=`<div class="stay"><span>${NAME}에서 자는 밤</span>${r?`<div class="nt2"><button data-n="-1" aria-label="하루 줄이기" ${n?'':'disabled'}>−</button><output class="num">${n===null?'미정':n+'박'}</output><button data-n="1" aria-label="하루 늘리기">+</button></div><p class="sub sm num">${r.arrive===null?'앞 도시의 박 수를 정하면 날짜가 나옵니다.':n===null?`${mdw(r.arrive)} 도착`:`${mdw(r.arrive)} ~ ${mdw(r.leave)}`}</p>`:'<p class="sub sm">전체 여행에 들어 있지 않은 도시입니다.</p><button type="button" class="btn main stay-add-trip" data-add-trip>전체 여행에 넣기</button>'}</div>
 <div class="dt2">${Y.days.map((_,i)=>{const x=dateOf(i);return `<button data-d="${i}" class="num ${i===Y.d?'on':''} ${n!==null&&i>n?'out':''}">${x===null?`${i+1}일차`:md(x)+`<small>${W[wdOf(x)]}</small>`}</button>`}).join('')}<button data-newday aria-label="하루 더하기">+</button></div>${n!==null&&Y.d>n?'<p class="bad sm">머무는 날 밖의 하루입니다.</p>':''}${dt===null?`<div class="wd" role="group" aria-label="요일">${W.map((x,i)=>`<button data-wd="${i}" class="${i===d.wd?'on':''}">${x}</button>`).join('')}</div>`:''}<div class="base"><i></i>${baseHtml}</div><div class="st-ls" style="margin-top:10px">${rows||'<p class="sub" style="padding:16px 0">장소 목록에서 + 를 누르면 여기에 순서대로 들어갑니다.</p>'}</div>${back}${L0.length?`<div class="sum num"><b>${L0.length}곳 · 직선 합계 ${dist(sum)}</b><p class="sub sm">입장료와 식당 ${won(spend)}${pass?' + 앙코르 입장권':''}. 실제 길은 직선보다 깁니다.</p></div>`:''}${Y.days.length>1&&!L0.length&&(n===null||Y.days.length>n+1)?`<button class="btn" data-delday style="margin-top:12px">이 하루 지우기</button>`:''}
 <div class="sum"><p class="num"><b class="big">${n?`${NAME} 약 ${won(k.sum)}`:`하루 약 ${won(k.perDay)}`}</b></p>${n?costRows(k,CITY):'<p class="sub sm">자는 밤을 정하면 이 도시에서 쓸 돈이 나옵니다.</p>'}</div>`;
 const bSel=$('.base select');if(bSel)bSel.onchange=e=>{Y.base=e.target.value;syncStays();save();plan();side();drawPins();fitDay()};
 const onDay=$('.dy .dt2 .on');if(onDay&&phone())onDay.scrollIntoView({inline:'center',block:'nearest'})}
/* Pointer Events 드래그 정렬 (내 하루) */
let stDrag=null;
function syncStInPlace(){
 const ls=$('.dy .st-ls');if(!ls)return;
 [...ls.children].forEach((w,i)=>{
  w.dataset.i=String(i);
  const r=w.querySelector('.st1');if(r)r.dataset.i=String(i);
  const h=w.querySelector('.st-h');if(h)h.dataset.stH=String(i);
  const num=w.querySelector('.st1>i');if(num)num.textContent=String(i+1);
  const mv=w.querySelector('[data-mv]');if(mv){mv.dataset.mv=String(i);mv.disabled=i===0}
 });
}
function stepStDrag(clientY){
 if(!stDrag)return;
 const ls=$('.dy .st-ls');if(!ls)return;
 const a=day().ids;
 let changed=false;
 while(stDrag.idx>0){
  const prevRow=ls.children[stDrag.idx-1];
  const r=prevRow.getBoundingClientRect();
  if(clientY<r.top+r.height/2){
   [a[stDrag.idx-1],a[stDrag.idx]]=[a[stDrag.idx],a[stDrag.idx-1]];
   ls.insertBefore(prevRow,stDrag.rowEl.nextSibling);
   stDrag.idx--;changed=true;
  }else break;
 }
 while(stDrag.idx<ls.children.length-1){
  const nextRow=ls.children[stDrag.idx+1];
  const r=nextRow.getBoundingClientRect();
  if(clientY>r.top+r.height/2){
   [a[stDrag.idx+1],a[stDrag.idx]]=[a[stDrag.idx],a[stDrag.idx+1]];
   ls.insertBefore(nextRow,stDrag.rowEl);
   stDrag.idx++;changed=true;
  }else break;
 }
 if(changed){save();syncStInPlace();drawPins()}
}
function stopStDrag(){
 if(!stDrag)return;
 if(stDrag.timer)clearInterval(stDrag.timer);
 stDrag.rowEl?.classList.remove('dragging');
 stDrag=null;
 refresh();
 window.TripSync?.flushRedraw?.();
}
function bindDayDrag(){
 const dy=$('.dy');if(!dy)return;
 dy.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.st-h');if(!h)return;
  e.preventDefault();
  const rowEl=h.closest('.st-w');if(!rowEl)return;
  const idx=+h.dataset.stH;
  try{h.setPointerCapture(e.pointerId)}catch{}
  rowEl.classList.add('dragging');
  stDrag={idx,pid:e.pointerId,y:e.clientY,rowEl,timer:null};
  stDrag.timer=setInterval(()=>{
   if(!stDrag)return;
   const r=dy.getBoundingClientRect();
   let scrolled=false;
   if(stDrag.y<r.top+48){dy.scrollTop-=10;scrolled=true}
   else if(stDrag.y>r.bottom-48){dy.scrollTop+=10;scrolled=true}
   if(scrolled)stepStDrag(stDrag.y);
  },30);
 });
 dy.addEventListener('pointermove',e=>{
  if(!stDrag||e.pointerId!==stDrag.pid)return;
  stDrag.y=e.clientY;stepStDrag(e.clientY);
 });
 dy.addEventListener('pointerup',e=>{if(stDrag&&e.pointerId===stDrag.pid)stopStDrag()});
 dy.addEventListener('pointercancel',e=>{if(stDrag&&e.pointerId===stDrag.pid)stopStDrag()});
 dy.addEventListener('lostpointercapture',e=>{if(stDrag&&e.pointerId===stDrag.pid)stopStDrag()});
}
function drawNearPins(){
 U.near.clearLayers();
 const put=[],dotBoxes=[];
 const z=U.m.getZoom();
 if(!U.on.has('near')||z>11||!NEAR_CITIES.length)return {put,dotBoxes};
 const B=U.m.getBounds().pad(.15),isPh=phone();
 const ov=(a,b)=>Math.abs(a[0]-b[0])<(a[2]+b[2])/2&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2;
 for(const c of NEAR_CITIES){
  if(!B.contains([c.lat,c.lng]))continue;
  const q=U.m.latLngToContainerPoint([c.lat,c.lng]);
  const hot=U.selCity===c.id;
  const lbl=`${c.name} · ${Math.round(c.distKm)}km`;
  const nw=Math.min(150,lbl.length*10.5+14);
  const phBox=[q.x,q.y,Math.max(40,nw),60];
  const nmBox=[q.x+nw/2+6,q.y,nw,22];
  dotBoxes.push([q.x,q.y,14,14]);
  let mk;
  if(c.photos?.[0]&&(hot||!put.some(b=>ov(b,phBox)))){
   put.push(phBox);
   mk=L.marker([c.lat,c.lng],{title:lbl,alt:lbl,zIndexOffset:hot?1800:350,icon:L.divIcon({className:'mi',iconSize:[Math.max(40,nw),60],html:`<div class="nc-pin${hot?' hot':''}"><span><img src="${c.photos[0]}" alt=""></span></div><div class="nc-nm num">${esc(lbl)}</div>`})}).addTo(U.near);
  }else if(hot||!put.some(b=>ov(b,nmBox))){
   put.push([q.x,q.y,14,14],nmBox);
   mk=L.marker([c.lat,c.lng],{title:lbl,alt:lbl,zIndexOffset:hot?1800:320,icon:L.divIcon({className:`cdm nc-dot${hot?' hot':''}`,iconSize:[isPh?32:12,isPh?32:12],html:`<i class="${c.data?'ok':''}"></i><span class="num">${esc(lbl)}</span>`})}).addTo(U.near);
  }else{
   put.push([q.x,q.y,14,14]);
   mk=L.marker([c.lat,c.lng],{title:lbl,alt:lbl,zIndexOffset:300,icon:L.divIcon({className:'cdm nc-dot',iconSize:[isPh?32:12,isPh?32:12],html:`<i class="${c.data?'ok':''}"></i>`})}).addTo(U.near);
  }
  mk.on('click',()=>openCityCard(c.id));
 }
 return {put,dotBoxes};
}
function drawPins(){if(!U)return;const {m}=U;window.TransitMap?.drawRail?.(m,U.rail);window.TransitMap?.drawMetro?.(m,U.metro,CITY);if(pickingStay){U.g.clearLayers();U.near.clearLayers();U.stops.clearLayers();return}const ids=day().ids,sel=U.sel&&by[U.sel];U.ln.clearLayers();const path=[by[Y.base],...ids.map(i=>by[i]),by[Y.base]].filter(Boolean);if(ids.length&&path.length>1){const ll=path.map(p=>[p.lat,p.lng]);L.polyline(ll,{color:'#fff',weight:7,opacity:.85,interactive:false}).addTo(U.ln);L.polyline(ll,{color:'#0b6e4f',weight:4,dashArray:'2 9',interactive:false}).addTo(U.ln)}
 const nearPlaced=drawNearPins();
 if(m.getZoom()<=13)window.TransitMap?.drawStops?.(m,U.stops,window.TRANSIT?.stops,{excludeCity:CITY,put:nearPlaced.put,dotBoxes:nearPlaced.dotBoxes,showBusMinZoom:7,nameMinZoom:11});
 else U.stops.clearLayers();
 const ks=[U.k,...COLS.filter(k=>k!==U.k)].filter(k=>k!=='near'&&U.on.has(k)),pool=ks.flatMap(k=>k==='see'&&U.seeKind?LIST.see.filter(p=>p.kind===U.seeKind):LIST[k]),set=[...new Set([sel,...ids.map(i=>by[i]),by[Y.base],...pool].filter(Boolean))];U.mk=pins(m,U.g,set,{hot:U.sel,num:i=>ids.indexOf(i)+1,pick:i=>{if(getFold('useL'))setUseFold('l',false);location.hash='#map/'+i}})}
/* 찾기 */
const strip=h=>h.replace(/<[^>]+>/g,' ');const q=$('#q'),hits=$('#hits');q.oninput=()=>{const t=q.value.trim();if(!t){hits.hidden=true;return}const tf=TripLogic.foldText(t).replace(/\s+/g,''),use=!$('#use').hidden,searchable=Object.values(LIST).flat(),ps=searchable.filter(p=>TripLogic.matchesPlaceQuery(p,t,RENT_NAMES[p.id])).sort((a,b)=>(TripLogic.foldText(placeTitle(b)).replace(/\s+/g,'').includes(tf)||TripLogic.foldText(b.name).replace(/\s+/g,'').includes(tf)||TripLogic.foldText(b.local).replace(/\s+/g,'').includes(tf))-(TripLogic.foldText(placeTitle(a)).replace(/\s+/g,'').includes(tf)||TripLogic.foldText(a.name).replace(/\s+/g,'').includes(tf)||TripLogic.foldText(a.local).replace(/\s+/g,'').includes(tf))).slice(0,12),ds=ORDER.filter(k=>TripLogic.foldText(k+strip(D.info[k])).replace(/\s+/g,'').includes(tf));
 hits.innerHTML=ps.map(p=>`<div class="hit-r"><a class="it" style="text-decoration:none" href="${use||p.group==='필요한 곳'?'#map/'+p.id:`#info/l/${kindOf(p)}/${p.id}`}"><span class="im">${pic(p)}</span><span><b>${esc(placeTitle(p))}</b>${kindOf(p)==='rent'?'':localSub(p)}<span class="sub sm">${esc([p.kind,priceOf(p)].filter(Boolean).join(' · '))}</span></span></a>${planAddBtn(p)}</div>`).join('')+ds.map(k=>{const s=strip(D.info[k]).replace(/\s+/g,' '),i=TripLogic.foldText(s).indexOf(TripLogic.foldText(t));return `<a class="it" style="text-decoration:none;grid-template-columns:1fr;min-height:0" href="#info/p/${encodeURIComponent(k)}"><span><b>${TITLE[k]||k}</b><span class="sub sm">${i>=0?'…'+esc(s.slice(Math.max(0,i-18),i+46))+'…':''}</span></span></a>`}).join('')||'<p class="sub" style="padding:12px">찾은 것이 없습니다.</p>';hits.hidden=false};
q.onkeydown=e=>{if(e.key==='Escape'){q.value='';hits.hidden=true}if(e.key==='Enter')$('a',hits)?.click()};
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
 el.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-label="${editing?'숙소 고치기':'숙소 직접 넣기'}"><h2>${editing?'숙소 고치기':'숙소 직접 넣기'}</h2><form id="stay-form" novalidate><label>이름<input type="text" id="st-name" value="${esc(init.name||'')}" placeholder="예: 사이공 호스텔"></label><label>1박 값 (원)<input type="text" inputmode="numeric" id="st-krw" value="${esc(init.krw!=null?String(init.krw):'')}" placeholder="예: 15,000"></label><label>자리 (구글 지도 주소 또는 위도, 경도)<div class="pos-row"><input type="text" id="st-pos" value="${esc(posStr)}" placeholder="10.7712, 106.6981 또는 구글 지도 주소"><button type="button" class="btn" data-stay-pick>지도에서 고르기</button></div><span id="st-pos-info" class="sm sub" hidden></span></label><p class="bad sm" id="st-err" role="alert" hidden></p><div class="macts"><button type="submit" class="btn main">저장</button><button type="button" class="btn" data-stay-cancel>취소</button></div></form></div>`;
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
  }else{
   const nextHash=`#info/l/bed/${saved.id}`;
   if(location.hash===nextHash){if(cityOverlay.isActive())cityOverlay.pop();info(['info','l','bed',saved.id])}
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
 const ordHtml=idx>=0?`<div class="dm-ord"><button type="button" class="dm-it" data-dm-mv="-1" data-dm-id="${id}" ${idx===0?'disabled':''}>위로</button><button type="button" class="dm-it" data-dm-mv="1" data-dm-id="${id}" ${idx>=day().ids.length-1?'disabled':''}>아래로</button></div>`:'';
 el.innerHTML=`<div class="mbox dm-box" role="dialog" aria-modal="true" aria-label="${esc(placeTitle(p))} 날짜 고르기"><h2>${esc(placeTitle(p))}</h2>${ordHtml}<div class="dm-ls">${Y.days.map((_,i)=>`<button type="button" class="dm-it ${i===cur?'on':''}" data-dm-to="${i}" data-dm-id="${id}"><span>${esc(dayName(i))}</span>${i===cur?'<span class="sub sm">현재</span>':''}</button>`).join('')}<button type="button" class="dm-it" data-dm-to="new" data-dm-id="${id}"><span>새 날에 넣기</span></button>${cur>=0?`<button type="button" class="dm-it dm-rm" data-dm-to="-1" data-dm-id="${id}"><span>일정에서 빼기</span></button>`:''}</div><div class="macts"><button type="button" class="btn" data-dm-close>닫기</button></div></div>`;
 el.hidden=false;dayMenuOpen=true;
 cityOverlay.push('day-menu');
 el.querySelector('.dm-it:not(:disabled)')?.focus();
}
/* 누르기 */
const refresh=()=>{save();syncBtns();if(U){plan();drawPins();if(!$('#use').hidden)U.sig=Y.d+day().ids.join()}};
document.addEventListener('click',e=>{if(!e.target.closest('.find')||e.target.closest('#hits a')){hits.hidden=true;if(e.target.closest('#hits a'))q.value=''}
 const t=e.target.closest('button');if(!t)return;const d=t.dataset,inUse=!$('#use').hidden;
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
 if('mapSize'in d){setMapLarge(!mapLarge);return}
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
    if(day().ids.length<=2){if(!U.m.getBounds().contains([p.lat,p.lng]))U.m.panTo([p.lat,p.lng])}
    else if(!U.m.getBounds().contains([p.lat,p.lng]))fitDay();
   }
  }
  if(inUse&&!U.sel&&U.ord==='near'){U.scroll=$('.sd').scrollTop;side()}
  return;
 }
 if(d.fold){setUseFold(d.fold,!getFold(d.fold==='l'?'useL':'useR'));return}
 if(d.open){if(inUse&&t.closest('.tapc')&&getFold('useL'))setUseFold('l',false);if(inUse&&!U.sel)U.scroll=$('.sd').scrollTop;const nextHash=inUse||by[d.open].group==='필요한 곳'?'#map/'+d.open:`#info/l/${kindOf(by[d.open])}/${d.open}`;closeTapCard(true);cityOverlay.replaceTo(nextHash);return}
 if(d.course){const l=d.course.split(',').filter(i=>inDay(i)<0);day().ids.push(...l);refresh();toast(l.length?`${l.length}곳을 ${dayName(Y.d)}에 담았습니다`:'이미 일정에 있습니다');return}
 if(d.copy!==undefined){copyText(d.copy);return}
 if('taleTog'in d){const more=t.previousElementSibling;if(more){const exp=t.getAttribute('aria-expanded')==='true';more.hidden=exp;t.setAttribute('aria-expanded',String(!exp));t.textContent=exp?'이야기 더 읽기':'접기'}return}
 if('addTrip'in d){const getPt=c=>c==='family'?T.family:T.cities[c];const res=TripLogic.insertCityInStops(S.stops,CITY,getPt);if(res.inserted){S.stops=res.stops;S.homeLeg=null;save();plan();toast(`${NAME}${eulReul(NAME)} 전체 여행에 넣었습니다`)}return}
 if('stayAdd'in d){stayDraft=null;openStayModal({},t);return}
 if(d.stayEdit){const p=by[d.stayEdit];if(p){stayDraft={id:p.id};openStayModal(p,t)}return}
 if(d.stayDel){const id=d.stayDel,old=by[id],wasBase=Y.base===id;if(!old)return;TripLogic.deleteCustomStay(localStorage,CITY,id);if(wasBase)Y.base='';syncStays();save();toast('숙소를 지웠습니다',{ms:6000,actionLabel:'되돌리기',onAction:()=>{TripLogic.saveCustomStay(localStorage,CITY,{id:old.id,name:old.name,krw:old.krw,lat:old.lat,lng:old.lng});if(wasBase)Y.base=old.id;syncStays();save();if(!$('#use').hidden){side();plan();drawPins()}else{info(location.hash.slice(1).split('/'))}toast('숙소를 되살렸습니다')}});if(inUse){if(U.sel===id){U.sel=null;location.hash='#map'}side();plan();drawPins()}else{location.hash='#info/l/bed';info(['info','l','bed'])}return}
 if('stayPick'in d){startStayPick();return}
 if('stayPickCancel'in d){endStayPick(true);return}
 if('stayCancel'in d){closeStayModal();return}
 if(d.base){Y.base=Y.base===d.base?'':d.base;syncStays();refresh();toast(Y.base?'묵을 숙소로 정했습니다':'숙소를 비웠습니다');if(inUse){U.scroll=U.sel?U.scroll:$('.sd').scrollTop;side()}else info(location.hash.slice(1).split('/'));return}
 if(d.n){const s=TL().s;s.n=Math.max(0,(s.n??0)+ +d.n)||null;grow();refresh();return}if(d.bike){const n=TL()?.s.n||0;Y.bike=Math.max(0,Math.min(n,Math.min(Y.bike??n,n)+ +d.bike));refresh();return}
 if(d.card){S.card=d.card;save();side();drawPins();return}if(d.ly){U.on.has(d.ly)?U.on.delete(d.ly):U.on.add(d.ly);layers();drawPins();return}
 if('unsel'in d){location.hash='#map';return}
 if(d.popAdd){addCityToTrip(d.popAdd);return}
 if(d.popRm){removeCityFromTrip(d.popRm);return}
 if(d.nearCity){openCityCard(d.nearCity);return}
 if(d.k){
  const prevK=U.k;
  U.k=d.k;U.on.add(d.k);U.scroll=0;
  if(U.selCity){U.selCity=null;if(location.hash.startsWith('#map/city/'))location.hash='#map'}
  if(d.k==='near'&&prevK!=='near'){
   U.prevView={center:U.m.getCenter(),zoom:U.m.getZoom()};
   const pts=[[D.center.lat,D.center.lng],...NEAR_CITIES.slice(0,8).map(c=>[c.lat,c.lng])];
   if(pts.length>1)U.m.fitBounds(L.latLngBounds(pts).pad(.15),{maxZoom:10,animate:false});
  }else if(d.k!=='near'&&prevK==='near'&&U.prevView){
   U.m.setView(U.prevView.center,U.prevView.zoom,{animate:false});
   U.prevView=null;
  }
  layers();side();drawPins();return;
 }
 if(d.t)return setTab(d.t);
 if(d.d){closeTapCard();Y.d=+d.d;refresh();side();fitDay();return}if('newday'in d){closeTapCard();Y.days.push({wd:(Y.days.at(-1).wd+1)%7,ids:[]});Y.d=Y.days.length-1;refresh();side();return}if('delday'in d){const snap=snapshotDays();closeTapCard();Y.days.splice(Y.d,1);Y.d=Math.max(0,Y.d-1);refresh();side();toast('하루를 지웠습니다',{actionLabel:'되돌리기',ms:6000,onAction:()=>restoreDays(snap)});return}
 if(d.wd){day().wd=+d.wd;refresh();if(!U.sel){U.scroll=$('.sd').scrollTop;side()}return}
 if(d.mv){const a=day().ids,i=+d.mv;[a[i-1],a[i]]=[a[i],a[i-1]];refresh()}});
let dragI=null;document.addEventListener('dragstart',e=>{const r=e.target.closest?.('.st1');if(!r)return;dragI=+r.dataset.i;r.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragI)});
document.addEventListener('dragover',e=>{const r=e.target.closest?.('.st1');if(dragI===null||!r)return;e.preventDefault();$$('.over').forEach(x=>x.classList.remove('over'));r.classList.add('over')});
document.addEventListener('drop',e=>{const r=e.target.closest?.('.st1');if(dragI===null||!r)return;e.preventDefault();const a=day().ids,to=+r.dataset.i,[x]=a.splice(dragI,1);a.splice(to>dragI?to-1:to,0,x);dragI=null;refresh()});document.addEventListener('dragend',()=>{dragI=null;$$('.drag,.over').forEach(x=>x.classList.remove('drag','over'));window.TripSync?.flushRedraw?.()});
document.addEventListener('mouseover',e=>{if(!U)return;const c=e.target.closest('[data-hov]');const id=c?.dataset.hov;if(id===U.hov)return;U.mk[U.hov]?.getElement()?.classList.remove('hh');U.hov=id;U.mk[id]?.getElement()?.classList.add('hh')});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(dayMenuOpen){closeDayMenu();return}
  if(clusterOpen){closeTapCard();return}
  if(pickingStay){endStayPick(true);return}
  const m=$('#stay-modal');if(m&&!m.hidden){closeStayModal();return}
  if(phone()&&mapLarge){setMapLarge(false);return}
 }
});
function route(){if(pickingStay&&location.hash!=='#map')endStayPick(false);const r=location.hash.slice(1).split('/'),m=r[0]==='map';document.body.classList.toggle('use-on',m);$('#info').hidden=m;$('#use').hidden=!m;$$('.mode a').forEach(a=>a.classList.toggle('on',(a.dataset.m==='map')===m));document.title=NAME+(m?' 지도·하루':' 알아보기');if(m){document.body.dataset.p='';scrollTo(0,0);use(r[1],r[2])}else info(r)}
addEventListener('hashchange',route);route();
window.TripSync?.init?.({
 onRedraw:()=>{
  const nextY=plan0(CITY);
  if(nextY!==Y){window.TripSync.syncInPlace(Y,nextY);S.city[CITY]=Y}
  if(!Y.days[Y.d])Y.d=0;
  syncStays();syncBtns();
  if(U&&!$('#use').hidden){
   const sdS=$('.sd')?.scrollTop||0,dyS=$('.dy')?.scrollTop||0;
   side();plan();drawPins();
   if($('.sd'))$('.sd').scrollTop=sdS;
   if($('.dy'))$('.dy').scrollTop=dyS;
  }else{
   info(location.hash.slice(1).split('/'));
  }
 },
 canRedraw:()=>!stDrag&&dragI===null&&!dayMenuOpen&&!clusterOpen&&!pickingStay&&!($('#stay-modal')&&!$('#stay-modal').hidden),
});
