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
 const fresh=()=>({stops:[{c:'family',n:null,leg:0}],city:{}});
 if(!saved||!Array.isArray(saved.stops))return fresh();
 if(isLegacyDefaultState(saved,order))return fresh();
 const next={...saved,city:saved.city||{},stops:saved.stops.filter(s=>s&&(s.c==='family'||validIds.has(s.c)))};
 return next;
}
function detourKm(a,b,c){
 if(a&&b)return Math.max(0,km(a,c)+km(c,b)-km(a,b));
 if(a)return km(a,c);
 if(b)return km(c,b);
 return 0;
}
function routeRankOf(id,route,getCountry){
 if(!Array.isArray(route)||!route.length)return -1;
 if(id==='family')return route.indexOf('family');
 const country=typeof getCountry==='function'?getCountry(id):'';
 return country?route.indexOf(country):-1;
}
function bestInsertIndex(stops,candPt,getPt,opts){
 if(!stops.length)return 0;
 const route=opts?.route;
 let lo=0,hi=stops.length;
 if(Array.isArray(route)&&route.length){
  const getCountry=opts?.getCountry||(c=>getPt(c)?.country||'');
  const candCountry=opts?.candCountry??candPt?.country??'';
  const candRank=candCountry?route.indexOf(candCountry):-1;
  if(candRank>=0){
   let lastLower=-1,firstHigher=stops.length;
   for(let i=0;i<stops.length;i++){
    const r=routeRankOf(stops[i].c,route,getCountry);
    if(r>=0&&r<candRank)lastLower=i;
    if(r>=0&&r>candRank&&firstHigher===stops.length)firstHigher=i;
   }
   lo=lastLower+1;
   hi=firstHigher;
   if(lo>hi)return lo;
  }else{
   const famIdx=stops.findIndex(s=>s.c==='family');
   if(famIdx>=0)lo=famIdx+1;
  }
 }
 let bestI=lo,bestD=Infinity;
 for(let i=lo;i<=hi;i++){
  const a=i>0?getPt(stops[i-1].c):null;
  const b=i<stops.length?getPt(stops[i].c):null;
  const d=detourKm(a,b,candPt);
  if(d<bestD){bestD=d;bestI=i}
 }
 return bestI;
}
function sortCandidatesForGap(candidates,a,b){
 const list=[...candidates].map(c=>({...c,detour:detourKm(a,b,c)}));
 if(!list.length)return list;
 const minD=Math.min(...list.map(x=>x.detour));
 const kindRank=k=>k==='대도시'?0:k==='중소도시'?1:2;
 return list.sort((x,y)=>{
  const bx=Math.floor((x.detour-minD)/100),by=Math.floor((y.detour-minD)/100);
  if(bx!==by)return bx-by;
  const dx=Boolean(x.data)?0:1,dy=Boolean(y.data)?0:1;
  if(dx!==dy)return dx-dy;
  const kx=kindRank(x.kind),ky=kindRank(y.kind);
  if(kx!==ky)return kx-ky;
  return x.detour-y.detour;
 });
}
function median(nums){
 const a=(nums||[]).filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>0).sort((x,y)=>x-y);
 if(!a.length)return null;
 const m=Math.floor(a.length/2);
 return a.length%2?a[m]:(a[m-1]+a[m])/2;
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
const KIND_MAP={'오토바이 대여':'rent'};
const GROUP_KEY={'볼 곳':'see','먹는 곳':'eat','자는 곳':'bed'};
const MAX_STAY_KRW=10000;
const CUSTOM_STAYS_KEY='trip-drafts-stays';
const TRIPCOM_CITY_IDS={krabi:1405,kanchanaburi:36027,battambang:4537,taiping:35940,'siem-reap':1369,'phnom-penh':303,kampot:36149,'ho-chi-minh':301,'t-y-ninh':61683,'v-ng-t-u':7529,'m-tho':60336,'sa-c':88152,'c-n-th':36145,'ch-u-c':36148,'c-t-ti-n':77085,'m-i-n':4134,'luang-prabang':3677,'kuala-lumpur':315,bangkok:359,ipoh:1375,'chiang-mai':623,'phra-nakhon-si-ayutthaya':36030,penang:35926,melaka:62,'udon-thani':61716};
function ymd(n){return new Date(n*864e5).toISOString().slice(0,10)}
function tripComStayUrl(city,arrive,leave){
 const cid=TRIPCOM_CITY_IDS[city];
 if(!cid)return '';
 let url=`https://kr.trip.com/hotels/list?city=${cid}&adult=1&crn=1&curr=KRW&locale=ko-KR`;
 if(typeof arrive==='number'&&typeof leave==='number'&&Number.isFinite(arrive)&&Number.isFinite(leave)&&leave-arrive>=1){
  url+=`&checkin=${ymd(arrive)}&checkout=${ymd(leave)}`;
 }
 return url;
}
function kindOf(p){return GROUP_KEY[p?.group]||KIND_MAP[p?.kind]||'etc'}
function canPlanKind(k){return k==='see'||k==='eat'||k==='rent'}
function foldText(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
}
function normalizeSearchText(s){
 return foldText(String(s||'').replace(/찌/g,'치')).replace(/[\s\-·_]+/g,'');
}
function displayLocal(title,local){
 const t=String(title||'').trim(),l=String(local||'').trim();
 if(!l)return '';
 if(t&&t.toLowerCase()===l.toLowerCase())return '';
 return l;
}
function matchesCityQuery(c,query){
 const q=normalizeSearchText(String(query||'').trim());
 if(!q)return true;
 const hay=normalizeSearchText([c?.name,c?.alias,c?.latin,c?.country,c?.region,...(c?.knownFor||[])].filter(Boolean).join(' '));
 return hay.includes(q);
}
function stopCardId(stops,idx){
 const c=stops?.[idx]?.c;
 if(!c)return '';
 const first=stops.findIndex(s=>s&&s.c===c);
 return first===idx?`s-${c}`:`s-${c}-${idx}`;
}
function insertCityInStops(stops,id,getPt,atIdx,opts){
 const list=(stops||[]).map(s=>({...s}));
 if(!id)return {stops:list,inserted:false,idx:-1};
 if((id==='family'||!opts?.allowDuplicate)&&list.some(s=>s.c===id))return {stops:list,inserted:false,idx:-1};
 const insOpts=opts?{...opts,candCountry:opts.getCountry?opts.getCountry(id):(getPt(id)?.country||'')}:undefined;
 const rawIdx=atIdx!==null&&atIdx!==undefined?atIdx:bestInsertIndex(list,getPt(id),getPt,insOpts);
 const idx=Math.max(0,Math.min(list.length,rawIdx));
 list.splice(idx,0,{c:id,n:null,leg:null});
 list.forEach(s=>s.leg=null);
 if(list[idx+1]&&'night'in list[idx+1])delete list[idx+1].night;
 return {stops:list,inserted:true,idx};
}
function stepNights(cur,delta){
 if(delta>0)return cur===null||cur===undefined?1:cur+delta;
 if(delta<0){
  if(cur===null||cur===undefined||cur<=0)return null;
  return cur+delta;
 }
 return cur??null;
}
function toggleDayTrip(cur){return cur===0?null:0}
function legNight(stopNight,leg){
 if(stopNight===0||stopNight===1)return stopNight;
 return leg?.night?1:0;
}
function computeTimeline(stops,homeLeg,homeNight,cfg){
 let day=cfg.start,prev='home',seg={from:cfg.start,to:null,nights:0,move:0,open:0};
 const out=[],segs=[],fam=cfg.fam,legsOfFn=cfg.legsOf||(()=>[]);
 for(const s of stops||[]){
  const legs=legsOfFn(prev,s.c),idx=s.leg!=null&&legs[s.leg]?s.leg:defaultLegIndex(legs),leg=legs[idx],mv=legNight(s.night,leg);
  const r={s,legs,leg,legIdx:idx,prev,mv,arrive:day===null?null:day+mv};
  seg.move+=mv;
  if(s.c==='family'){seg.to=fam[0];seg.end=r.arrive;segs.push(seg);r.due=r.arrive;r.arrive=fam[0];r.leave=day=fam[1];seg={from:fam[1],to:null,nights:0,move:0,open:0}}
  else{if(s.n===null)seg.open++;else seg.nights+=s.n;r.leave=day=r.arrive===null||s.n===null?null:r.arrive+s.n}
  out.push(r);prev=s.c;
 }
 const legs=legsOfFn(prev,'home'),hIdx=homeLeg!=null&&legs[homeLeg]?homeLeg:defaultLegIndex(legs),hLeg=legs[hIdx],hMv=legNight(homeNight,hLeg);
 const home={legs,leg:hLeg,legIdx:hIdx,prev,mv:hMv,arrive:day===null?null:day+hMv};
 seg.move+=hMv;seg.to=cfg.end;segs.push(seg);
 for(const g of segs)g.left=g.to-g.from-g.move-g.nights;
 return{stops:out,home,segs};
}
function defaultBedPrice(D,cityCfg,allCities){
 if(typeof cityCfg?.bed==='number'&&Number.isFinite(cityCfg.bed)&&cityCfg.bed>0){
  return {krw:cityCfg.bed,count:0,mostlyNote:false,isCheapMedian:false,desc:'숙소는 보통 값으로 계산'};
 }
 const places=Object.values(D?.places||{});
 const cheap=places.filter(p=>p&&p.k==='bed'&&typeof p.krw==='number'&&Number.isFinite(p.krw)&&p.krw>0&&p.krw<=MAX_STAY_KRW);
 if(cheap.length>=3){
  const krw=Math.round(median(cheap.map(p=>p.krw)));
  const noteCnt=cheap.filter(p=>Boolean(p.priceNote)).length;
  const mostlyNote=noteCnt>cheap.length/2;
  const desc=`1만원 이하 숙소 ${cheap.length}곳의 가운데 값${mostlyNote?', 최저가라 날짜에 따라 오를 수 있음':''}`;
  return {krw,count:cheap.length,mostlyNote,isCheapMedian:true,desc};
 }
 const beds=D?.beds||[];
 if(beds.length){
  const krw=beds[Math.floor(beds.length/2)]||0;
  if(krw>0)return {krw,count:beds.length,mostlyNote:false,isCheapMedian:false,desc:'숙소는 보통 값으로 계산'};
 }
 const others=Object.values(allCities||{}).filter(x=>x&&x!==cityCfg&&x.id!==cityCfg?.id&&typeof x.bed==='number'&&Number.isFinite(x.bed)&&x.bed>0);
 const sameCountry=cityCfg?.country?others.filter(x=>x.country===cityCfg.country):[];
 const pool=sameCountry.length?sameCountry:others;
 if(pool.length){
  const krw=Math.round(median(pool.map(x=>x.bed)));
  const desc=sameCountry.length?`${cityCfg.country} 다른 도시 숙소 값 빌림`:'다른 도시 숙소 값 빌림';
  return {krw,count:pool.length,mostlyNote:false,isCheapMedian:false,borrowed:true,desc};
 }
 return {krw:15000,count:0,mostlyNote:false,isCheapMedian:false,borrowed:true,desc:'다른 도시 숙소 값 빌림'};
}
function missingBudgetItems(tl,cities,nameOf){
 const items=[];
 const nm=typeof nameOf==='function'?nameOf:c=>c==='home'?'한국':(cities?.[c]?.name||c);
 const legAlt=legs=>{
  const alt=(legs||[]).find(l=>l&&typeof l.krw==='number'&&Number.isFinite(l.krw)&&l.krw>0);
  if(!alt)return '';
  return isFlight(alt)?`비행기로 가면 약 ${won(alt.krw)}`:`${alt.how}로 가면 약 ${won(alt.krw)}`;
 };
 (tl?.stops||[]).forEach((r,i)=>{
  if(!r.leg?.krw){
   items.push({type:'leg',idx:i,targetId:`leg-${i}`,label:`${nm(r.prev)} → ${nm(r.s.c)} 이동비`,altText:legAlt(r.legs)});
  }
  if(r.s.c!=='family'&&r.s.n&&!cities?.[r.s.c]?.data){
   items.push({type:'city',id:r.s.c,idx:i,targetId:stopCardId((tl?.stops||[]).map(x=>x.s),i),label:`${nm(r.s.c)} 생활비`,altText:''});
  }
 });
 if(tl?.home&&!tl.home.leg?.krw){
  items.push({type:'leg',idx:'home',targetId:'leg-home',label:`${nm(tl.home.prev)} → 한국 이동비`,altText:legAlt(tl.home.legs)});
 }
 return items;
}
function seeGroup(tier){
 if(tier===1)return '여기에만 있는 곳';
 if(tier===2)return '이 도시다운 곳';
 return '그 밖의 볼 곳';
}
function seePin(tier,zoom,opts={}){
 if(opts?.hot||opts?.day)return 'name';
 if(zoom<=10)return 'dot'; // 도시끼리 보는 거리에서는 근처 도시가 먼저 보인다
 if(zoom<14)return tier===1?'photo':'dot';
 if(zoom<15)return tier===1?'name':tier===2?'photo':'dot';
 return 'name';
}
function hours(p,wd){
 const d=W[wd];
 if((p?.closed||[]).includes(d)||(p?.only&&!p.only.includes(d)))return [];
 if(!p?.hours)return null;
 if(p.hours==='24시간')return [[0,24]];
 let dayOut=null;
 const gen=[];
 for(const part of p.hours.split(' / ')){
  const m=part.match(/^([월화수목금토일·]+)\s+(.*)$/);
  if(m){if(m[1].split('·').includes(d))dayOut=m[2]}
  else gen.push(part);
 }
 if(dayOut)return dayOut.split(', ');
 if(gen.length)return gen.flatMap(x=>x.split(', '));
 return null;
}
function parseKrw(input){
 const s=String(input??'').replace(/[\s,원₩]/g,'');
 if(!s||!/^\d+(?:\.\d+)?$/.test(s))return null;
 const n=Number(s);
 if(!Number.isFinite(n)||n<=0)return null;
 return Math.round(n);
}
function isShortMapUrl(input){
 return /(?:maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(String(input||''));
}
const SHOP_KEEP_UPPER=new Set(['CN','CN1','CN2','CN3','Q1','Q2','Q3','Q4','Q5','Q6','Q7','Q8','Q9','Q10','D1','D2','D3','D4','D5','D7','PMH','HA','HCM','HCMC','TPHCM','BKK','NK','JMN','BKB','BSR','KMV','SW','DL','MR','E8','HL','JJ','JN','BR','DC','EZ','BKC']);
function titleCaseShop(s){
 const letters=s.replace(/[^\p{L}]/gu,'');
 if(letters.length<8||/\p{Ll}/u.test(letters))return s;
 return s.replace(/[\p{L}0-9]+/gu,w=>{
  if(SHOP_KEEP_UPPER.has(w.toUpperCase())||/^\d/.test(w))return w.toUpperCase();
  return w[0].toUpperCase()+w.slice(1).toLowerCase();
 });
}
const SHOP_GENERIC_RE=/^(?:cho\s+thue|thue|dich\s+vu|xe\s+may(?:\s+dien)?|tu\s+lai|gia\s+re|tu\s+\d+k\/ngay|chat\s+luong|uy\s+tin|giao(?:\s+(?:xe|nhan))?\s+tan\s+noi|ship\s+tan\s+noi|mien\s+phi|khong\s+bang\s+lai|thang|tai|gan|va|24\/24|24\/7|sai\s+gon|saigon|ho\s+chi\s+minh(?:\s+city)?|tp\.?\s*hcm|tphcm|tp|hcm|hcmc|bangkok|bkk|motorbike(?:s)?|motorcycle(?:s)?|scooter(?:s)?|bike(?:s)?|e-?bike|bigbike|car|rental(?:s)?|for\s+rent|rent(?:\s+a)?|sale(?:s)?|repair(?:s)?|shop|agency|service(?:s)?|no\s+license\s+needed|50cc|and|&|in|[\s,._-]+)+$/i;
const SHOP_NON_LATIN_GEN=/(?:スクーターレンタル|バイクレンタル|스쿠터\s*대여|오토바이\s*대여|摩托車租賃|摩托车租赁|摩托车出租|прокат\s+\S+|аренда\s+\S+|มอเตอร์ไซค์เช่า|เช่ารถมอเตอร์ไซค์|กรุงเทพ)/gi;
function extractShopDistrict(seg){
 const m=seg.match(/\b(Quận\s*\d+|Q\.?\s*\d+|Gò\s*Vấp|Bình\s*Thạnh|Bình\s*Tân|Thủ\s*Đức|Tân\s*Bình|Phú\s*Nhuận|Bến\s*Thành|Sân\s*Bay\s*Tân\s*Sơn\s*Nhất)\b/i);
 return m?m[1].replace(/\s+/g,' ').trim():'';
}
function isGenericShopSeg(seg){
 const cleaned=foldText(seg.replace(SHOP_NON_LATIN_GEN,' ')).replace(/[.,!?;:()[\]]/g,' ').replace(/\s+/g,' ').trim();
 if(!cleaned)return true;
 return SHOP_GENERIC_RE.test(cleaned);
}
function shortShop(name){
 const orig=String(name||'').trim();
 if(!orig)return '';
 let s=orig.replace(/\(([^)]*)\)/g,(m,inner)=>{
  if(/branch/i.test(inner))return m;
  return isGenericShopSeg(inner)?' ':m;
 });
 s=s.replace(SHOP_NON_LATIN_GEN,' ');
 s=s.replace(/\s*[.,]\s*$/,'').replace(/\s+/g,' ').trim();
 const rawParts=s.split(/\s*(?:\s[-–—]\s|\s\/\s|\s•\s|\s\|\s)\s*/).map(x=>x.replace(/^[.,\s]+|[.,\s]+$/g,'')).filter(Boolean);
 const kept=[];
 const districts=[];
 for(let part of rawParts){
  part=part.replace(/^(?:cho\s+)?thuê\s+xe\s+máy(?:\s+điện)?(?:\s+giá\s+rẻ)?[_\s]+(?=[A-Z0-9])/i,'').replace(/^motorbike\s+for\s+rent[_\s]+/i,'').trim();
  if(!part)continue;
  if(isGenericShopSeg(part)){
   const distName=extractShopDistrict(part);
   if(distName)districts.push(distName);
   continue;
  }
  const distOnly=extractShopDistrict(part);
  if(distOnly){
   const withoutDist=part.replace(new RegExp(distOnly.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),'').trim();
   if(isGenericShopSeg(withoutDist)){districts.push(distOnly);continue}
  }
  kept.push(part);
 }
 if(!kept.length)return orig;
 let out=kept.join(' - ');
 if(districts.length){
  const d0=districts[0];
  if(!foldText(out).includes(foldText(d0)))out=`${out} - ${d0}`;
 }
 out=out.replace(/\s+/g,' ').replace(/\s*,\s*$/,'').trim();
 out=titleCaseShop(out);
 return out||orig;
}
function shopNames(list){
 const raw={};
 const counts={};
 for(const p of list||[]){
  if(!p?.id)continue;
  const sh=shortShop(p.name);
  raw[p.id]=sh;
  const k=foldText(sh);
  counts[k]=(counts[k]||0)+1;
 }
 const out={};
 for(const p of list||[]){
  if(!p?.id)continue;
  const sh=raw[p.id];
  out[p.id]=counts[foldText(sh)]>1?p.name:sh;
 }
 return out;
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
 const dec=s.replace(/%2[cC]/g,',').replace(/%20/g,' ');
 // Google Maps URL: !3dLAT!4dLNG
 let m=dec.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Google Maps URL: @LAT,LNG
 m=dec.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Google Maps URL: /maps/search/LAT,+LNG or /maps/place/LAT,LNG
 m=dec.match(/\/maps\/(?:search|place)\/(-?\d+(?:\.\d+)?),[\s+]*(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Google Maps URL: ?q=LAT,LNG or &ll=LAT,LNG or &query=LAT,LNG or &destination=LAT,LNG
 m=dec.match(/[?&](?:q|ll|query|destination)=(-?\d+(?:\.\d+)?)[,\s+]+(-?\d+(?:\.\d+)?)/);
 if(m)return ok(m[1],m[2]);
 // Plain "lat, lng" or "(lat, lng)" or "lat lng"
 m=dec.match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*\)?$/);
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
function storyLabel(layer,place){
 if(!layer)return '';
 if(layer.pin){
  const nm=place?.name||'';
  return nm.split('(')[0].replace('왕궁과 왓프라깨우','왕궁').trim();
 }
 return layer.label||'';
}
function hasMissingItem(p,what){return Array.isArray(p?.missing)&&p.missing.some(m=>m&&m.what===what)}
function missingText(p){
 const hint=p?.phone?'전화로 묻습니다.':p?.web?'누리집에서 확인합니다.':'';
 return hint?`못 찾았습니다. ${hint}`:'못 찾았습니다.';
}
const CUR_UNITS={싱가포르달러:1130,밧:39.5,동:0.055,링깃:350,낍:0.066,달러:1450,리엘:1450/4000};
function fmtPriceStr(s){return String(s).replace(/\d+/g,x=>Number(x)>=1000?Number(x).toLocaleString():x)}
function fmtCurVal(n,cur){return (cur==='밧'&&n<1000?String(n):Number(n).toLocaleString())+(cur||'밧')}
function feeLine(f,cur,unit){
 const who=f.who?f.who+' ':'';
 if(f.n===0)return /무료/.test(who)?who.trim():`${who}무료`.trim();
 const fcur=f.cur||cur;
 const funit=f.cur?(CUR_UNITS[f.cur]||unit):unit;
 const local=fmtCurVal(f.n,fcur);
 const w=funit?` (${won(Math.round(f.n*funit))})`:'';
 return `${who}${local}${w}`;
}
function priceText(p,ctx={}){
 const k=kindOf(p),cur=ctx.cur||'밧';
 if(k==='bed')return p.fee?`1박 ${p.fee}`:'';
 if(k==='eat')return p.fee||(p.menu?.length?`${fmtPriceStr(p.menu[0].price)}${p.menu[0].cur||cur}`:'');
 if(k==='see'){
  if(p.pass)return p.fee||''; // 통합권으로 들어가는 곳. 따로 사는 표 값은 아래 '요금' 줄에 나온다
  if(Array.isArray(p.fees)&&p.fees.length){
   const adult=p.fees.find(f=>/외국인/.test(f.who||''))||p.fees.find(f=>/어른/.test(f.who||''))||p.fees[0];
   return adult.n===0?'무료':fmtCurVal(adult.n,adult.cur||cur);
  }
  return p.fee||'';
 }
 return p.fee||'';
}
function reviewCount(p){
 if(typeof p?.reviewCount==='number'&&Number.isFinite(p.reviewCount)&&p.reviewCount>0)return p.reviewCount;
 if(typeof p?.reviews==='number'&&Number.isFinite(p.reviews)&&p.reviews>0)return p.reviews;
 return 0;
}
function eatRatingText(p){
 const r=p?.rating?String(p.rating).split(' ')[0]:'';
 const cnt=reviewCount(p);
 if(r&&cnt)return `${r} · 후기 ${cnt.toLocaleString()}`;
 if(r)return r;
 if(cnt)return `후기 ${cnt.toLocaleString()}`;
 return '';
}
function placeView(p,ctx={}){
 const K=kindOf(p),cur=ctx.cur||'밧',unit=ctx.unit||39.5,rents=ctx.rents||[],cityName=ctx.cityName||'';
 const title=(K==='rent'?(ctx.shortName||shortShop(p.name)):p.name)||'';
 const local=K==='rent'?(title!==p.name?p.name:displayLocal(title,p.local)):displayLocal(title,p.local);
 const sub=[p.area,p.kind].filter(Boolean).join(' · ');
 const price=priceText(p,ctx);
 const priceWon=p.v&&K!=='bed'?won(p.v):'';
 const hoursCore=K!=='bed'&&p.hours?p.hours:'';
 const closedCore=[p.status||'',(p.closed||[]).length?`${p.closed.join('·')} 쉼`:''].filter(Boolean).join(' · ');
 const rating=K==='eat'?[eatRatingText(p)].filter(Boolean):[p.rating&&`구글 ${p.rating}`].filter(Boolean);
 const look=K==='eat'?[]:(p.look||[]).map(x=>typeof x==='string'?x:x.text).filter(Boolean);
 const menu=(p.menu||[]).map(m=>{const mc=m.cur||cur,mu=m.cur?(CUR_UNITS[m.cur]||unit):unit;return {name:m.name,local:`${fmtPriceStr(m.price)}${mc}`,won:`${won(parseFloat(String(m.price).replace(/,/g,''))*mu)}${String(m.price).includes('~')?'부터':''}`}});
 const rows=[];
 const add=(label,value,extra)=>{if(value)rows.push({label,value,...(extra||{})})};
 if(K==='eat'){
  add('주소',p.address);
  return {id:p.id,kind:K,title,local,sub,price,priceWon,hoursCore,closedCore,rating,award:p.award||'',why:p.why||'',core:[],text:'',tale:[],back:[],look:[],menu,rows,reviews:[]};
 }
 add('음식',p.dish);
 if(K==='see'){
  if(Array.isArray(p.fees)&&(p.fees.length>(p.pass?0:1)||/[(]|\d|척|대|팀|그룹/.test(p.fees[0]?.who||'')))add('요금',p.fees.map(f=>feeLine(f,cur,unit)).join('\n'),{multiline:true});
  else if(hasMissingItem(p,'요금'))add('요금',missingText(p));
 }
 if(K==='rent'){
  add('대여료',p.price);
  add('보증금',p.deposit);
  add('나이',p.minAge?`${p.minAge}세부터`:'');
  add('다닐 곳',p.outside);
 }
 if(p.facts?.length)add('알아 둘 것',p.facts.join('\n'),{facts:p.facts});
 if(K!=='bed'&&!p.hours&&hasMissingItem(p,'시간')){
  add('시간',missingText(p));
 }
 add('여는 날',(p.only||[]).join(', '));
 add('주소',p.address);
 add('전화',p.phone);
 return {id:p.id,kind:K,title,local,sub,price,priceWon,hoursCore,closedCore,rating,award:p.award||'',why:p.why||'',learn:p.learn||null,core:p.core||[],text:p.text||'',tale:p.tale||[],back:p.back||[],look,menu,rows,reviews:Array.isArray(p.reviews)?p.reviews:[]};
}

function pickTripLabelDir(q,cw,ch,put,mapSize,avoidBoxes){
 const dirs=[
  ['',q.x+cw/2-14,q.y],
  ['lf',q.x-cw/2+14,q.y],
  ['up',q.x,q.y-ch/2-12],
  ['dn',q.x,q.y+ch/2+12]
 ];
 const ov=(a,b)=>Math.abs(a[0]-b[0])<(a[2]+b[2])/2&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2;
 const inBounds=box=>!mapSize||(box[0]-box[2]/2>=4&&box[0]+box[2]/2<=mapSize.w-4&&box[1]-box[3]/2>=4&&box[1]+box[3]/2<=mapSize.h-4);
 const hitsAvoid=box=>(avoidBoxes||[]).some(a=>ov(a,box));
 const hitsPut=box=>(put||[]).some(p=>ov(p,box));
 for(const c of dirs){const b=[c[1],c[2],cw,ch];if(inBounds(b)&&!hitsAvoid(b)&&!hitsPut(b))return c}
 return null;
}
function findPlaceDay(days,id){
 if(!Array.isArray(days)||!id)return -1;
 return days.findIndex(d=>Array.isArray(d?.ids)&&d.ids.includes(id));
}
function movePlaceToDay(days,id,toIdx){
 const list=(days||[]).map(d=>({...d,ids:[...(d?.ids||[])]}));
 if(!id||!list.length)return {days:list,fromIdx:-1,toIdx:-1,changed:false};
 const fromIdx=findPlaceDay(list,id);
 if(toIdx==='new'){
  if(fromIdx>=0)list[fromIdx].ids=list[fromIdx].ids.filter(x=>x!==id);
  const lastWd=list.at(-1)?.wd??0;
  list.push({wd:(lastWd+1)%7,ids:[id]});
  return {days:list,fromIdx,toIdx:list.length-1,changed:true};
 }
 if(toIdx===-1||toIdx===null||toIdx===undefined){
  if(fromIdx<0)return {days:list,fromIdx:-1,toIdx:-1,changed:false};
  list[fromIdx].ids=list[fromIdx].ids.filter(x=>x!==id);
  return {days:list,fromIdx,toIdx:-1,changed:true};
 }
 const target=Math.max(0,Math.min(list.length-1,Number(toIdx)));
 if(fromIdx===target)return {days:list,fromIdx,toIdx:target,changed:false};
 if(fromIdx>=0)list[fromIdx].ids=list[fromIdx].ids.filter(x=>x!==id);
 list[target].ids.push(id);
 return {days:list,fromIdx,toIdx:target,changed:true};
}
function clusterPins(points,radiusPx=36){
 const out=[],clusters=[];
 const r2=radiusPx*radiusPx;
 for(const pt of points||[]){
  if(!pt)continue;
  if(pt.locked){
   out.push({members:[pt],x:pt.x,y:pt.y,isCluster:false});
   continue;
  }
  let best=null,bestD2=r2;
  for(const cl of clusters){
   const dx=pt.x-cl.x,dy=pt.y-cl.y,d2=dx*dx+dy*dy;
   if(d2<=bestD2){bestD2=d2;best=cl}
  }
  if(best){
   best.members.push(pt);
   const n=best.members.length;
   best.x=best.x+(pt.x-best.x)/n;
   best.y=best.y+(pt.y-best.y)/n;
   best.isCluster=true;
  }else{
   const cl={members:[pt],x:pt.x,y:pt.y,isCluster:false};
   clusters.push(cl);
   out.push(cl);
  }
 }
 return out;
}
function calcCityCost(C,D,p,n,custom,allCities){
 const pl=D.places,rawIds=[...new Set(p.days.flatMap(d=>d.ids))],ids=rawIds.filter(i=>pl[i]),placed=rawIds.filter(i=>pl[i]||String(i).startsWith('rent-')).length,N=n??0,isDayTrip=n===0,base=(custom||[]).find(x=>x.id===p.base)||pl[p.base],defBed=defaultBedPrice(D,C,allCities),bed=base?.krw||defBed.krw;
 const eats=ids.filter(i=>pl[i].k==='eat'),known=eats.filter(i=>pl[i].v),see=ids.filter(i=>pl[i].k==='see'),ps=C.pass,pd=ps?p.days.filter(d=>d.ids.some(i=>pl[i]&&ps.ids.includes(i))).length:0,step=pd?ps.steps.find(s=>s[0]>=pd)||ps.steps.at(-1):null;
 const mealKrw=Number.isFinite(C.mealKrw)?C.mealKrw:0;
 const hasBike=Boolean(C.bike)&&Number.isFinite(C.bikeKrw)&&C.bikeKrw>0;
 const bikeKrw=hasBike?C.bikeKrw:0;
 const bikeMax=isDayTrip?1:N;
 const meals=known.filter(i=>pl[i].meal).length,rest=Math.max(0,N*3-meals),food=rest*mealKrw+known.reduce((a,i)=>a+pl[i].v,0),fee=see.reduce((a,i)=>a+(pl[i].v||0),0)+(step?step[2]:0),bikeN=hasBike?Math.min(p.bike??N,bikeMax):0;
 const unknown=[...see.filter(i=>pl[i].v==null&&!ps?.ids.includes(i)),...eats.filter(i=>!pl[i].v)].map(i=>pl[i].name);
 const bedDesc=isDayTrip?'당일치기 (숙소 없음)':`${base?`${base.name} ${base.priceNote?'최저 ':''}`:`${defBed.desc} · `}${bed.toLocaleString()}원 × ${N}박`;
 const foodDesc=isDayTrip&&!known.length?'당일치기 (담은 식당 없음)':`${known.length?`담은 식당 ${known.length}곳 + `:''}한 끼 ${C.meal} × ${rest}끼`;
 const rows=[['숙소',bed*N,bedDesc],['밥',food,foodDesc]];
 if(hasBike)rows.push(['오토바이',bikeN*bikeKrw,`하루 ${C.bike} × ${bikeN}일`]);
 rows.push(['입장료',fee,see.length?`담은 볼 곳 ${see.length}곳${step?`, 앙코르 ${step[0]}일권 ${step[1]}`:''}`:'담은 볼 곳 없음']);
 return{rows,sum:rows.reduce((a,r)=>a+r[1],0),perDay:bed+3*mealKrw+bikeKrw,unknown,bikeN,bikeMax,N,placed,defBed};
}
const MAP_ZOOM_OPTS={zoomSnap:0,zoomDelta:0.5};
function wheelEventToZoomDelta(e){
 let dy=Number(e?.deltaY)||0;
 if(!dy)return 0;
 if(e.deltaMode===1)dy*=40;
 else if(e.deltaMode===2)dy*=800;
 if(e.ctrlKey)return Math.max(-0.5,Math.min(0.5,-dy/100));
 return Math.max(-0.5,Math.min(0.5,-dy/360));
}
function stripHl(s){
 return String(s??'').replace(/==([^=\n]*?)==/g,'$1');
}
function cleanRemovedLinks(s){
 return String(s??'').replace(/\(\s*\)/g,'').replace(/\s+([.,)])/g,'$1').replace(/ {2,}/g,' ').trim();
}
function shortXrefTitle(title){
 return String(title??'').split(/\s*(?:—|–|:)\s*/)[0].trim();
}
function extractParenXrefs(text){
 const refs=[];
 const cleaned=String(text??'').replace(/\s*\(\s*(\[\[(?:country|city):[^\]]+\]\](?:\s*[,·;]\s*\[\[(?:country|city):[^\]]+\]\])*)\s*\)/g,(_,inner)=>{
  inner.replace(/\[\[(country|city):([^\]]+)\]\]/g,(__,scope,id)=>{
   refs.push({scope,id:id.trim()});
   return '';
  });
  return '';
 });
 return {text:refs.length?cleanRemovedLinks(cleaned):cleaned,refs};
}
const TripLogic={TRIPCOM_CITY_IDS,ymd,tripComStayUrl,km,dist,won,CUR_UNITS,MAP_ZOOM_OPTS,wheelEventToZoomDelta,mergeCities,isFlight,defaultLegIndex,isLegacyDefaultState,migrateState,detourKm,routeRankOf,bestInsertIndex,sortCandidatesForGap,median,isFamilyCity,filterGapCandidates,eulReul,kindOf,canPlanKind,MAX_STAY_KRW,CUSTOM_STAYS_KEY,foldText,normalizeSearchText,displayLocal,matchesCityQuery,stopCardId,insertCityInStops,stepNights,toggleDayTrip,legNight,computeTimeline,defaultBedPrice,missingBudgetItems,seeGroup,seePin,hours,parseKrw,isShortMapUrl,shortShop,shopNames,isVisibleStay,parseLatLng,customStayToPlace,loadCustomStaysMap,getCustomStays,saveCustomStay,deleteCustomStay,resolveStoryLabels,storyLabel,pickTripLabelDir,hasMissingItem,missingText,fmtPriceStr,fmtCurVal,feeLine,priceText,reviewCount,eatRatingText,placeView,findPlaceDay,movePlaceToDay,clusterPins,calcCityCost,stripHl,cleanRemovedLinks,shortXrefTitle,extractParenXrefs};
if(typeof module!=='undefined'&&module.exports)module.exports=TripLogic;

/* 브라우저 실행부 */
if(typeof window!=='undefined'&&typeof document!=='undefined'){
var T=window.TRIP;
T.cities=mergeCities(T.cities,window.CITIES||[]);
var CITY=(c=>T.cities[c]?.data?c:null)(new URLSearchParams(location.search).get('c'));
var $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
var phone=()=>innerWidth<=860;
function createOverlayHistory(stateKey,onBack){
 let active=false,pendingPop=false,reopenName=null;
 if(history.state?.[stateKey]){try{history.replaceState(null,'',location.href)}catch{}}
 const push=name=>{
  if(pendingPop){reopenName=name;return}
  if(!active){
   try{history.pushState({[stateKey]:name},'',location.href);active=true}catch{}
  }else{
   try{history.replaceState({[stateKey]:name},'',location.href)}catch{}
  }
 };
 const pop=()=>{
  reopenName=null;
  if(active){
   active=false;
   pendingPop=true;
   try{history.back()}catch{pendingPop=false}
  }
 };
 const replaceTo=target=>{
  reopenName=null;
  const url=new URL(target,location.href).href;
  const sameDoc=url.split('#')[0]===location.href.split('#')[0];
  if(active){
   active=false;
   if(sameDoc){
    const oldUrl=location.href;
    try{history.replaceState(null,'',url)}catch{location.replace(url);return}
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:oldUrl,newURL:url}));
   }else{
    location.replace(url);
   }
   return;
  }
  if(sameDoc){
   const hash=new URL(url).hash;
   if(location.hash===hash)window.dispatchEvent(new HashChangeEvent('hashchange'));
   else location.hash=hash;
  }else{
   location.href=url;
  }
 };
 window.addEventListener('popstate',()=>{
  if(pendingPop){
   pendingPop=false;
   if(reopenName){const n=reopenName;reopenName=null;push(n)}
   return;
  }
  if(active){
   active=false;
   onBack?.();
  }
 });
 return {push,pop,replaceTo,isActive:()=>active};
}
let tt;var toast=(t,opts={})=>{const e=$('#toast');if(!e)return;clearTimeout(tt);e.innerHTML='';const sp=document.createElement('span');sp.textContent=t;e.appendChild(sp);if(opts.actionLabel&&opts.onAction){const b=document.createElement('button');b.type='button';b.className='t-act';b.textContent=opts.actionLabel;b.onclick=()=>{clearTimeout(tt);e.classList.remove('on');opts.onAction()};e.appendChild(b)}e.classList.add('on');tt=setTimeout(()=>e.classList.remove('on'),opts.ms||2200)};

/* 테마 초기화·토글·시스템 추적 */
const THEME_KEY='trip-drafts-theme';
const THEME_SUN_SVG='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5"/><path d="M10 2.5v2M10 15.5v2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M2.5 10h2M15.5 10h2M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4"/></svg>';
const THEME_MOON_SVG='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.8 12.6A6.5 6.5 0 0 1 7.4 4.2a6.5 6.5 0 1 0 8.4 8.4z"/></svg>';
const _themeSubs=new Set();
const _mapRegistry=new Set();
const _themeMq=typeof window.matchMedia==='function'?window.matchMedia('(prefers-color-scheme: dark)'):null;
const _readSavedTheme=()=>{try{const v=localStorage.getItem(THEME_KEY);return v==='dark'||v==='light'?v:null}catch{return null}};
const _resolveTheme=()=>_readSavedTheme()||(_themeMq?.matches?'dark':'light');
function _applyTheme(mode,notify=true){
 const dark=mode==='dark';
 document.documentElement.dataset.theme=dark?'dark':'light';
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=dark?'#0b0c0d':'#ffffff';
 for(const b of document.querySelectorAll('.theme-btn')){
  b.setAttribute('aria-pressed',String(dark));
  b.setAttribute('aria-label',dark?'라이트 모드로 전환':'다크 모드로 전환');
  b.title=dark?'라이트 모드로 전환':'다크 모드로 전환';
  b.innerHTML=dark?THEME_SUN_SVG:THEME_MOON_SVG;
 }
 if(notify){
  for(const m of _mapRegistry)m._refreshTheme?.();
  for(const fn of _themeSubs){try{fn(dark?'dark':'light')}catch{}}
 }
}
_applyTheme(_resolveTheme(),false);
if(_themeMq){
 const onSys=()=>{if(!_readSavedTheme())_applyTheme(_themeMq.matches?'dark':'light',true)};
 if(typeof _themeMq.addEventListener==='function')_themeMq.addEventListener('change',onSys);
 else if(typeof _themeMq.addListener==='function')_themeMq.addListener(onSys);
}
window.TripTheme={
 get:()=>document.documentElement.dataset.theme==='dark'?'dark':'light',
 isDark:()=>document.documentElement.dataset.theme==='dark',
 set(mode){
  const m=mode==='dark'?'dark':'light';
  try{localStorage.setItem(THEME_KEY,m)}catch{}
  _applyTheme(m,true);
 },
 toggle(){this.set(this.isDark()?'light':'dark')},
 subscribe(fn){if(typeof fn==='function')_themeSubs.add(fn);return()=>_themeSubs.delete(fn)},
 mountToggle(btn){
  if(!btn)return;
  _applyTheme(this.get(),false);
  btn.addEventListener('click',()=>this.toggle());
 }
};

/* 전체화면 토글: 일반 브라우저 탭에서 Fullscreen API 지원 시 노출 (PWA standalone/미지원 환경에서는 숨김) */
const FS_ENTER_SVG='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5V4a.5.5 0 0 1 .5-.5h3.5M12.5 3.5H16a.5.5 0 0 1 .5.5v3.5M16.5 12.5V16a.5.5 0 0 1-.5.5h-3.5M7.5 16.5H4a.5.5 0 0 1-.5-.5v-3.5"/></svg>';
const FS_EXIT_SVG='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 3.5V7a.5.5 0 0 1-.5.5H3.5M16.5 7.5H13a.5.5 0 0 1-.5-.5V3.5M12.5 16.5V13a.5.5 0 0 1 .5-.5h3.5M3.5 12.5H7a.5.5 0 0 1 .5.5v3.5"/></svg>';
const _fsRoot=document.documentElement;
const _fsReq=()=>_fsRoot.requestFullscreen||_fsRoot.webkitRequestFullscreen;
const _fsExit=()=>document.exitFullscreen||document.webkitExitFullscreen;
const _fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
const _isStandalone=()=>Boolean(window.navigator?.standalone||(typeof window.matchMedia==='function'&&(window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches)));
const _fsSupported=()=>Boolean((document.fullscreenEnabled??document.webkitFullscreenEnabled??true)&&typeof _fsReq()==='function'&&!_isStandalone());
function _syncFsBtns(){
 const sup=_fsSupported();
 const active=Boolean(_fsEl());
 for(const b of document.querySelectorAll('.fs-btn')){
  b.hidden=!sup;
  b.setAttribute('aria-pressed',String(active));
  const label=active?'전체화면 나가기':'전체화면으로 보기';
  b.setAttribute('aria-label',label);
  b.title=label;
  b.innerHTML=active?FS_EXIT_SVG:FS_ENTER_SVG;
 }
}
function _onFsChange(){
 _syncFsBtns();
 const refresh=()=>{for(const m of _mapRegistry){try{m.invalidateSize({animate:false})}catch{}}};
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(refresh);
 setTimeout(refresh,150);
}
document.addEventListener('fullscreenchange',_onFsChange);
document.addEventListener('webkitfullscreenchange',_onFsChange);
window.TripFullscreen={
 isSupported:_fsSupported,
 isActive:()=>Boolean(_fsEl()),
 enter(){
  const req=_fsReq();
  if(typeof req!=='function')return Promise.resolve();
  try{
   const p=req.call(_fsRoot,{navigationUI:'hide'});
   if(p&&typeof p.catch==='function'){
    return p.catch(()=>{try{const p2=req.call(_fsRoot);return p2&&typeof p2.catch==='function'?p2.catch(()=>{}):undefined}catch{}});
   }
  }catch{
   try{const p2=req.call(_fsRoot);if(p2&&typeof p2.catch==='function')return p2.catch(()=>{})}catch{}
  }
  return Promise.resolve();
 },
 exit(){
  const ex=_fsExit();
  if(typeof ex!=='function'||!_fsEl())return Promise.resolve();
  try{
   const p=ex.call(document);
   if(p&&typeof p.catch==='function')return p.catch(()=>{});
  }catch{}
  return Promise.resolve();
 },
 toggle(){return this.isActive()?this.exit():this.enter()},
 mountToggle(btn){
  if(!btn)return;
  _syncFsBtns();
  btn.addEventListener('click',()=>this.toggle());
 }
};

/* 지도 바탕: OpenFreeMap liberty/dark 벡터(한국어 이름표) + Esri 위성 + Esri/CartoDB 래스터 폴백 */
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
function applyDarkMapPaint(copy,isMajorRail){
 if(isMajorRail)return;
 const type=copy.type;
 const id=String(copy.id||'').toLowerCase();
 const sl=String(copy['source-layer']||'').toLowerCase();
 const hint=`${id} ${JSON.stringify(copy.filter||'')}`.toLowerCase();
 const p={...(copy.paint||{})};
 const ensureOpacity=(k,minVal=0.85,nextVal=1)=>{
  if(typeof p[k]==='number'&&p[k]<minVal)p[k]=nextVal;
 };
 if(type==='background'){
  p['background-color']='#1a1d20';
  copy.paint=p;
  return;
 }
 if(sl==='water'||sl==='waterway'){
  if(type==='fill'){
   p['fill-color']='#17384a';
   ensureOpacity('fill-opacity',0.9,1);
  }else if(type==='line'){
   p['line-color']='#17384a';
   ensureOpacity('line-opacity',0.85,1);
  }
  copy.paint=p;
  return;
 }
 if(sl==='park'||sl==='landcover'||sl==='landuse'){
  if(type==='fill'){
   const isGreen=sl==='park'||sl==='landcover'||/wood|forest|grass|park|green|scrub|meadow|cemetery|garden|wetland/.test(hint);
   p['fill-color']=isGreen?'#1c2b23':(/ice|glacier|snow/.test(hint)?'#23292e':'#1e2226');
   ensureOpacity('fill-opacity',0.6,0.8);
  }else if(type==='line'){
   p['line-color']='#26382e';
   ensureOpacity('line-opacity',0.6,0.8);
  }
  copy.paint=p;
  return;
 }
 if(sl==='building'){
  if(type==='fill'){
   p['fill-color']='#22262a';
   if('fill-outline-color'in p)p['fill-outline-color']='#16191c';
   ensureOpacity('fill-opacity',0.7,0.85);
  }else if(type==='fill-extrusion'){
   p['fill-extrusion-color']='#22262a';
   ensureOpacity('fill-extrusion-opacity',0.6,0.75);
  }
  copy.paint=p;
  return;
 }
 if(sl==='transportation'||sl==='aeroway'){
  if(type==='line'){
   if(/casing|outline/.test(id)){
    p['line-color']='#111417';
   }else if(/ferry/.test(hint)){
    p['line-color']='#356078';
   }else if(/rail|transit/.test(hint)){
    p['line-color']='#49515a';
   }else if(sl==='aeroway'){
    p['line-color']='#454c54';
   }else if(/motorway|trunk|primary/.test(hint)){
    p['line-color']='#626b75';
   }else if(/secondary|tertiary/.test(hint)){
    p['line-color']='#454c54';
   }else{
    p['line-color']='#343a40';
   }
   ensureOpacity('line-opacity',0.85,1);
  }else if(type==='fill'){
   p['fill-color']=sl==='aeroway'?'#252a30':'#343a40';
   ensureOpacity('fill-opacity',0.7,0.9);
  }
  copy.paint=p;
  return;
 }
 if(sl==='boundary'){
  if(type==='line'){
   const isCountry=/country|admin_2|"2"|,2\]/.test(hint)&&!/state|province|subnational|admin_4/.test(hint);
   p['line-color']=isCountry?'#7a838c':'#555d66';
   if(isCountry)p['line-opacity']=0.9;
   else ensureOpacity('line-opacity',0.6,0.75);
  }
  copy.paint=p;
  return;
 }
 if(type==='symbol'&&(copy.layout?.['text-field']||'text-color'in p)){
  if(sl==='water_name'||sl==='waterway'||/water|ocean|sea|river|lake/.test(id)){
   p['text-color']='#7fb3cc';
  }else if(sl==='transportation_name'||/road|street|highway|motorway|path|transportation/.test(id)){
   p['text-color']='#98a1aa';
  }else if(sl==='place'){
   p['text-color']=/country|continent|state|province|capital|city|town/.test(hint)?'#e6eaee':'#b4bcc4';
  }else{
   p['text-color']='#b4bcc4';
  }
  p['text-halo-color']='#121518';
  if(!(typeof p['text-halo-width']==='number'&&p['text-halo-width']>=1.2)){
   p['text-halo-width']=1.4;
  }
  ensureOpacity('text-opacity',0.85,1);
  copy.paint=p;
 }
}
const _mapStylePromises={};
function loadMapStyle({overview=false,dark=false}={}){
 const theme=dark?'dark':'light';
 const key=`${theme}:${overview?'overview':'full'}`;
 if(!_mapStylePromises[key]){
  const rawKey=`raw:${theme}`;
  if(!_mapStylePromises[rawKey]){
   const url=dark?'https://tiles.openfreemap.org/styles/dark':'https://tiles.openfreemap.org/styles/liberty';
   _mapStylePromises[rawKey]=fetch(url).then(r=>{if(!r.ok)throw new Error('style');return r.json()});
  }
  _mapStylePromises[key]=_mapStylePromises[rawKey].then(st=>{
   const layers=(st.layers||[]).map(l=>{
    const copy={...l};
    const isMajorRail=/_major_rail(_hatching)?$/.test(copy.id);
    if(isMajorRail){
     const hatch=copy.id.endsWith('hatching');
     copy.minzoom=11;
     copy.paint=dark
      ?(hatch?{'line-color':'#141618','line-dasharray':[3,4],'line-width':['interpolate',['linear'],['zoom'],11,1.2,16,2.4]}:{'line-color':'#9ca3af','line-width':['interpolate',['linear'],['zoom'],11,2.8,16,5]})
      :(hatch?{'line-color':'#fff','line-dasharray':[3,4],'line-width':['interpolate',['linear'],['zoom'],11,1.2,16,2.4]}:{'line-color':'#3c413e','line-width':['interpolate',['linear'],['zoom'],11,2.8,16,5]});
    }
    if(!overview&&copy['source-layer']==='place'&&/city|town|capital/.test(copy.id))copy.minzoom=11; // 멀리서는 근처 도시 이름을 직접 쓴다
    if(copy.type==='background'){
     copy.paint={...(copy.paint||{}),'background-color':dark?'#1a1d20':'#edeae2'};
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
    if(dark)applyDarkMapPaint(copy,isMajorRail);
    return copy;
   });
   return {...st,layers};
  });
 }
 return _mapStylePromises[key];
}
function loadLibertyStyle(overview=false){return loadMapStyle({overview,dark:window.TripTheme?.isDark?.()})}
function esriStreet(m){
 return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'© Esri, OpenStreetMap'}).addTo(m);
}
function cartoDark(m){
 return L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{subdomains:'abcd',maxZoom:19,attribution:'© OpenStreetMap, © CARTO'}).addTo(m);
}
function rasterBase(m,dark){return dark?cartoDark(m):esriStreet(m)}
function esriSat(m){
 const g=L.layerGroup().addTo(m);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'© Esri, Maxar, Earthstar'}).addTo(g);
 return g;
}
var createMap=(el,opts={})=>{
 const enableWheel=opts.scrollWheelZoom!==false;
 const enableDbl=opts.doubleClickZoom!==false;
 const m=L.map(el,{...MAP_ZOOM_OPTS,...opts,scrollWheelZoom:false,doubleClickZoom:false});
 const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
 const clampZoom=z=>{
  const minZ=typeof m.getMinZoom==='function'?m.getMinZoom():0;
  const maxZ=typeof m.getMaxZoom==='function'?m.getMaxZoom():22;
  return Math.max(minZ,Math.min(maxZ,z));
 };
 const centerForAnchor=(latlng,pt,z)=>{
  const half=m.getSize().divideBy(2);
  const offset=pt.subtract(half);
  const px=m.project(latlng,z);
  return m.unproject(px.subtract(offset),z);
 };
 const DUR=200;
 let rafId=0,animating=false,startZoom=0,targetZoom=null,startTime=0,anchorPt=null,anchorLatLng=null;
 const stopZoom=(fireEnd=false)=>{
  if(rafId){cancelAnimationFrame(rafId);rafId=0}
  const was=animating;
  animating=false;
  targetZoom=null;
  anchorPt=null;
  anchorLatLng=null;
  if(was&&fireEnd&&m._container)m._moveEnd(true);
 };
 const applyFrame=z=>{
  const c=anchorLatLng&&anchorPt?centerForAnchor(anchorLatLng,anchorPt,z):m.getCenter();
  m._move(c,z);
  m.fire('viewreset');
 };
 const tick=now=>{
  rafId=0;
  if(!animating||!m._container){stopZoom(false);return}
  const t=Math.min(1,(now-startTime)/DUR);
  const ease=1-Math.pow(1-t,3);
  const z=t>=1?targetZoom:startZoom+(targetZoom-startZoom)*ease;
  applyFrame(z);
  if(t>=1||Math.abs(targetZoom-z)<0.0005){
   if(z!==targetZoom)applyFrame(targetZoom);
   stopZoom(true);
  }else{
   rafId=requestAnimationFrame(tick);
  }
 };
 const addZoom=(delta,pt=null)=>{
  if(!delta||!m._container)return m;
  const cur=m.getZoom();
  const base=animating&&targetZoom!==null?targetZoom:cur;
  const next=clampZoom(Math.round((base+delta)*10000)/10000);
  if(Math.abs(next-cur)<0.0001&&!animating)return m;
  if(pt){
   // 커서가 그대로면 처음 잡은 좌표를 유지한다. 칸마다 다시 재면 반올림 오차가 쌓인다
   if(!(animating&&anchorPt&&anchorPt.distanceTo(pt)<2)){
    anchorPt=pt;
    anchorLatLng=m.containerPointToLatLng(pt);
   }
  }else{
   anchorPt=null;
   anchorLatLng=null;
  }
  if(reducedMotion()){
   stopZoom(false);
   m._moveStart(true,false);
   applyFrame(next);
   m._moveEnd(true);
   return m;
  }
  if(!animating){
   animating=true;
   m._moveStart(true,false);
  }
  startZoom=cur;
  targetZoom=next;
  startTime=performance.now();
  if(!rafId)rafId=requestAnimationFrame(tick);
  return m;
 };
 m.zoomIn=function(delta){return addZoom(delta??(m.options.zoomDelta||0.5),null)};
 m.zoomOut=function(delta){return addZoom(-(delta??(m.options.zoomDelta||0.5)),null)};
 if(enableDbl){
  m.on('dblclick',e=>{
   const d=m.options.zoomDelta||0.5;
   addZoom(e.originalEvent?.shiftKey?-d:d,e.containerPoint);
  });
 }
 const container=m.getContainer();
 const onWheel=e=>{
  const d=wheelEventToZoomDelta(e);
  e.preventDefault();
  e.stopPropagation();
  if(!d)return;
  addZoom(d,m.mouseEventToContainerPoint(e));
 };
 // Leaflet 기본 키보드 확대는 움직이는 중의 입력을 버리므로 같은 addZoom으로 받는다
 if(m.keyboard)m.keyboard._zoomKeys={};
 const onKey=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const d=e.key==='+'||e.key==='='?1:e.key==='-'||e.key==='_'?-1:0;
  if(!d)return;
  e.preventDefault();
  addZoom(d*(m.options.zoomDelta||0.5),null);
 };
 container.addEventListener('keydown',onKey);
 const onTouchStart=e=>{if(e.touches&&e.touches.length>=2)stopZoom(true)};
 if(enableWheel)container.addEventListener('wheel',onWheel,{passive:false});
 container.addEventListener('touchstart',onTouchStart,{passive:true});
 m.on('dragstart',()=>stopZoom(true));
 m.on('unload',()=>{
  _mapRegistry.delete(m);
  stopZoom(false);
  if(enableWheel)container.removeEventListener('wheel',onWheel);
  container.removeEventListener('touchstart',onTouchStart);
  container.removeEventListener('keydown',onKey);
 });
 for(const fn of ['setView','fitBounds','flyTo','stop']){
  const orig=m[fn];
  if(typeof orig==='function'){
   m[fn]=function(...args){stopZoom(true);return orig.apply(this,args)};
  }
 }
 _mapRegistry.add(m);
 return m;
};
var tiles=(m,opts={})=>{
 let curLayer=null,curMode=null,curDark=null,seq=0;
 const clear=()=>{if(curLayer){try{m.removeLayer(curLayer)}catch{}curLayer=null}};
 const apply=mode=>{
  const dark=Boolean(window.TripTheme?.isDark?.());
  if(opts.raster){
   if(curDark===dark&&curLayer)return;
   curMode='map';curDark=dark;clear();
   curLayer=rasterBase(m,dark);
   return;
  }
  if(curMode===mode&&(mode==='sat'||curDark===dark)&&curLayer)return;
  curMode=mode;curDark=dark;m._railInBase=false;const my=++seq;clear();
  if(mode==='sat'){curLayer=esriSat(m);m.fire('railbase');return}
  if(hasWebGL()&&typeof L.maplibreGL==='function'){
   loadMapStyle({overview:Boolean(opts.overview),dark}).then(style=>{
    if(my!==seq||!m._container)return;
    try{
     curLayer=L.maplibreGL({style,attribution:'© OpenFreeMap, OpenStreetMap'}).addTo(m);m._railInBase=true;m.fire('railbase');
    }catch{curLayer=rasterBase(m,dark)}
   }).catch(()=>{if(my===seq&&m._container)curLayer=rasterBase(m,dark)});
  }else{
   curLayer=rasterBase(m,dark);
  }
 };
 apply(getMapMode());
 m._setBasemap=apply;
 m._refreshTheme=()=>apply(curMode||getMapMode());
 return {setMode:apply};
};
// 지도가 움직이면 핀을 모두 다시 그린다. 창을 핀에 붙이면 함께 지워지므로 지도에 바로 띄운다
var openMapPopup=(m,ll,html,opts)=>L.popup(opts).setLatLng(ll).setContent(html).openOn(m);
var cityPopupHtml=(c,opts={})=>{
 const added=Boolean(opts.added),addLabel=opts.addLabel||'넣기';
 const img=c.photos?.[0]?`<img class="cpop-im" src="${c.photos[0]}" alt="${esc(c.name)}">`:'';
 const distStr=opts.distKm!=null?`${Math.round(opts.distKm)}km`:'';
 const tags=[distStr,c.country,c.data?'도시 화면 있음':'',isFamilyCity(c)?'가족 여행에 있음':''].filter(Boolean).join(' · ');
 const stops=(opts.stops||window.TRANSIT?.stops||[]).filter(s=>s.city===c.id);
 const rails=stops.filter(s=>s.kind==='rail').map(s=>s.name);
 const buses=stops.filter(s=>s.kind==='bus').map(s=>s.name);
 const stLines=[rails.length?`기차역: ${rails.join(', ')}`:'',buses.length?`버스터미널: ${buses.join(', ')}`:''].filter(Boolean);
 const stHtml=stLines.length?`<div class="cpop-st sm sub">${stLines.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'';
 const kfHtml=c.knownFor?.length?`<p class="cpop-kf sm"><span class="sub">알려진 것:</span> ${esc(c.knownFor.join(', '))}</p>`:'';
 const spotsHtml=c.spots?.length?`<div class="cpop-spots"><span class="sub sm">볼 곳</span>${c.spots.map(sp=>`<div class="cpop-sp">${sp.photo?`<img src="${sp.photo}" alt="${esc(sp.name)}">`:''}<div><b>${esc(sp.name)}</b>${sp.fee?`<span class="sub sm num"> · ${esc(sp.fee)}</span>`:''}${sp.why?`<p class="sm sub">${esc(sp.why)}</p>`:''}</div></div>`).join('')}</div>`:'';
 return `<div class="cpop"><div class="cpop-scroll">${img}<div class="cpop-b"><b>${esc(c.name)}</b><span class="sub sm num">${esc(tags)}</span>${stHtml}${c.desc?`<p class="sm cpop-desc">${esc(c.desc)}</p>`:''}${kfHtml}${spotsHtml}</div></div><div class="cpop-a">${added?`<button type="button" class="btn on" data-pop-rm="${esc(c.id)}">넣음 · 빼기</button>`:`<button type="button" class="btn main" data-pop-add="${esc(c.id)}">${esc(addLabel)}</button>`}${c.data?`<a class="btn" href="index.html?c=${esc(c.id)}#map">도시 보기</a>`:''}</div></div>`;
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
var save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}window.TripSync?.notifySave?.()};
var getCityCustomStays=c=>getCustomStays(typeof localStorage!=='undefined'?localStorage:null,c);
function plan0(c){const p=S.city[c]??={days:[{wd:0,ids:[]}],d:0,base:''};if(!Array.isArray(p.days)||!p.days.length)p.days=[{wd:0,ids:[]}];if(!p.days[p.d])p.d=0;return p}

/* 날짜: 하루를 1970년부터 센 수로 다룬다 */
var dn=s=>Date.parse(s+'T00:00:00Z')/864e5,md=n=>{const d=new Date(n*864e5);return `${d.getUTCMonth()+1}/${d.getUTCDate()}`},wdOf=n=>(new Date(n*864e5).getUTCDay()+6)%7,mdw=n=>`${md(n)}(${W[wdOf(n)]})`;
var START=dn(T.start),END=dn(T.end),FAM=[dn(T.family.from),dn(T.family.to)];
var legsOf=(a,b)=>T.legs[a+'>'+b]||[];
// 앞에서부터 도착일을 이어 간다. 박 수를 안 정한 도시 뒤는 가족 여행(날짜 고정) 전까지 비워 둔다
function timeline(){return computeTimeline(S.stops,S.homeLeg,S.homeNight,{start:START,end:END,fam:FAM,legsOf})}

/* 예상 금액: 숙소 + 밥 + 오토바이 + 입장료. 도시 사이 이동은 따로 센다 */
function cost(c,n){const C=T.cities[c],D=C?.data;if(!D)return null;return calcCityCost(C,D,plan0(c),n,getCityCustomStays(c),T.cities)}
var costRows=(k,c)=>`<div class="cr2 num">${k.rows.map(([a,v,t])=>`<div><span>${a}</span><span class="sub sm">${a==='오토바이'&&c?`하루 ${T.cities[c].bike} × <button class="mini" data-bike="-1" aria-label="오토바이 하루 줄이기" ${k.bikeN?'':'disabled'}>−</button>${k.bikeN}일<button class="mini" data-bike="1" aria-label="오토바이 하루 늘리기" ${k.bikeN<(k.bikeMax??k.N)?'':'disabled'}>+</button>`:esc(t)}</span><b>${won(v)}</b></div>`).join('')}</div>${k.unknown.length?`<p class="sm sub">값을 몰라 빠진 곳: ${k.unknown.map(esc).join(', ')}</p>`:''}`;
}
