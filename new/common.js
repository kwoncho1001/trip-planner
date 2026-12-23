// 전체 여행 화면과 도시 화면이 같이 쓰는 것: 저장, 날짜 계산, 예상 금액, 지도 바탕, 경로 계산
const W=['월','화','수','목','금','토','일'];
const km=(a,b)=>{const r=Math.PI/180,x=(b.lng-a.lng)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371};
const dist=k=>k<1?Math.max(10,Math.round(k*100)*10)+'m':k.toFixed(1)+'km';
const won=n=>n>=10000?(n/10000).toFixed(n>=1e6?0:1).replace(/\.0$/,'')+'만원':(Math.round(n/100)*100).toLocaleString()+'원';

/* 순수 계산 함수 (DOM 없이 테스트 가능) */
function mergeCities(tripCities, catalog){
 const out={};
 for(const [id,c] of Object.entries(tripCities||{}))out[id]={...c,id};
 for(const c of catalog||[]){
  const prev=out[c.id];
  if(prev){
   out[c.id]={...c,...prev,id:c.id,photos:c.photos?.length?c.photos:(prev.data?.cover?[prev.data.cover]:[]),latin:prev.latin||c.latin,region:prev.region||c.region,kind:prev.kind||c.kind,desc:prev.desc||c.desc,knownFor:prev.knownFor||c.knownFor,rail:prev.rail??c.rail,alias:c.alias||prev.alias};
  }else{
   out[c.id]={...c};
  }
 }
 return out;
}
function isFlight(leg){return Boolean(leg&&/비행기/.test(leg.how||''))}
function defaultLegIndex(legs){
 if(!Array.isArray(legs)||!legs.length)return 0;
 const i=legs.findIndex(l=>!isFlight(l));
 return i>=0?i:0;
}
function isLegacyDefaultState(state,order){
 if(!state||!Array.isArray(state.stops)||!Array.isArray(order))return false;
 if(state.stops.length!==order.length)return false;
 if(!state.stops.every((s,i)=>s&&s.c===order[i]&&(s.n===null||s.n===undefined)))return false;
 const cities=state.city||{};
 for(const p of Object.values(cities)){
  if(p?.base)return false;
  if((p?.days||[]).some(d=>d?.ids?.length))return false;
 }
 return true;
}
function migrateState(saved,order,validIds){
 const fresh=()=>({stops:[{c:'family',n:null,leg:0}],city:{},card:'master'});
 if(!saved||!Array.isArray(saved.stops))return fresh();
 if(isLegacyDefaultState(saved,order))return fresh();
 const next={...saved,city:saved.city||{},card:saved.card||'master',stops:saved.stops.filter(s=>s&&(s.c==='family'||validIds.has(s.c)))};
 return next;
}
function detourKm(a,b,c){
 if(a&&b)return Math.max(0,km(a,c)+km(c,b)-km(a,b));
 if(a)return km(a,c);
 if(b)return km(c,b);
 return 0;
}
function bestInsertIndex(stops,candPt,getPt){
 if(!stops.length)return 0;
 let bestI=stops.length,bestD=Infinity;
 for(let i=0;i<=stops.length;i++){
  const a=i>0?getPt(stops[i-1].c):null;
  const b=i<stops.length?getPt(stops[i].c):null;
  const d=detourKm(a,b,candPt);
  if(d<bestD){bestD=d;bestI=i}
 }
 return bestI;
}
function sortCandidatesForGap(candidates,a,b){
 return [...candidates].map(c=>({...c,detour:detourKm(a,b,c)})).sort((x,y)=>x.detour-y.detour);
}
function median(nums){
 const a=(nums||[]).filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>0).sort((x,y)=>x-y);
 if(!a.length)return null;
 const m=Math.floor(a.length/2);
 return a.length%2?a[m]:(a[m-1]+a[m])/2;
}
function rentUnknownText(cityName,rents,unit,fmtLocal){
 const base='이 가게 요금은 못 찾았습니다.';
 const vals=(rents||[]).map(p=>p?.v).filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>0);
 if(vals.length<3)return base;
 const mid=median(vals);
 const local=unit&&fmtLocal?`${fmtLocal(Math.round(mid/unit))}(${won(mid)})`:won(mid);
 return `${base} ${cityName}에서 값을 확인한 ${vals.length}곳은 가장 싼 오토바이가 하루 보통 ${local}입니다.`;
}
const FAMILY_CITY_NAMES=new Set(['나트랑','달랏','깜란','껌란']);
const FAMILY_CITY_IDS=new Set(['nha-trang','da-lat','dalat','cam-ranh']);
function isFamilyCity(c){
 if(!c)return false;
 return FAMILY_CITY_IDS.has(c.id)||FAMILY_CITY_NAMES.has(c.name)||FAMILY_CITY_NAMES.has(c.alias);
}
function filterGapCandidates(candidates,inRouteIds){
 const set=inRouteIds instanceof Set?inRouteIds:new Set(inRouteIds||[]);
 return (candidates||[]).filter(c=>c&&!set.has(c.id)&&!isFamilyCity(c));
}
function eulReul(word){
 const s=String(word||'').replace(/[\s()[\]·]+$/,'');
 if(!s)return '을';
 const code=s.charCodeAt(s.length-1);
 if(code>=0xac00&&code<=0xd7a3)return (code-0xac00)%28!==0?'을':'를';
 return '을';
}
const KIND_MAP={'오토바이 대여':'rent','주차장':'park','ATM':'atm'};
const GROUP_KEY={'볼 곳':'see','먹는 곳':'eat','자는 곳':'bed'};
const MAX_STAY_KRW=10000;
const CUSTOM_STAYS_KEY='trip-drafts-stays';
function kindOf(p){return GROUP_KEY[p?.group]||KIND_MAP[p?.kind]||'etc'}
function foldText(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
}
function displayLocal(title,local){
 const t=String(title||'').trim(),l=String(local||'').trim();
 if(!l)return '';
 if(t&&t.toLowerCase()===l.toLowerCase())return '';
 return l;
}
function matchesPlaceQuery(p,query){
 const q=foldText(String(query||'').trim());
 if(!q)return true;
 const hay=foldText([p?.name,p?.local,p?.kind,p?.dish,p?.area,p?.why].filter(Boolean).join(' '));
 return hay.includes(q);
}
function isVisibleStay(p,selectedBaseId){
 if(!p)return false;
 if(kindOf(p)!=='bed')return true;
 if(p.custom)return true;
 if(selectedBaseId&&p.id===selectedBaseId)return true;
 const price=p.krw??p.v;
 return typeof price==='number'&&Number.isFinite(price)&&price<=MAX_STAY_KRW;
}
function parseLatLng(input){
 const s=String(input||'').trim();
 if(!s)return null;
 const ok=(a,b)=>{
  const lat=parseFloat(a),lng=parseFloat(b);
  if(!Number.isFinite(lat)||!Number.isFinite(lng))return null;
  if(lat<-90||lat>90||lng<-180||lng>180)return null;
  return {lat:Math.round(lat*1e6)/1e6,lng:Math.round(lng*1e6)/1e6};
 };
 // Google Maps URL: !3dLAT!4dLNG
 let m=s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Google Maps URL: @LAT,LNG
 m=s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Google Maps URL: ?q=LAT,LNG or &ll=LAT,LNG or &query=LAT,LNG
 m=s.match(/[?&](?:q|ll|query)=(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Plain "lat, lng" or "lat lng"
 m=s.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
 if(m)return ok(m[1],m[2]);
 return null;
}
function customStayToPlace(item){
 const krw=Math.max(0,Math.round(Number(item.krw)||0));
 return {
  id:item.id,
  name:String(item.name||'').trim(),
  group:'자는 곳',
  kind:'직접 넣은 숙소',
  krw,
  v:krw,
  fee:`${krw.toLocaleString()}원`,
  tag:`${(krw/10000).toFixed(1)}만`,
  lat:Number(item.lat),
  lng:Number(item.lng),
  photos:[],
  custom:true,
 };
}
function loadCustomStaysMap(storage){
 try{
  const raw=storage?.getItem?.(CUSTOM_STAYS_KEY);
  const parsed=raw?JSON.parse(raw):{};
  return parsed&&typeof parsed==='object'?parsed:{};
 }catch{return {}}
}
function getCustomStays(storage,city){
 const map=loadCustomStaysMap(storage);
 const list=Array.isArray(map[city])?map[city]:[];
 return list.filter(x=>x&&x.id&&x.name&&Number.isFinite(Number(x.lat))&&Number.isFinite(Number(x.lng))).map(customStayToPlace);
}
function saveCustomStay(storage,city,item){
 const map=loadCustomStaysMap(storage);
 const list=Array.isArray(map[city])?[...map[city]]:[];
 const id=item.id||`custom-stay-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
 const rec={id,name:String(item.name||'').trim(),krw:Math.max(0,Math.round(Number(item.krw)||0)),lat:Number(item.lat),lng:Number(item.lng)};
 const idx=list.findIndex(x=>x&&x.id===id);
 if(idx>=0)list[idx]=rec;else list.push(rec);
 map[city]=list;
 try{storage?.setItem?.(CUSTOM_STAYS_KEY,JSON.stringify(map))}catch{}
 return customStayToPlace(rec);
}
function deleteCustomStay(storage,city,id){
 const map=loadCustomStaysMap(storage);
 const list=Array.isArray(map[city])?map[city].filter(x=>x&&x.id!==id):[];
 map[city]=list;
 try{storage?.setItem?.(CUSTOM_STAYS_KEY,JSON.stringify(map))}catch{}
 return list.map(customStayToPlace);
}
function storyLabelBox(x,y,w,h,side,dx=0,dy=0){
 const cx=x+dx,cy=y+dy;
 if(side==='top')return [cx,cy-h*1.1,w,h];
 if(side==='bottom')return [cx,cy+16+h/2,w,h];
 if(side==='pin')return [cx,cy+30+h/2,w,h];
 if(side==='right')return [cx+16+w/2,cy,w,h];
 if(side==='left')return [cx-16-w/2,cy,w,h];
 return [cx,cy,w,h];
}
function resolveStoryLabels(items){
 const placed=[],out=[];
 const overlap=(a,b)=>Math.abs(a[0]-b[0])<(a[2]+b[2])/2+4&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2+4;
 for(const it of items||[]){
  const w=it.w||90,h=it.h||28,pref=it.side||'top';
  const sides=pref==='pin'?['pin','top','right','left','bottom']:[pref,'top','bottom','right','left'].filter((v,i,a)=>a.indexOf(v)===i);
  const offsets=[[0,0],[0,-28],[0,28],[0,-54],[0,54],[36,0],[-36,0]];
  let chosen=null;
  outer:for(const [dx,dy] of offsets){
   for(const side of sides){
    const box=storyLabelBox(it.x,it.y,w,h,side,dx,dy);
    if(!placed.some(p=>overlap(p,box))){chosen={id:it.id,side,dx,dy,box};break outer}
   }
  }
  if(!chosen){
   const box=storyLabelBox(it.x,it.y,w,h,pref,0,0);
   chosen={id:it.id,side:pref,dx:0,dy:0,box};
  }
  placed.push(chosen.box);
  out.push(chosen);
 }
 return out;
}
function hasMissingItem(p,what){return Array.isArray(p?.missing)&&p.missing.some(m=>m&&m.what===what)}
function missingText(p){
 const hint=p?.phone?'전화로 묻습니다.':p?.web?'누리집에서 확인합니다.':'';
 return hint?`못 찾았습니다. ${hint}`:'못 찾았습니다.';
}
function fmtPriceStr(s){return String(s).replace(/\d+/g,x=>Number(x)>=1000?Number(x).toLocaleString():x)}
function fmtCurVal(n,cur){return (cur==='밧'&&n<1000?String(n):Number(n).toLocaleString())+(cur||'밧')}
function feeLine(f,cur,unit){
 const who=f.who?f.who+' ':'';
 if(f.n===0)return `${who}무료`.trim();
 const local=fmtCurVal(f.n,cur);
 const w=unit?` (${won(Math.round(f.n*unit))})`:'';
 return `${who}${local}${w}`;
}
function priceText(p,ctx={}){
 const k=kindOf(p),cur=ctx.cur||'밧',card=ctx.card||'master';
 if(k==='bed')return p.priceNote?(p.fee||''):(p.fee?`1박 ${p.fee}`:'');
 if(k==='atm'){
  const a=p.atm;if(!a)return '';
  const v=a[card];
  if(v!=null)return v?`수수료 ${fmtCurVal(v,cur)}`:'수수료 없음';
  if(a.tag==='0')return '수수료 없음';
  return a.tag?`수수료 ${a.tag}`:'';
 }
 if(k==='eat')return p.menu?.length?`${fmtPriceStr(p.menu[0].price)}${cur}부터`.replace(new RegExp(`~[\\d,]+${cur}`),cur):(p.fee||'');
 if(k==='see'){
  if(Array.isArray(p.fees)&&p.fees.length){
   const adult=p.fees.find(f=>/어른/.test(f.who||''))||p.fees[0];
   return adult.n===0?'무료':fmtCurVal(adult.n,cur);
  }
  return p.fee||'';
 }
 return p.fee||'';
}
function placeView(p,ctx={}){
 const K=kindOf(p),cur=ctx.cur||'밧',unit=ctx.unit||39.5,by=ctx.by||{},rents=ctx.rents||[],parkingUsual=ctx.parkingUsual||null,cityName=ctx.cityName||'';
 const a=p.atm,pk=p.parking||{};
 const title=K==='atm'&&a?.bank||p.name||'';
 const local=displayLocal(title,p.local);
 const sub=[p.area,p.kind].filter(Boolean).join(' · ');
 const price=priceText(p,ctx);
 const priceWon=p.v&&!['bed','park'].includes(K)?won(p.v):'';
 const rating=[p.trip?.rating&&`Trip.com ${p.trip.rating}`,p.rating&&(K==='bed'?`Hostelworld ${p.rating}`:`구글 ${p.rating}`)].filter(Boolean);
 const look=(p.look||[]).map(x=>typeof x==='string'?x:x.text).filter(Boolean);
 const menu=(p.menu||[]).map(m=>({name:m.name,local:`${fmtPriceStr(m.price)}${cur}`,won:`${won(parseFloat(String(m.price).replace(/,/g,''))*unit)}${String(m.price).includes('~')?'부터':''}`}));
 const rows=[];
 const add=(label,value,extra)=>{if(value)rows.push({label,value,...(extra||{})})};
 add('음식',p.dish);
 if(K==='see'){
  if(Array.isArray(p.fees)&&p.fees.length)add('요금',p.fees.map(f=>feeLine(f,cur,unit)).join('\n'),{multiline:true});
  else if(hasMissingItem(p,'요금'))add('요금',missingText(p));
 }
 if(K==='rent'){
  add('대여료',p.price||rentUnknownText(cityName,rents,unit,n=>fmtCurVal(n,cur)));
  add('보증금',p.deposit);
  add('나이',p.minAge?`${p.minAge}세부터`:'');
  add('다닐 곳',p.outside);
 }
 if(K==='park'){
  if(p.price)add('요금',p.price);
  else if(parkingUsual?.price)add('요금',`이 도시에서는 보통 ${parkingUsual.price}${parkingUsual.note?' ('+parkingUsual.note+')':''}`);
  const bikeMap={'전용':'오토바이 전용','받음':'받음','안 받음':'안 받음'};
  add('오토바이',bikeMap[p.bike]||'');
 }
 if(a){
  if(a.visa!=null)add('비자',a.visa===0?'무료':fmtCurVal(a.visa,cur));
  if(a.master!=null)add('마스터카드',a.master===0?'무료':fmtCurVal(a.master,cur));
  add('참고',a.note);
 }
 if(p.facts?.length)add('알아 둘 것',p.facts.join('\n'),{facts:p.facts});
 if(!['bed','atm'].includes(K)){
  if(p.hours)add('시간',p.hours);
  else if(hasMissingItem(p,'시간'))add('시간',missingText(p));
 }
 add('쉬는 날',(p.closed||[]).join(', '));
 add('여는 날',(p.only||[]).join(', '));
 const plan=['see','eat','bed'].includes(K);
 if(plan){
  if(pk.state&&pk.state!=='미확인')add('오토바이 주차',pk.text||pk.state);
  else if(pk.near?.length)add('오토바이 주차',`가장 가까운 주차장 ${pk.near[0].m}m`);
 }
 const near=(pk.near||[]).map(n=>{const q=by[n.id];return {id:n.id,name:n.name,m:n.m,fee:q?.fee||''}});
 if(near.length)add('가까운 주차장',near.map(n=>`${n.name} ${n.m}m${n.fee?', '+n.fee:''}`).join('\n'),{near});
 add('주소',p.address);
 add('전화',p.phone);
 return {id:p.id,kind:K,title,local,sub,price,priceWon,rating,award:p.award||'',why:p.why||'',text:p.text||'',tale:p.tale||[],look,menu,rows,reviews:p.reviews||[],near};
}

const TripLogic={km,dist,won,mergeCities,isFlight,defaultLegIndex,isLegacyDefaultState,migrateState,detourKm,bestInsertIndex,sortCandidatesForGap,median,rentUnknownText,isFamilyCity,filterGapCandidates,eulReul,kindOf,MAX_STAY_KRW,CUSTOM_STAYS_KEY,foldText,displayLocal,matchesPlaceQuery,isVisibleStay,parseLatLng,customStayToPlace,loadCustomStaysMap,getCustomStays,saveCustomStay,deleteCustomStay,resolveStoryLabels,hasMissingItem,missingText,fmtPriceStr,fmtCurVal,priceText,placeView};
if(typeof module!=='undefined'&&module.exports)module.exports=TripLogic;

/* 브라우저 실행부 */
if(typeof window!=='undefined'&&typeof document!=='undefined'){
var T=window.TRIP;
T.cities=mergeCities(T.cities,window.CITIES||[]);
var CITY=(c=>T.cities[c]?.data?c:null)(new URLSearchParams(location.search).get('c'));
var $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
var phone=()=>innerWidth<=860;
let tt;var toast=t=>{const e=$('#toast');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200)};

/* 지도 바탕: OpenFreeMap liberty 벡터(한국어 이름표) + Esri 위성 + Esri 거리 폴백 */
const MAP_MODE_KEY='trip-drafts-map-mode';
const getMapMode=()=>{try{return localStorage.getItem(MAP_MODE_KEY)==='sat'?'sat':'map'}catch{return 'map'}};
const setMapMode=v=>{try{localStorage.setItem(MAP_MODE_KEY,v)}catch{}};
const FOLD_KEY='trip-drafts-fold';
var getFold=k=>{try{return Boolean(JSON.parse(localStorage.getItem(FOLD_KEY)||'{}')[k])}catch{return false}};
var setFold=(k,v)=>{try{const o=JSON.parse(localStorage.getItem(FOLD_KEY)||'{}');o[k]=Boolean(v);localStorage.setItem(FOLD_KEY,JSON.stringify(o))}catch{}};
let _hasWebGL=null;
function hasWebGL(){
 if(_hasWebGL!==null)return _hasWebGL;
 try{const c=document.createElement('canvas');_hasWebGL=Boolean(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch{_hasWebGL=false}
 return _hasWebGL;
}
const _libertyStylePromises={};
function loadLibertyStyle(overview=false){
 const key=overview?'overview':'full';
 if(!_libertyStylePromises[key]){
  if(!_libertyStylePromises.raw){
   _libertyStylePromises.raw=fetch('https://tiles.openfreemap.org/styles/liberty')
    .then(r=>{if(!r.ok)throw new Error('style');return r.json()});
  }
  _libertyStylePromises[key]=_libertyStylePromises.raw.then(st=>{
   const layers=(st.layers||[]).map(l=>{
    const copy={...l};
    if(copy.type==='background'){
     copy.paint={...(copy.paint||{}),'background-color':'#edeae2'};
    }
    if(copy.type==='symbol'){
     if(overview){
      const id=String(copy.id||'').toLowerCase();
      const sl=String(copy['source-layer']||'').toLowerCase();
      const keep=/country|ocean|sea|water/.test(id)||sl==='water_name';
      if(!keep){
       copy.layout={...(copy.layout||{}),visibility:'none'};
       return copy;
      }
     }
     if(copy.layout&&copy.layout['text-field']){
      const tf=JSON.stringify(copy.layout['text-field']);
      if(/name/.test(tf)){
       copy.layout={...copy.layout,'text-field':['coalesce',['get','name:ko'],['get','name:latin'],['get','name:en'],['get','name']]};
      }
     }
    }
    return copy;
   });
   return {...st,layers};
  });
 }
 return _libertyStylePromises[key];
}
function esriStreet(m){
 return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'© Esri, OpenStreetMap'}).addTo(m);
}
function esriSat(m){
 const g=L.layerGroup().addTo(m);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'© Esri, Maxar, Earthstar'}).addTo(g);
 return g;
}
var tiles=(m,opts={})=>{
 if(opts.raster)return esriStreet(m);
 let curLayer=null,curMode=null,seq=0;
 const clear=()=>{if(curLayer){try{m.removeLayer(curLayer)}catch{}curLayer=null}};
 const apply=mode=>{
  if(curMode===mode&&curLayer)return;
  curMode=mode;const my=++seq;clear();
  if(mode==='sat'){curLayer=esriSat(m);return}
  if(hasWebGL()&&typeof L.maplibreGL==='function'){
   loadLibertyStyle(Boolean(opts.overview)).then(style=>{
    if(my!==seq||!m._container)return;
    try{
     curLayer=L.maplibreGL({style,attribution:'© OpenFreeMap, OpenStreetMap'}).addTo(m);
    }catch{curLayer=esriStreet(m)}
   }).catch(()=>{if(my===seq&&m._container)curLayer=esriStreet(m)});
  }else{
   curLayer=esriStreet(m);
  }
 };
 apply(getMapMode());
 m._setBasemap=apply;
 return {setMode:apply};
};
var addMapToggle=(m,container)=>{
 const box=document.createElement('div');
 box.className='mtog';
 box.setAttribute('role','group');
 box.setAttribute('aria-label','지도 종류');
 const draw=()=>{
  const md=getMapMode();
  box.innerHTML=`<button type="button" data-bm="map" class="${md==='map'?'on':''}" aria-pressed="${md==='map'}">지도</button><button type="button" data-bm="sat" class="${md==='sat'?'on':''}" aria-pressed="${md==='sat'}">위성</button>`;
 };
 draw();
 box.addEventListener('click',e=>{
  const b=e.target.closest('[data-bm]');if(!b)return;
  const v=b.dataset.bm;setMapMode(v);m._setBasemap?.(v);draw();
 });
 container.appendChild(box);
 return box;
};

/* 저장: stops = 도시 순서와 박 수, city = 도시별 하루 일정 */
const KEY='trip-drafts-3';let rawSaved=null;try{rawSaved=JSON.parse(localStorage.getItem(KEY))}catch{}
const validIds=new Set(Object.keys(T.cities));
var S=migrateState(rawSaved,T.order,validIds);
if(!rawSaved){
 // 예전 화면에서 짠 방콕 하루를 옮긴다. 처음부터 들어 있던 예시 하루는 옮기지 않는다
 try{const o=JSON.parse(localStorage.getItem('trip-drafts-2'));if(o?.days){const ex='golden-mount,loha-prasat,jek-pui,sampheng,song-wat,yaowarat',d=o.days.filter(x=>x.ids.join()!==ex&&x.ids.length);if(d.length||o.base)S.city.bangkok={days:d.length?d:[{wd:0,ids:[]}],d:0,base:o.base||''}}}catch{}
}
var save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
var getCityCustomStays=c=>getCustomStays(typeof localStorage!=='undefined'?localStorage:null,c);
function plan0(c){const p=S.city[c]??={days:[{wd:0,ids:[]}],d:0,base:''},ok=T.cities[c]?.data?.places||{},cs=getCityCustomStays(c);p.days.forEach(d=>d.ids=d.ids.filter(i=>ok[i]));if(p.base&&!ok[p.base]&&!cs.some(x=>x.id===p.base))p.base='';if(!p.days[p.d])p.d=0;return p}

/* 날짜: 하루를 1970년부터 센 수로 다룬다 */
var dn=s=>Date.parse(s+'T00:00:00Z')/864e5,md=n=>{const d=new Date(n*864e5);return `${d.getUTCMonth()+1}/${d.getUTCDate()}`},wdOf=n=>(new Date(n*864e5).getUTCDay()+6)%7,mdw=n=>`${md(n)}(${W[wdOf(n)]})`;
var START=dn(T.start),END=dn(T.end),FAM=[dn(T.family.from),dn(T.family.to)];
var legsOf=(a,b)=>T.legs[a+'>'+b]||[];
// 앞에서부터 도착일을 이어 간다. 박 수를 안 정한 도시 뒤는 가족 여행(날짜 고정) 전까지 비워 둔다
function timeline(){let day=START,prev='home',seg={from:START,to:null,nights:0,move:0,open:0};const out=[],segs=[];
 for(const s of S.stops){const legs=legsOf(prev,s.c),idx=s.leg!=null&&legs[s.leg]?s.leg:defaultLegIndex(legs),leg=legs[idx],mv=leg?.night||0,r={s,legs,leg,legIdx:idx,prev,arrive:day===null?null:day+mv};seg.move+=mv;
  if(s.c==='family'){seg.to=FAM[0];seg.end=r.arrive;segs.push(seg);r.due=r.arrive;r.arrive=FAM[0];r.leave=day=FAM[1];seg={from:FAM[1],to:null,nights:0,move:0,open:0}}
  else{if(s.n===null)seg.open++;else seg.nights+=s.n;r.leave=day=r.arrive===null||s.n===null?null:r.arrive+s.n}
  out.push(r);prev=s.c}
 const legs=legsOf(prev,'home'),hIdx=S.homeLeg!=null&&legs[S.homeLeg]?S.homeLeg:defaultLegIndex(legs),home={legs,leg:legs[hIdx],legIdx:hIdx,prev,arrive:day===null?null:day+(legs[hIdx]?.night||0)};seg.move+=home.leg?.night||0;seg.to=END;segs.push(seg);
 for(const g of segs)g.left=g.to-g.from-g.move-g.nights;return{stops:out,home,segs}}

/* 예상 금액: 숙소 + 밥 + 오토바이 + 입장료. 도시 사이 이동은 따로 센다 */
function cost(c,n){const C=T.cities[c],D=C?.data;if(!D)return null;const p=plan0(c),pl=D.places,ids=[...new Set(p.days.flatMap(d=>d.ids))],N=n??0,custom=getCityCustomStays(c),base=pl[p.base]||custom.find(x=>x.id===p.base),mid=D.beds[Math.floor(D.beds.length/2)]||0,bed=base?.krw||mid;
 const eats=ids.filter(i=>pl[i].k==='eat'),known=eats.filter(i=>pl[i].v),see=ids.filter(i=>pl[i].k==='see'),ps=C.pass,pd=ps?p.days.filter(d=>d.ids.some(i=>ps.ids.includes(i))).length:0,step=pd?ps.steps.find(s=>s[0]>=pd)||ps.steps.at(-1):null;
 const meals=known.filter(i=>pl[i].meal).length,rest=Math.max(0,N*3-meals),food=rest*C.mealKrw+known.reduce((a,i)=>a+pl[i].v,0),fee=see.reduce((a,i)=>a+(pl[i].v||0),0)+(step?step[2]:0),bikeN=Math.min(p.bike??N,N);
 const unknown=[...see.filter(i=>pl[i].v==null&&!ps?.ids.includes(i)),...eats.filter(i=>!pl[i].v)].map(i=>pl[i].name);
 const rows=[['숙소',bed*N,`${base?`${base.name} ${base.priceNote?'최저 ':''}`:'숙소는 보통 값으로 계산 · '}${bed.toLocaleString()}원 × ${N}박`],['밥',food,`${known.length?`담은 식당 ${known.length}곳 + `:''}한 끼 ${C.meal} × ${rest}끼`],['오토바이',bikeN*C.bikeKrw,`하루 ${C.bike} × ${bikeN}일`],['입장료',fee,see.length?`담은 볼 곳 ${see.length}곳${step?`, 앙코르 ${step[0]}일권 ${step[1]}`:''}`:'담은 볼 곳 없음']];
 return{rows,sum:rows.reduce((a,r)=>a+r[1],0),perDay:bed+3*C.mealKrw+C.bikeKrw,unknown,bikeN,N,placed:ids.length}}
var costRows=(k,c)=>`<div class="cr2 num">${k.rows.map(([a,v,t],i)=>`<div><span>${a}</span><span class="sub sm">${i===2&&c?`하루 ${T.cities[c].bike} × <button class="mini" data-bike="-1" aria-label="오토바이 하루 줄이기" ${k.bikeN?'':'disabled'}>−</button>${k.bikeN}일<button class="mini" data-bike="1" aria-label="오토바이 하루 늘리기" ${k.bikeN<k.N?'':'disabled'}>+</button>`:esc(t)}</span><b>${won(v)}</b></div>`).join('')}</div>${k.unknown.length?`<p class="sm sub">값을 몰라 빠진 곳: ${k.unknown.map(esc).join(', ')}</p>`:''}`;
}
