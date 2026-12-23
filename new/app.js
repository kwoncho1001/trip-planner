// 도시 화면: '알아보기'(이야기·장소·준비)와 '지도·하루'(값이 적힌 지도 + 일정). 주소의 # 뒤가 현재 위치라 뒤로 가기가 된다. 공통 함수는 common.js
const D=window.DATA,RAW_P=D.places,by=Object.fromEntries(RAW_P.map(p=>[p.id,p])),Y=plan0(CITY),NAME=D.city;
const KIND={'오토바이 대여':'rent','주차장':'park','ATM':'atm'},GKEY={'볼 곳':'see','먹는 곳':'eat','자는 곳':'bed'};
const GR={see:['볼 곳','볼 곳'],eat:['먹는 곳','먹는 곳'],bed:['자는 곳','자는 곳']},LAY={see:'볼 곳',eat:'먹는 곳',bed:'자는 곳',rent:'대여점',park:'주차장',atm:'ATM',etc:'역·기타'};
const of=k=>RAW_P.filter(p=>kindOf(p)===k),up=(a,b)=>(a.v??1e9)-(b.v??1e9),LIST=Object.fromEntries(Object.keys(LAY).map(k=>[k,k==='rent'?of(k).filter(p=>p.price):of(k)]));
LIST.see.sort((a,b)=>a.tier-b.tier||b.photos.length-a.photos.length);LIST.rent.sort((a,b)=>up(a,b)||!a.fee-!b.fee);LIST.park.sort((a,b)=>(b.bike==='전용')-(a.bike==='전용')||up(a,b));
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
$('#top').innerHTML=`<a class="up" href="index.html" aria-label="전체 여행으로">‹ 전체 여행</a><a class="city" href="#info">${NAME}</a><nav class="mode" aria-label="화면"><a href="#info" data-m="info">알아보기</a><a href="#map" data-m="map">지도·하루</a></nav><div class="find"><input type="search" id="q" placeholder="장소나 정보 찾기" aria-label="장소나 정보 찾기" autocomplete="off"><div id="hits" hidden></div></div>`;
const dayName=i=>{const d=dateOf(i);return d===null?`${i+1}일차`:mdw(d)};
const day=()=>Y.days[Y.d],inDay=id=>Y.days.findIndex(d=>d.ids.includes(id));
const pic=(p,i=0)=>p.photos[i]?`<img loading="lazy" src="${p.photos[i]}" alt="${esc(p.name)}" onerror="this.outerHTML='<span class=none>사진 못 불러옴</span>'">`:`<span class="none">${esc(p.kind)}</span>`;
function hours(p,wd){const d=W[wd];if((p.closed||[]).includes(d)||(p.only&&!p.only.includes(d)))return [];if(!p.hours)return null;if(p.hours==='24시간')return[[0,24]];let out=null;
 for(const part of p.hours.split(' / ')){const m=part.match(/^([월화수목금토일·]+)\s+(.*)$/);if(m&&!m[1].split('·').includes(d))continue;out=m?m[2]:part}return out?out.split(', '):null}
const hourText=(p,wd)=>{const r=hours(p,wd);return r===null?'':!r.length?W[wd]+'요일 쉼':p.hours==='24시간'?'24시간':r.join(', ')};
const fact=p=>[p.group==='자는 곳'?(p.priceNote?p.fee:'1박 '+p.fee):p.fee,p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · ');
const dayBtn=id=>{const n=inDay(id);return `<button class="btn ${n>=0?'on':'main'}" data-day="${id}">${n>=0?`${dayName(n)}에 담음`:`${dayName(Y.d)}에 담기`}</button>`};
const addBtn=id=>{const n=inDay(id);return `<button class="add ${n>=0?'on':''}" data-day="${id}" aria-label="${esc(by[id].name)} ${n>=0?'일정에서 빼기':'일정에 담기'}">${n>=0?'✓':'+'}</button>`};
const syncBtns=()=>{for(const b of $$('[data-day]')){const h=b.classList.contains('add')?addBtn(b.dataset.day):dayBtn(b.dataset.day),t=document.createElement('template');t.innerHTML=h;const n=t.content.firstChild;if(b.outerHTML!==n.outerHTML){const f=document.activeElement===b;b.replaceWith(n);if(f)n.focus({preventScroll:true})}}};
const storyOf=id=>D.stories.findIndex(s=>s.scenes.some(x=>(x.course||[]).includes(id)||[...(x.steps||[]),...(x.cols||[])].some(c=>c.img?.includes(`${CITY}-${id}/`)||(c.show||[]).some(l=>D.layers[l].pin===id))));
/* 장소 상세: 두 화면이 같이 쓴다 */
const go2=(p,q)=>`https://www.google.com/maps/dir/?api=1${q?`&origin=${q.lat},${q.lng}`:''}&destination=${p.lat},${p.lng}&travelmode=two-wheeler`;
const viewCtx=()=>({cityName:NAME,cur:CUR,unit:UNIT,by,rents:LIST.rent,parkingUsual:D.parkingUsual||null,card:S.card});
const priceOf=p=>TripLogic.priceText(p,viewCtx());
const inWon=p=>p.v&&!['bed','park'].includes(kindOf(p))?`<small>${won(p.v)}</small>`:'';
const rating=p=>[p.trip?.rating&&`Trip.com ${p.trip.rating}`,p.rating&&(kindOf(p)==='bed'?`Hostelworld ${p.rating}`:`구글 ${p.rating}`)].filter(Boolean);
const nearest=(p,k,n,ok=()=>true)=>LIST[k].filter(q=>q!==p&&ok(q)).map(q=>[km(p,q),q]).sort((a,b)=>a[0]-b[0]).slice(0,n);
function detail(p,inMap){
 const v=TripLogic.placeView(p,viewCtx()),K=v.kind,st=storyOf(p.id),plan=['see','eat','bed'].includes(K),web=p.web&&K!=='bed'?`<a class="btn" target="_blank" rel="noopener" href="${esc(p.web)}">홈페이지</a>`:'';
 const book=K==='bed'?`${p.trip?`<a class="btn main" target="_blank" rel="noopener" href="${esc(p.trip.web)}">Trip.com에서 예약</a>`:''}${p.web?`<a class="btn ${p.trip?'':'main'}" target="_blank" rel="noopener" href="${esc(p.web)}">Hostelworld에서 예약</a>`:''}`:'';
 const kvHtml=v.rows.map(r=>{
  let body='';
  if(r.facts)body=r.facts.map(x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')).join('<br>');
  else if(r.near)body=r.near.map(n=>`<button class="ln" data-open="${n.id}">${esc(n.name)}</button> ${n.m}m${n.fee?`, ${esc(n.fee)}`:''}`).join('<br>');
  else if(r.multiline)body=r.value.split('\n').map(esc).join('<br>');
  else body=esc(r.value);
  return `<div><span>${esc(r.label)}</span><span>${body}</span></div>`;
 }).join('');
 return `${p.photos.length||plan?`<div class="strip" ${p.photos.length?'':'style="--sh:72px"'}>${p.photos.length?p.photos.map((_,i)=>pic(p,i)).join(''):pic(p)}</div>`:''}<div class="pd"><p class="sub sm">${esc(v.sub)}</p><h1>${esc(v.title)}</h1>${v.local?`<p class="local sub sm"><span>${esc(v.local)}</span><button type="button" class="cp" data-copy="${esc(v.local)}">복사</button></p>`:''}
 <p class="pr num">${v.price?`<b>${esc(v.price)} ${v.priceWon?`<small>${esc(v.priceWon)}</small>`:''}</b>`:''}${v.rating.map(r=>`<span>${esc(r)}</span>`).join('')}</p>${v.award?`<p class="aw">${esc(v.award)}</p>`:''}${v.why?`<p class="why">${esc(v.why)}</p>`:''}${v.tale.length?`<div class="tale">${v.tale.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:''}${v.look.length?`<h2 class="h3">볼 것</h2><ul class="look">${v.look.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${v.text?`<p class="t2">${esc(v.text)}</p>`:''}
 <div class="acts">${book}${K==='bed'?`<button class="btn ${Y.base===p.id?'on':''}" data-base="${p.id}">${Y.base===p.id?'여기서 묵음':'여기서 묵기'}</button>`:plan?dayBtn(p.id):''}${p.custom?`<button type="button" class="btn" data-stay-edit="${p.id}">고치기</button><button type="button" class="btn" data-stay-del="${p.id}">지우기</button>`:''}${inMap?`<a class="btn" target="_blank" rel="noopener" href="${go2(p)}">길 찾기</a>`:`<a class="btn" href="#map/${p.id}">지도에서 보기</a>`}${web}${p.phone?`<a class="btn" href="tel:${esc(p.phone.replace(/[^+\d]/g,''))}">전화</a>`:''}${st>=0?`<a class="btn" href="#info/s/${st}">이야기 읽기</a>`:''}</div>
 ${v.menu.length?`<h2 class="h3">메뉴와 값</h2><table class="mn num">${v.menu.map(m=>`<tr><td>${esc(m.name)}</td><td>${esc(m.local)}</td><td class="sub">${esc(m.won)}</td></tr>`).join('')}</table>`:''}
 ${p.rooms?.length?`<h2 class="h3">방과 값</h2><table class="mn num">${p.rooms.map(r=>`<tr><td>${esc(r.room)}</td><td>${r.beds}인</td><td><b>${r.krw.toLocaleString()}원</b></td></tr>`).join('')}</table><p class="sub sm">1명이 ${p.priceFor}에 묵는 1박 값입니다. 날짜에 따라 바뀌니 예약 화면에서 다시 확인합니다.</p>`:p.priceNote?`<p class="sub sm">날짜를 정하지 않은 최저가입니다. 방 종류와 날짜별 값은 예약 화면에서 확인합니다.</p>`:''}
 ${kvHtml?`<div class="kv">${kvHtml}</div>`:''}
 ${v.reviews.length?`<h2 class="h3">다녀온 사람들</h2><div class="rv">${v.reviews.map(r=>`<p>${esc(r.say)} <span class="sub sm num">${r.stars?'★'+r.stars+' ':''}${r.when}</span></p>`).join('')}</div>`:''}${p.src?.length?`<p class="sm sub sr">값과 설명의 출처: ${p.src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.',''))}</a>`).join(', ')}</p>`:''}</div>`}
/* 지도 공통 */
let figMaps=[];
const photoPin=(p,s)=>L.divIcon({className:'',iconSize:[s,s],html:`<div class="mk ${kindOf(p)}">${p.photos.length?`<span>${pic(p)}</span>`:''}</div>`});
// 이름표: 사진 핀 + 이름 → 사진 핀 → 점, 값 이름표 → 점. 겹치면 뒤의 것부터 줄인다
const tip=(p,withLink)=>{const title=kindOf(p)==='atm'&&p.atm?.bank||p.name;const why=p.why||p.dish||'';const meta=[priceOf(p),rating(p)[0],p.hours&&p.hours.split(' / ')[0]].filter(Boolean).join(' · ');return `${p.photos[0]?`<img src="${p.photos[0]}" alt="">`:''}<div class="tip-b"><b>${esc(title)}</b>${localSub(p,title)}<span class="tip-k sub">${esc(p.kind||'')}</span>${why?`<p class="tip-w">${esc(why)}</p>`:''}${meta?`<span class="tip-m num">${esc(meta)}</span>`:''}${withLink?`<button type="button" class="btn main tip-go" data-open="${p.id}">자세히 보기</button>`:''}</div>`};
const HOV=matchMedia('(hover:hover)').matches;
function pins(m,g,items,o){g.clearLayers();const put=[],r={},z=m.getZoom(),B=m.getBounds().pad(.15);
 for(const p of items){if(!B.contains([p.lat,p.lng]))continue;const K=kindOf(p),n=o.num?.(p.id)||0,hot=o.hot===p.id,q=m.latLngToContainerPoint([p.lat,p.lng]),t=tagOf(p),ph=K==='see'&&p.photos.length||(n||hot)&&p.photos.length,nmw=Math.min(150,p.name.split('(')[0].length*13+8),s=hot?56:n?46:42,c=[];
  if(ph){if(z>=15||hot||n)c.push(['ph nm',Math.max(s,nmw),s+20]);c.push(['ph',s,s])}else if(K==='see')c.push(['tx',nmw,24]);if(t&&!ph)c.push(['pl',t.length*8.5+22,24]);c.push(['dt',n?26:13,n?26:13]);
  const f=c.find(([,w,h],i)=>i===c.length-1||hot||!put.some(([x,y,a,b])=>Math.abs(x-q.x)<(a+w)/2-2&&Math.abs(y-q.y)<(b+h)/2-2));put.push([q.x,q.y,f[1],f[2]]);
  const [cl,w,h]=f,num=n?`<em>${n}</em>`:'',html=cl[0]==='p'&&cl[1]==='h'?`<div class="mk ${K} ${n?'day':''} ${hot?'hot':''}" style="width:${s}px;height:${s}px;margin:0 auto"><span>${pic(p)}</span>${num}</div>${cl==='ph nm'?`<div class="nmx">${esc(p.name.split('(')[0])}</div>`:''}`:cl==='pl'?`<div class="pl1 ${K} ${hot?'hot':''}">${esc(t)}${num}</div>`:cl==='tx'?`<div class="pl1 ${K} ${hot?'hot':''}">${esc(p.name.split('(')[0])}${num}</div>`:`<div class="mk ${K} ${n?'day':''} ${hot?'hot':''}">${num}</div>`;
  const k=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'mi',iconSize:[w,h],html}),zIndexOffset:hot?2000:n?1000:cl==='dt'?0:500,title:HOV?'':p.name,alt:p.name}).addTo(g);
  if(HOV){k.on('click',()=>o.pick(p.id));k.bindTooltip(tip(p,false),{direction:'top',offset:[0,-h/2],className:'tip',opacity:1})}
  else{k.bindPopup(tip(p,true),{maxWidth:240,className:'cp-wrap tip-pop'})}
  r[p.id]=k}return r}
function areaMap(el,l){el.innerHTML='<div class="map"></div>';const m=L.map(el.firstChild,{zoomControl:false,dragging:!phone()});m.attributionControl.setPrefix('');L.control.zoom({position:'topright',zoomInTitle:'확대',zoomOutTitle:'축소'}).addTo(m);const g=L.layerGroup().addTo(m);m.fitBounds(L.latLngBounds(l.map(p=>[p.lat,p.lng])).pad(.12),{maxZoom:16});tiles(m);const dr=()=>pins(m,g,l,{pick:i=>location.hash='#info/l/'+kindOf(by[i])+'/'+i});dr();m.on('moveend',dr);figMaps.push(()=>m.remove())}
/* 알아보기 */
const ORDER=['도착과 출발','오토바이로 다녀도 되나','오토바이를 두고 갈 때','돈','음식','시기','안전·법·예절','앱','근교'].filter(k=>D.info[k]);
const TITLE={'오토바이로 다녀도 되나':'오토바이','오토바이를 두고 갈 때':'대중교통'};
function rail(cur){const a=(h,t,n='',c='')=>`<a href="#info${h}" class="${c} ${cur===h?'on':''}"><span>${t}</span>${n!==''?`<i class="num">${n}</i>`:''}</a>`;
 return `<nav class="rail" aria-label="알아보기 목차">${a('','표지')}${D.stories.length?'<h3>이야기</h3>':''}${D.stories.map((s,i)=>a('/s/'+i,s.q,'','q')).join('')}<h3>장소</h3>${D.areas.length?a('/a/0','동네',D.areas.length):''}${Object.entries(GR).map(([k,[t]])=>a('/l/'+k,t,LIST[k].length)).join('')}${a('/p','준비')}</nav>`}
const pc=p=>`<div class="pc"><a class="im" href="#info/l/${kindOf(p)}/${p.id}" aria-label="${esc(p.name)}">${pic(p)}</a><a style="text-decoration:none" href="#info/l/${kindOf(p)}/${p.id}"><b>${esc(p.name)}</b>${localSub(p)}<span class="sub sm num">${esc(fact(p)||p.kind)}</span><p class="w">${esc(p.why||p.dish||'')}</p></a></div>`;
const tabs=cur=>`<nav class="tabs" aria-label="동네">${D.areas.map((a,i)=>{const c=RAW_P.filter(p=>p.area===a&&p.photos.length),b=c.find(p=>p.group==='볼 곳')||c[0];return `<a href="#info/a/${i}" class="${i===cur?'on':''}" ${i===cur?'aria-current="true"':''}>${b?pic(b):a.startsWith('씰롬')?'<img src="photos/bangkok-media/silom-1967.jpg" alt="1967년 씰롬 거리">':''}<b>${a}</b></a>`}).join('')}</nav>`;
function area(i){const a=D.areas[i],l=allVisiblePlaces().filter(p=>p.area===a&&p.group!=='필요한 곳'),desc=[...new DOMParser().parseFromString(D.info['동네'],'text/html').querySelectorAll('li')].map(x=>x.textContent).find(t=>t.startsWith(a.slice(0,2))||t.startsWith('톤부리')&&a.includes('톤부리'))?.replace(/^[^:]+:\s*/,''),c=k=>LIST[k].filter(q=>l.some(p=>km(q,p)<1)).length;
 return {html:`<div class="wrap">${tabs(i)}<section class="ar"><div class="tx"><h1>${a}</h1>${desc?`<p>${esc(desc)}</p>`:''}<p class="sub" style="font-size:16px">이 동네 장소에서 직선 1km 안: ${[['오토바이 대여점','rent'],['주차장','park'],['ATM','atm']].map(([n,k])=>`${n} ${c(k)?c(k)+'곳':'못 찾음'}`).join(' · ')}</p></div><div class="fg am"></div></section>${Object.values(GR).map(([g])=>{const x=l.filter(p=>p.group===g);return x.length?`<h2 class="h2">${g}</h2><div class="pl">${x.map(pc).join('')}</div>`:''}).join('')}</div>`,l}}
// 준비는 한 쪽에 이어 붙인다. 음식처럼 '- [[장소]] **이름** — 설명' 꼴의 목록은 사진 카드로 바꾼다
function prep(){const box=document.createElement('div');return `<div class="wrap doc"><h1>준비</h1>${D.info['한눈에']?`<div class="gl">${D.info['한눈에']}</div>`:''}<nav class="pn" aria-label="준비 항목">${ORDER.map((k,i)=>`<button data-p="${i}">${TITLE[k]||k}</button>`).join('')}</nav>${ORDER.map((k,i)=>{box.innerHTML=D.info[k];for(const t of $$('table',box)){const h=$$('th',t).map(x=>x.textContent);for(const tr of $$('tr',t))$$('td',tr).forEach((d,n)=>{if(n)d.dataset.l=h[n]||''})}for(const li of $$('li',box)){const b=li.firstElementChild;if(!b?.matches('.ln')||li.firstChild!==b||b.nextElementSibling?.tagName!=='B')continue;const p=by[b.dataset.open];b.remove();li.className='fc';li.innerHTML=`<a href="#info/l/${kindOf(p)}/${p.id}"><span class="im">${pic(p)}</span><span>${li.innerHTML.replace(' — ','<br>')}</span><em>${esc(p.name)}${p.fee?' · '+esc(p.fee):''}</em></a>`;li.parentNode.classList.add('fcs')}return `<section class="ps" id="p-${i}"><h2>${TITLE[k]||k}</h2>${box.innerHTML}</section>`}).join('')}</div>`}
function info(r){figMaps.forEach(f=>f());figMaps=[];const [,t,k,id]=r,el=$('#info');let cur='',h,after;
 document.body.dataset.p=t||'';if(t==='s'){cur='/s/'+k;h=story(+k);after=()=>runStory(el,+k)}else if(t==='a'){cur='/a/0';const x=area(+k);h=x.html;after=()=>areaMap($('.am',el),x.l)}
 else if(t==='l'){cur='/l/'+k;const sel=by[id]&&TripLogic.isVisibleStay(by[id],Y.base)?by[id]:LIST[k][0];
  if(!sel){h=`<div class="wrap">${k==='bed'?bedNotice():'<p class="sub">장소가 없습니다.</p>'}</div>`}
  else{const old=$('.dr',el);if(old?.dataset.k===k){old.dataset.v=id?2:1;$$('.it',old).forEach(b=>b.classList.toggle('on',b.dataset.id===sel.id));$('.dt',old).innerHTML=`<a class="back bk" style="text-decoration:none" href="#info/l/${k}">‹ 목록</a>`+detail(sel);if(id||phone())scrollTo(0,0);return}
   h=`<div class="dr" data-k="${k}" data-v="${id?2:1}"><div class="ls">${k==='bed'?bedNotice():''}${LIST[k].map(p=>`<a class="it ${p===sel?'on':''}" data-id="${p.id}" style="text-decoration:none" href="#info/l/${k}/${p.id}"><span class="im">${pic(p)}</span><span><b>${esc(p.name)}</b>${localSub(p)}<span class="sub sm num">${esc(fact(p)||p.area||p.kind)}</span></span></a>`).join('')}</div><div class="dt"><a class="back bk" style="text-decoration:none" href="#info/l/${k}">‹ 목록</a>${detail(sel)}</div></div>`;after=()=>{const o=$('.it.on',el),l=$('.ls',el);if(o&&!phone())l.scrollTop=o.offsetTop-l.clientHeight/3}}}
 else if(t==='p'){cur='/p';h=prep();after=()=>{const go=x=>{const e=document.getElementById('p-'+x);if(e)scrollTo(0,e.getBoundingClientRect().top+scrollY-($('.pn',el).offsetHeight+$('#top').offsetHeight+(phone()?$('.rail',el).offsetHeight:0)+16))};
   el.querySelector('.pn').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.p)};const on=()=>{const l=$$('.ps',el),c=innerHeight+scrollY>=document.documentElement.scrollHeight-4?l.at(-1):l.filter(x=>x.getBoundingClientRect().top<innerHeight*.4).at(-1)||l[0];if(c.id===on.c)return;on.c=c.id;$$('.pn button',el).forEach(b=>{const y='p-'+b.dataset.p===c.id;b.classList.toggle('on',y);if(y)b.parentNode.scrollLeft=b.offsetLeft-60})};addEventListener('scroll',on,{passive:true});figMaps.push(()=>removeEventListener('scroll',on));on();if(k)go(ORDER.indexOf(decodeURIComponent(k)))}}
 else h=`<div class="cv"><img src="${D.stories[0]?.cover||D.cover}" alt="${NAME}"><h1>${NAME}</h1></div><div class="wrap">${D.stories.length?`<div class="qs">${D.stories.map((s,i)=>`<a href="#info/s/${i}"><img src="${i||!by['grand-palace']?s.cover:by['grand-palace'].photos[0]}" alt=""><b>${s.q}</b></a>`).join('')}</div>`:''}${D.areas.length?`<h2 class="h2">동네</h2>${tabs(-1)}`:''}<h2 class="h2">여기에만 있는 곳</h2><div class="pl">${LIST.see.filter(p=>p.tier===1).map(pc).join('')}</div></div>`;
 el.innerHTML=rail(cur)+`<div class="page">${h}</div>`;scrollTo(0,0);const on=$('.rail .on',el),rl=$('.rail',el);if(on&&phone())rl.scrollLeft=on.offsetLeft-60;after?.()}
/* 지도·하루 */
let U=null;const COLS=['see','eat','bed','rent','park','atm','etc'].filter(k=>k==='bed'||LIST[k].length);
function use(id){const el=$('#use');if(!U){grow();el.innerHTML=`<aside class="sd" aria-label="장소"></aside><div class="mw"><div class="mp map"></div><div class="ly" role="group" aria-label="지도에 보일 것"></div><button type="button" class="pane-tog l" data-fold="l"></button><button type="button" class="pane-tog r" data-fold="r"></button></div><div class="pt seg"><button data-t="p">장소</button><button data-t="d">내 하루</button></div><section class="dy" aria-label="내 하루"></section>`;el.dataset.t='p';
  const m=L.map($('.mp',el),{zoomControl:false}).setView([D.center.lat,D.center.lng],14);m.attributionControl.setPrefix('');tiles(m);L.control.zoom({position:'bottomright'}).addTo(m);addMapToggle(m,$('.mw',el));
  U={m,g:L.layerGroup().addTo(m),ln:L.layerGroup().addTo(m),k:'see',on:new Set(['see','eat','bed']),ord:'',sel:null,scroll:0,mk:{}};m.on('moveend',drawPins);new ResizeObserver(()=>m.invalidateSize()).observe($('.mp',el));applyUseFold();if(day().ids.length)fitDay();setTab('p')}
 U.sel=by[id]?id:null;if(U.sel){U.k=kindOf(by[id]);U.on.add(U.k)}layers();side();plan();U.m.invalidateSize();const sig=Y.d+day().ids.join();if(!U.sel&&U.sig!==undefined&&U.sig!==sig)fitDay();U.sig=sig;if(U.sel){if(phone())setTab('p');U.m.setView([by[id].lat,by[id].lng],Math.max(15,U.m.getZoom()),{animate:false})}drawPins()}
function applyUseFold(){const el=$('#use'),fl=getFold('useL'),fr=getFold('useR');el.classList.toggle('fold-l',fl);el.classList.toggle('fold-r',fr);const bl=$('[data-fold="l"]',el),br=$('[data-fold="r"]',el);if(bl){bl.textContent=fl?'›':'‹';bl.setAttribute('aria-label',fl?'장소 목록 펼치기':'장소 목록 접기');bl.setAttribute('aria-expanded',String(!fl))}if(br){br.textContent=fr?'‹':'›';br.setAttribute('aria-label',fr?'내 하루 펼치기':'내 하루 접기');br.setAttribute('aria-expanded',String(!fr))}U?.m.invalidateSize()}
function setUseFold(side,v){setFold(side==='l'?'useL':'useR',v);applyUseFold()}
const setTab=t=>{$('#use').dataset.t=t;$$('.pt button').forEach(b=>b.classList.toggle('on',b.dataset.t===t))};
const layers=()=>$('.ly').innerHTML=COLS.map(k=>`<button data-ly="${k}" class="${k} ${U.on.has(k)?'on':''}" aria-pressed="${U.on.has(k)}"><i></i>${LAY[k]}</button>`).join('');
const fitDay=()=>{const l=[...day().ids,Y.base].filter(i=>by[i]).map(i=>[by[i].lat,by[i].lng]);if(l.length)U.m.fitBounds(L.latLngBounds(l).pad(.22),{maxZoom:16,animate:false})};
const anchor=()=>by[day().ids.at(-1)]||by[Y.base];
const ORD={see:['tier','near','rate','price'],eat:['price','near','rate'],bed:['price','near','rate'],rent:['price','near','rate'],park:['known','near','price'],atm:['near','price'],etc:['near']},ON={tier:'중요한 순',known:'값 아는 곳부터, 가까운 순',price:'싼 순',rate:'평점 높은 순'};
function sorted(k,o,a){const v=p=>k==='atm'?atmFee(p)??1e9:p.v??1e9,d=p=>km(a,p);return [...LIST[k]].sort((x,y)=>o==='near'?d(x)-d(y):o==='known'?!x.fee-!y.fee||(x.bike==='안 받음')-(y.bike==='안 받음')||d(x)-d(y):o==='rate'?score(y)-score(x):o==='price'?v(x)-v(y)||!x.fee-!y.fee||d(x)-d(y):0)}
function side(){const s=$('.sd');if(U.sel){s.innerHTML=`<button class="back" data-unsel>‹ 목록</button>`+detail(by[U.sel],true);s.scrollTop=0;return}
 const k=U.k,a=anchor(),c=U.m.getCenter(),from=a||{lat:c.lat,lng:c.lng},o=ORD[k].includes(U.ord)?U.ord:ORD[k][0],l=sorted(k,o,from),some=l.filter(p=>priceOf(p)&&!/미확인/.test(priceOf(p))).length;
 const head=`<div class="hd"><div class="tb7">${COLS.map(x=>`<button data-k="${x}" class="${k===x?'on':''}">${LAY[x]}<small class="num">${LIST[x].length}</small></button>`).join('')}</div><div class="ord"><span class="sub num">${['rent','park','atm'].includes(k)?`${l.length}곳 가운데 값 확인 ${some}곳`:`${l.length}곳`}</span><select aria-label="정렬">${ORD[k].map(x=>`<option value="${x}" ${x===o?'selected':''}>${x==='near'?`${a?esc(a.name.split('(')[0]):'지도 가운데'}에서 가까운 순`:ON[x]}</option>`).join('')}</select></div>${k==='atm'&&LIST.atm.some(p=>p.atm?.visa)?`<div class="ord"><span class="sub">카드에 적힌 상표</span><span class="seg cdx"><button data-card="master" class="${S.card==='master'?'on':''}">마스터카드</button><button data-card="visa" class="${S.card==='visa'?'on':''}">비자</button></span></div>`:''}</div>`;
 const row=p=>{const d=dist(km(from,p)),shut=hours(p,wd(Y.d))?.length===0;if(['see','eat','bed'].includes(k))return `<div class="cd" data-hov="${p.id}"><button class="im" data-open="${p.id}" aria-label="${esc(p.name)} 자세히">${pic(p)}</button><button class="bd" data-open="${p.id}"><b>${esc(p.name)}</b>${localSub(p)}${priceOf(p)?`<span class="px num">${esc(priceOf(p))} ${inWon(p)}</span>`:''}<span class="sm num sub">${k==='bed'?esc([p.custom?'직접 넣은 숙소':p.rooms?.[0]?.room||(p.priceNote?'날짜 없는 최저가':''),rating(p)[0]].filter(Boolean).join(' · ')):`${shut?'<b class="bad">'+esc(hourText(p,wd(Y.d)))+'</b>':esc(hourText(p,wd(Y.d)))}`}</span><span class="w sub">${k==='bed'?esc([p.area,d,p.parking?.state==='확인'?'오토바이 주차 됨':''].filter(Boolean).join(' · ')):k==='eat'?esc(p.menu?p.menu.slice(0,2).map(m=>`${m.name} ${fmtPrice(m.price)}${CUR}`).join(', '):p.dish):esc(p.why)}</span>${k==='eat'&&p.award?`<span class="aw">${esc(p.award)}</span>`:''}</button>${k==='bed'?`<button class="add ${Y.base===p.id?'on':''}" data-base="${p.id}" aria-label="${esc(p.name)}에서 묵기">${Y.base===p.id?'✓':'+'}</button>`:addBtn(p.id)}</div>`;
  const title=k==='atm'&&p.atm?.bank||p.name;
  const sub=k==='rent'?[p.deposit&&'보증금 '+p.deposit,p.minAge&&p.minAge+'세부터',rating(p)[0]]:k==='park'?[{'전용':'오토바이 전용','받음':'오토바이 받음','안 받음':'오토바이 안 받음'}[p.bike],p.facts?.[0]]:k==='atm'?[p.atm?.note]:[p.kind,p.hours];
  return `<div class="cd np" data-hov="${p.id}"><button data-open="${p.id}"><b>${esc(title)}</b>${localSub(p,title)}${priceOf(p)?`<span class="px num">${esc(priceOf(p))} ${k==='rent'?inWon(p):''}</span>`:''}<span class="sub sm num">${sub.filter(Boolean).map(esc).join(' · ')}</span></button><span class="sm sub num">${d}</span></div>`};
 s.innerHTML=head+(k==='bed'?bedNotice():'')+l.map(row).join('');s.scrollTop=U.scroll;$('.ord select',s).onchange=e=>{U.ord=e.target.value;U.scroll=0;side()}}
function plan(){const d=day(),w=wd(Y.d),L0=d.ids.map(i=>by[i]),b=by[Y.base],r=TL(),dt=dateOf(Y.d);let sum=0,prev=b;const leg=(x,y)=>{const k=km(x,y);sum+=k;return `<div class="gap num">직선 ${dist(k)} · <a target="_blank" rel="noopener" href="${go2(y,x)}">길 보기</a></div>`};
 const rows=L0.map((p,i)=>{const g=prev?leg(prev,p):'';prev=p;const bad=hours(p,w)?.length===0;return `${g}<div class="st1" draggable="true" data-i="${i}"><i>${i+1}</i><button class="im" data-open="${p.id}" aria-label="${esc(p.name)} 자세히">${pic(p)}</button><button data-open="${p.id}"><b>${esc(p.name)}</b><span class="sm num ${bad?'bad':'sub'}">${esc([hourText(p,w),p.fee].filter(Boolean).join(' · '))}</span></button><span class="mv"><button data-mv="${i}" aria-label="위로" ${i?'':'disabled'}>↑</button><button data-day="${p.id}" data-x aria-label="빼기">✕</button></span></div>`}).join('');
 const back=b&&L0.length?leg(prev,b)+'<p class="sm sub" style="padding-left:36px">숙소로 돌아옴</p>':'',n=r?.s.n??null,k=cost(CITY,n),spend=L0.reduce((a,p)=>a+(p.v||0),0),pass=L0.some(p=>p.pass);
 $('.dy').innerHTML=`<div class="stay"><span>${NAME}에서 자는 밤</span>${r?`<div class="nt2"><button data-n="-1" aria-label="하루 줄이기" ${n?'':'disabled'}>−</button><output class="num">${n===null?'미정':n+'박'}</output><button data-n="1" aria-label="하루 늘리기">+</button></div><p class="sub sm num">${r.arrive===null?'앞 도시의 박 수를 정하면 날짜가 나옵니다.':n===null?`${mdw(r.arrive)} 도착`:`${mdw(r.arrive)} ~ ${mdw(r.leave)}`}</p>`:'<p class="sub sm">전체 여행에 들어 있지 않은 도시입니다.</p>'}</div>
 <div class="dt2">${Y.days.map((_,i)=>{const x=dateOf(i);return `<button data-d="${i}" class="num ${i===Y.d?'on':''} ${n!==null&&i>n?'out':''}">${x===null?`${i+1}일차`:md(x)+`<small>${W[wdOf(x)]}</small>`}</button>`}).join('')}<button data-newday aria-label="하루 더하기">+</button></div>${n!==null&&Y.d>n?'<p class="bad sm">머무는 날 밖의 하루입니다.</p>':''}${dt===null?`<div class="wd" role="group" aria-label="요일">${W.map((x,i)=>`<button data-wd="${i}" class="${i===d.wd?'on':''}">${x}</button>`).join('')}</div>`:''}<div class="base"><i></i><select aria-label="출발하는 숙소"><option value="">묵을 숙소 고르기</option>${LIST.bed.map(p=>`<option value="${p.id}" ${p.id===Y.base?'selected':''}>${esc(p.name)} · ${p.priceNote?'최저 ':''}${p.krw.toLocaleString()}원</option>`).join('')}</select></div><div style="margin-top:10px">${rows||'<p class="sub" style="padding:16px 0">장소 목록에서 + 를 누르면 여기에 순서대로 들어갑니다.</p>'}${back}</div>${L0.length?`<div class="sum num"><b>${L0.length}곳 · 직선 합계 ${dist(sum)}</b><p class="sub sm">입장료와 식당 ${won(spend)}${pass?' + 앙코르 입장권':''}. 실제 길은 직선보다 깁니다.</p></div>`:''}${Y.days.length>1&&!L0.length&&(n===null||Y.days.length>n+1)?`<button class="btn" data-delday style="margin-top:12px">이 하루 지우기</button>`:''}
 <div class="sum"><p class="num"><b class="big">${n?`${NAME} 약 ${won(k.sum)}`:`하루 약 ${won(k.perDay)}`}</b></p>${n?costRows(k,CITY):'<p class="sub sm">자는 밤을 정하면 이 도시에서 쓸 돈이 나옵니다.</p>'}</div>`;
 $('.base select').onchange=e=>{Y.base=e.target.value;syncStays();save();plan();side();drawPins();fitDay()}}
function drawPins(){if(!U)return;const {m}=U,ids=day().ids,sel=U.sel&&by[U.sel];U.ln.clearLayers();const path=[by[Y.base],...ids.map(i=>by[i]),by[Y.base]].filter(Boolean);if(ids.length&&path.length>1){const ll=path.map(p=>[p.lat,p.lng]);L.polyline(ll,{color:'#fff',weight:7,opacity:.85,interactive:false}).addTo(U.ln);L.polyline(ll,{color:'#0b6e4f',weight:4,dashArray:'2 9',interactive:false}).addTo(U.ln)}
 const ks=[U.k,...COLS.filter(k=>k!==U.k)].filter(k=>U.on.has(k)),set=[...new Set([sel,...ids.map(i=>by[i]),by[Y.base],...ks.flatMap(k=>LIST[k])].filter(Boolean))];U.mk=pins(m,U.g,set,{hot:U.sel,num:i=>ids.indexOf(i)+1,pick:i=>{if(getFold('useL'))setUseFold('l',false);location.hash='#map/'+i}})}
/* 찾기 */
const strip=h=>h.replace(/<[^>]+>/g,' ');const q=$('#q'),hits=$('#hits');q.oninput=()=>{const t=q.value.trim();if(!t){hits.hidden=true;return}const tf=TripLogic.foldText(t),use=!$('#use').hidden,ps=allVisiblePlaces().filter(p=>TripLogic.matchesPlaceQuery(p,t)).sort((a,b)=>(TripLogic.foldText(b.name).includes(tf)||TripLogic.foldText(b.local).includes(tf))-(TripLogic.foldText(a.name).includes(tf)||TripLogic.foldText(a.local).includes(tf))).slice(0,8),ds=ORDER.filter(k=>(k+strip(D.info[k])).toLowerCase().includes(t.toLowerCase()));
 hits.innerHTML=ps.map(p=>`<a class="it" style="text-decoration:none" href="${use||p.group==='필요한 곳'?'#map/'+p.id:`#info/l/${kindOf(p)}/${p.id}`}"><span class="im">${pic(p)}</span><span><b>${esc(p.name)}</b>${localSub(p)}<span class="sub sm">${esc([p.kind,priceOf(p)].filter(Boolean).join(' · '))}</span></span></a>`).join('')+ds.map(k=>{const s=strip(D.info[k]).replace(/\s+/g,' '),i=s.toLowerCase().indexOf(t.toLowerCase());return `<a class="it" style="text-decoration:none;grid-template-columns:1fr;min-height:0" href="#info/p/${encodeURIComponent(k)}"><span><b>${TITLE[k]||k}</b><span class="sub sm">${i>=0?'…'+esc(s.slice(Math.max(0,i-18),i+46))+'…':''}</span></span></a>`}).join('')||'<p class="sub" style="padding:12px">찾은 것이 없습니다.</p>';hits.hidden=false};
q.onkeydown=e=>{if(e.key==='Escape'){q.value='';hits.hidden=true}if(e.key==='Enter')$('a',hits)?.click()};
/* 숙소 직접 넣기 */
let stayDraft=null,pickingStay=false;
function ensureStayModal(){
 let el=$('#stay-modal');
 if(!el){el=document.createElement('div');el.id='stay-modal';el.className='modal';el.hidden=true;document.body.appendChild(el)}
 return el;
}
function closeStayModal(){const el=$('#stay-modal');if(el)el.hidden=true}
function openStayModal(init={}){
 const el=ensureStayModal();
 const editing=Boolean(init.id);
 const posStr=init.pos||(init.lat!=null&&init.lng!=null?`${init.lat}, ${init.lng}`:'');
 el.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-label="${editing?'숙소 고치기':'숙소 직접 넣기'}"><h2>${editing?'숙소 고치기':'숙소 직접 넣기'}</h2><form id="stay-form"><label>이름<input type="text" id="st-name" required value="${esc(init.name||'')}" placeholder="예: 사이공 호스텔"></label><label>1박 값 (원)<input type="number" id="st-krw" required min="1" step="100" value="${init.krw||''}" placeholder="예: 15000"></label><label>자리 (구글 지도 주소 또는 위도, 경도)<div class="pos-row"><input type="text" id="st-pos" required value="${esc(posStr)}" placeholder="10.7712, 106.6981 또는 구글 지도 주소"><button type="button" class="btn" data-stay-pick>지도에서 고르기</button></div></label><p class="bad sm" id="st-err" hidden></p><div class="macts"><button type="submit" class="btn main">저장</button><button type="button" class="btn" data-stay-cancel>취소</button></div></form></div>`;
 el.hidden=false;
 $('#st-name',el)?.focus();
 $('#stay-form',el).onsubmit=e=>{
  e.preventDefault();
  const name=$('#st-name',el).value.trim(),krw=Number($('#st-krw',el).value),pos=TripLogic.parseLatLng($('#st-pos',el).value),err=$('#st-err',el);
  if(!name||!Number.isFinite(krw)||krw<=0){err.textContent='이름과 1박 값(원)을 적습니다.';err.hidden=false;return}
  if(!pos){err.textContent='구글 지도 주소나 "위도, 경도"를 넣거나 지도에서 고릅니다.';err.hidden=false;return}
  const saved=TripLogic.saveCustomStay(localStorage,CITY,{id:init.id,name,krw,lat:pos.lat,lng:pos.lng});
  Y.base=saved.id;syncStays();save();closeStayModal();stayDraft=null;
  toast(editing?'숙소를 고쳤습니다':'숙소를 저장했습니다');
  if(!$('#use').hidden){U.k='bed';U.on.add('bed');U.sel=saved.id;layers();side();plan();drawPins();U.m.setView([saved.lat,saved.lng],Math.max(15,U.m.getZoom()),{animate:false})}
  else{location.hash=`#info/l/bed/${saved.id}`;info(['info','l','bed',saved.id])}
 };
}
function startStayPick(){
 const el=$('#stay-modal');
 stayDraft={id:stayDraft?.id||'',name:$('#st-name',el)?.value||'',krw:$('#st-krw',el)?.value||''};
 closeStayModal();
 pickingStay=true;
 if($('#use').hidden)location.hash='#map';
 const attach=()=>{
  if(!U)return;
  $('.mp',$('#use')).classList.add('pick-stay');
  toast('지도에서 숙소 자리를 한 번 누르세요');
  U.m.once('click',e=>{
   pickingStay=false;
   $('.mp',$('#use')).classList.remove('pick-stay');
   openStayModal({...stayDraft,lat:Math.round(e.latlng.lat*1e6)/1e6,lng:Math.round(e.latlng.lng*1e6)/1e6});
  });
 };
 if(U)attach();else setTimeout(attach,50);
}
/* 누르기 */
const refresh=()=>{save();syncBtns();if(U){plan();drawPins();if(!$('#use').hidden)U.sig=Y.d+day().ids.join()}};
document.addEventListener('click',e=>{if(!e.target.closest('.find')||e.target.closest('#hits a')){hits.hidden=true;if(e.target.closest('#hits a'))q.value=''}
 const t=e.target.closest('button');if(!t)return;const d=t.dataset,inUse=!$('#use').hidden;
 if(d.day){const n=inDay(d.day);if(n>=0){Y.days[n].ids=Y.days[n].ids.filter(i=>i!==d.day);toast('일정에서 뺐습니다')}else{day().ids.push(d.day);toast(`${dayName(Y.d)}에 담았습니다`)}refresh();if(inUse&&n<0&&!U.m.getBounds().contains([by[d.day].lat,by[d.day].lng]))fitDay();if(inUse&&!U.sel&&U.ord==='near'){U.scroll=$('.sd').scrollTop;side()}return}
 if(d.fold){setUseFold(d.fold,!getFold(d.fold==='l'?'useL':'useR'));return}
 if(d.open){if(inUse&&t.closest('.tip-pop')&&getFold('useL'))setUseFold('l',false);if(inUse&&!U.sel)U.scroll=$('.sd').scrollTop;location.hash=inUse||by[d.open].group==='필요한 곳'?'#map/'+d.open:`#info/l/${kindOf(by[d.open])}/${d.open}`;return}
 if(d.course){const l=d.course.split(',').filter(i=>inDay(i)<0);day().ids.push(...l);refresh();toast(l.length?`${l.length}곳을 ${dayName(Y.d)}에 담았습니다`:'이미 일정에 있습니다');return}
 if(d.copy!==undefined){copyText(d.copy);return}
 if('stayAdd'in d){stayDraft=null;openStayModal({});return}
 if(d.stayEdit){const p=by[d.stayEdit];if(p){stayDraft={id:p.id};openStayModal(p)}return}
 if(d.stayDel){const id=d.stayDel;TripLogic.deleteCustomStay(localStorage,CITY,id);if(Y.base===id)Y.base='';syncStays();save();toast('숙소를 지웠습니다');if(inUse){if(U.sel===id){U.sel=null;location.hash='#map'}side();plan();drawPins()}else{location.hash='#info/l/bed';info(['info','l','bed'])}return}
 if('stayPick'in d){startStayPick();return}
 if('stayCancel'in d){closeStayModal();return}
 if(d.base){Y.base=Y.base===d.base?'':d.base;syncStays();refresh();toast(Y.base?'묵을 숙소로 정했습니다':'숙소를 비웠습니다');if(inUse){U.scroll=U.sel?U.scroll:$('.sd').scrollTop;side()}else info(location.hash.slice(1).split('/'));return}
 if(d.n){const s=TL().s;s.n=Math.max(0,(s.n??0)+ +d.n)||null;grow();refresh();return}if(d.bike){const n=TL()?.s.n||0;Y.bike=Math.max(0,Math.min(n,Math.min(Y.bike??n,n)+ +d.bike));refresh();return}
 if(d.card){S.card=d.card;save();side();drawPins();return}if(d.ly){U.on.has(d.ly)?U.on.delete(d.ly):U.on.add(d.ly);layers();drawPins();return}
 if('unsel'in d){location.hash='#map';return}
 if(d.k){U.k=d.k;U.on.add(d.k);U.scroll=0;layers();side();drawPins();return}
 if(d.t)return setTab(d.t);
 if(d.d){Y.d=+d.d;refresh();side();fitDay();return}if('newday'in d){Y.days.push({wd:(Y.days.at(-1).wd+1)%7,ids:[]});Y.d=Y.days.length-1;refresh();side();return}if('delday'in d){Y.days.splice(Y.d,1);Y.d=Math.max(0,Y.d-1);refresh();side();return}
 if(d.wd){day().wd=+d.wd;refresh();if(!U.sel){U.scroll=$('.sd').scrollTop;side()}return}
 if(d.mv){const a=day().ids,i=+d.mv;[a[i-1],a[i]]=[a[i],a[i-1]];refresh()}});
let dragI=null;document.addEventListener('dragstart',e=>{const r=e.target.closest?.('.st1');if(!r)return;dragI=+r.dataset.i;r.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragI)});
document.addEventListener('dragover',e=>{const r=e.target.closest?.('.st1');if(dragI===null||!r)return;e.preventDefault();$$('.over').forEach(x=>x.classList.remove('over'));r.classList.add('over')});
document.addEventListener('drop',e=>{const r=e.target.closest?.('.st1');if(dragI===null||!r)return;e.preventDefault();const a=day().ids,to=+r.dataset.i,[x]=a.splice(dragI,1);a.splice(to>dragI?to-1:to,0,x);dragI=null;refresh()});document.addEventListener('dragend',()=>{dragI=null;$$('.drag,.over').forEach(x=>x.classList.remove('drag','over'))});
document.addEventListener('mouseover',e=>{if(!U)return;const c=e.target.closest('[data-hov]');const id=c?.dataset.hov;if(id===U.hov)return;U.mk[U.hov]?.getElement()?.classList.remove('hh');U.hov=id;U.mk[id]?.getElement()?.classList.add('hh')});
function route(){const r=location.hash.slice(1).split('/'),m=r[0]==='map';$('#info').hidden=m;$('#use').hidden=!m;$$('.mode a').forEach(a=>a.classList.toggle('on',(a.dataset.m==='map')===m));document.title=NAME+(m?' 지도·하루':' 알아보기');if(m){document.body.dataset.p='';scrollTo(0,0);use(r[1])}else info(r)}
addEventListener('hashchange',route);route();
