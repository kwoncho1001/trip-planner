// 기기 간 동기화: secret GitHub Gist(trip-sync)의 trip-new.json 파일을 쓴다.
(function(){
const CFG_KEY='trip-sync';
const DATA_KEY='trip-drafts-3';
const STAYS_KEY='trip-drafts-stays';
const META_KEY='trip-drafts-sync';
const BACKUP_KEY='trip-drafts-3-before-sync';
const REMOTE_BACKUP_KEY='trip-drafts-remote-before-sync';
const SYNC_FILE='trip-new.json';
const GIST_DESC='trip-planner-sync';
const API='https://api.github.com';
const TOKEN_URL='https://github.com/settings/tokens/new?scopes=gist&description=trip-planner';

function readJson(storage,key,fallback){
 try{
  const raw=storage?.getItem?.(key);
  if(!raw)return fallback;
  const v=JSON.parse(raw);
  return v&&typeof v==='object'?v:fallback;
 }catch{return fallback}
}
function writeJson(storage,key,val){
 try{
  if(!storage?.setItem)return false;
  storage.setItem(key,JSON.stringify(val));
  return true;
 }catch{return false}
}
function removeKey(storage,key){
 try{storage?.removeItem?.(key)}catch{}
}

function canonicalize(val){
 if(val===null||typeof val!=='object')return val;
 if(Array.isArray(val))return val.map(canonicalize);
 const out={};
 for(const k of Object.keys(val).sort()){
  if(val[k]!==undefined)out[k]=canonicalize(val[k]);
 }
 return out;
}
function canonicalStringify(val){
 return JSON.stringify(canonicalize(val));
}

function stripDeviceFields(cityObj){
 if(!cityObj||typeof cityObj!=='object')return {days:[{wd:0,ids:[]}],base:''};
 const out={...cityObj};
 delete out.d;
 return out;
}

function syncInPlace(target,source){
 if(!target||typeof target!=='object'||!source||typeof source!=='object')return target;
 const prevD=typeof target.d==='number'?target.d:0;
 for(const k of Object.keys(target)){
  if(k!=='d'&&!(k in source))delete target[k];
 }
 for(const [k,v] of Object.entries(source)){
  if(k!=='d')target[k]=v;
 }
 const days=Array.isArray(target.days)&&target.days.length?target.days:[{wd:0,ids:[]}];
 target.days=days;
 target.d=Math.max(0,Math.min(days.length-1,prevD));
 return target;
}

function isEmptyPart(k,v){
 if(k==='route'){
  const stops=Array.isArray(v?.stops)?v.stops:[];
  const onlyFam=stops.length===0||(stops.length===1&&stops[0]?.c==='family');
  return onlyFam&&v?.homeLeg==null&&v?.homeNight==null;
 }
 if(k.startsWith('city:')){
  if(v?.base)return false;
  if(v?.bike!=null)return false;
  if(Array.isArray(v?.days)&&v.days.some(d=>Array.isArray(d?.ids)&&d.ids.length>0))return false;
  return true;
 }
 if(k.startsWith('stays:')){
  return !Array.isArray(v)||v.length===0;
 }
 return false;
}

function extractParts(state,staysMap){
 const parts={};
 const st=state&&typeof state==='object'?state:{};
 const route={stops:Array.isArray(st.stops)?st.stops.map(s=>({...s})):[],homeLeg:st.homeLeg??null,...(st.homeNight!=null?{homeNight:st.homeNight}:{})};
 parts.route=route;
 const cities=st.city&&typeof st.city==='object'?st.city:{};
 for(const [cid,cv] of Object.entries(cities)){
  if(cv&&typeof cv==='object')parts['city:'+cid]=stripDeviceFields(cv);
 }
 const sm=staysMap&&typeof staysMap==='object'?staysMap:{};
 for(const [cid,list] of Object.entries(sm)){
  if(Array.isArray(list))parts['stays:'+cid]=list.map(x=>({...x}));
 }
 return parts;
}

function isLocalPlanEmpty(state,staysMap){
 const st=state&&typeof state==='object'?state:{};
 const stops=Array.isArray(st.stops)?st.stops:[];
 if(stops.length>1||(stops.length===1&&stops[0]?.c!=='family'))return false;
 if(st.homeLeg!=null||st.homeNight!=null)return false;
 const cities=st.city&&typeof st.city==='object'?st.city:{};
 for(const cv of Object.values(cities)){
  if(!cv||typeof cv!=='object')continue;
  if(cv.base)return false;
  if(Array.isArray(cv.days)&&cv.days.some(d=>Array.isArray(d?.ids)&&d.ids.length>0))return false;
 }
 const sm=staysMap&&typeof staysMap==='object'?staysMap:{};
 for(const list of Object.values(sm)){
  if(Array.isArray(list)&&list.length>0)return false;
 }
 return true;
}

function isRemotePlanEmpty(remote){
 if(!remote||typeof remote!=='object')return true;
 const parts=remote.parts;
 if(!parts||typeof parts!=='object'||!Object.keys(parts).length)return true;
 const route=parts.route?.v;
 if(route){
  const stops=Array.isArray(route.stops)?route.stops:[];
  if(stops.length>1||(stops.length===1&&stops[0]?.c!=='family'))return false;
  if(route.homeLeg!=null||route.homeNight!=null)return false;
 }
 for(const [k,p] of Object.entries(parts)){
  if(k==='route')continue;
  const v=p?.v;
  if(k.startsWith('city:')){
   if(v?.base)return false;
   if(Array.isArray(v?.days)&&v.days.some(d=>Array.isArray(d?.ids)&&d.ids.length>0))return false;
  }else if(k.startsWith('stays:')){
   if(Array.isArray(v)&&v.length>0)return false;
  }else if(v!=null){
   return false;
  }
 }
 return true;
}

function parseRemoteText(text){
 if(typeof text!=='string'||!text.trim()){
  const e=new Error('동기화 파일이 깨져 있습니다');
  e.code='DAMAGED';
  throw e;
 }
 let obj;
 try{obj=JSON.parse(text)}catch{
  const e=new Error('동기화 파일이 깨져 있습니다');
  e.code='DAMAGED';
  throw e;
 }
 if(!obj||typeof obj!=='object'||Array.isArray(obj)){
  const e=new Error('동기화 파일이 깨져 있습니다');
  e.code='DAMAGED';
  throw e;
 }
 if(obj.parts!==undefined&&(!obj.parts||typeof obj.parts!=='object'||Array.isArray(obj.parts))){
  const e=new Error('동기화 파일이 깨져 있습니다');
  e.code='DAMAGED';
  throw e;
 }
 return obj;
}

function defaultMeta(){
 return {parts:{},pending:false,initialized:false,lastSyncAt:null,extraParts:{},extraTop:{}};
}

function loadMeta(storage){
 const m=readJson(storage,META_KEY,null);
 if(!m||typeof m!=='object')return defaultMeta();
 return {
  parts:m.parts&&typeof m.parts==='object'?m.parts:{},
  pending:Boolean(m.pending),
  initialized:Boolean(m.initialized),
  lastSyncAt:m.lastSyncAt||null,
  extraParts:m.extraParts&&typeof m.extraParts==='object'?m.extraParts:{},
  extraTop:m.extraTop&&typeof m.extraTop==='object'?m.extraTop:{},
 };
}

function diffAndStamp(localParts,meta,nowTs){
 let changed=false;
 const nextParts={...(meta?.parts||{})};
 for(const [k,v] of Object.entries(localParts)){
  const hash=canonicalStringify(v);
  const prev=nextParts[k];
  if(!prev){
   if(isEmptyPart(k,v)){
    nextParts[k]={t:0,hash};
   }else{
    nextParts[k]={t:nowTs,hash};
    changed=true;
   }
  }else if(prev.hash!==hash){
   nextParts[k]={t:nowTs,hash};
   changed=true;
  }
 }
 for(const k of Object.keys(nextParts)){
  if(k.startsWith('stays:')&&!(k in localParts)){
   const emptyHash='[]';
   if(nextParts[k].hash!==emptyHash){
    nextParts[k]={t:nowTs,hash:emptyHash};
    changed=true;
   }
  }
 }
 return {changed,meta:{...(meta||defaultMeta()),parts:nextParts}};
}

function buildLocalDoc(localParts,meta,nowIso){
 const parts={};
 if(meta.extraParts){
  for(const [k,v] of Object.entries(meta.extraParts))parts[k]=v;
 }
 for(const [k,v] of Object.entries(localParts)){
  const t=meta.parts[k]?.t||0;
  parts[k]={t,v};
 }
 for(const [k,info] of Object.entries(meta.parts)){
  if(k.startsWith('stays:')&&!(k in parts)){
   parts[k]={t:info.t||0,v:[]};
  }
 }
 return {...(meta.extraTop||{}),version:1,updatedAt:nowIso,parts};
}

function mergeDocs(localDoc,remoteDoc,nowIso){
 const lParts=localDoc?.parts||{};
 const rParts=remoteDoc?.parts||{};
 const extraTop={};
 if(remoteDoc&&typeof remoteDoc==='object'){
  for(const [k,v] of Object.entries(remoteDoc)){
   if(k!=='version'&&k!=='updatedAt'&&k!=='parts')extraTop[k]=v;
  }
 }
 const keys=new Set([...Object.keys(lParts),...Object.keys(rParts)]);
 const mergedParts={};
 let remoteWon=false;
 let localNewer=false;
 for(const k of keys){
  const lp=lParts[k];
  const rp=rParts[k];
  if(lp&&!rp){
   mergedParts[k]=lp;
   if((Number(lp?.t)||0)>0||!isEmptyPart(k,lp?.v))localNewer=true;
  }else if(!lp&&rp){
   mergedParts[k]=rp;
   remoteWon=true;
  }else{
   const lt=Number(lp?.t)||0;
   const rt=Number(rp?.t)||0;
   if(rt>lt){
    mergedParts[k]=rp;
    if(canonicalStringify(lp?.v)!==canonicalStringify(rp?.v))remoteWon=true;
   }else{
    let v=lp.v;
    if(k==='route'&&rp?.v&&typeof rp.v==='object'&&v&&typeof v==='object'){
     const extra={};
     for(const [fk,fv] of Object.entries(rp.v)){
      if(fk!=='stops'&&fk!=='homeLeg'&&fk!=='homeNight')extra[fk]=fv;
     }
     if(Object.keys(extra).length)v={...extra,...v};
    }
    mergedParts[k]={t:lt,v};
    if(lt>rt)localNewer=true;
   }
  }
 }
 const mergedDoc={...extraTop,version:1,updatedAt:nowIso,parts:mergedParts};
 return {mergedDoc,remoteWon,localNewer,extraTop};
}

function partsEqual(localParts,remoteDoc){
 const rParts=remoteDoc?.parts||{};
 const allKeys=new Set([...Object.keys(localParts),...Object.keys(rParts).filter(k=>k==='route'||k.startsWith('city:')||k.startsWith('stays:'))]);
 for(const k of allKeys){
  const lv=localParts[k];
  const rv=rParts[k]?.v;
  if(k.startsWith('stays:')){
   if(canonicalStringify(lv||[])!==canonicalStringify(rv||[]))return false;
  }else if(k==='route'){
   const lr=lv||{stops:[],homeLeg:null};
   const rr=rv||{stops:[],homeLeg:null};
   if(canonicalStringify({stops:lr.stops||[],homeLeg:lr.homeLeg??null,homeNight:lr.homeNight??null})!==canonicalStringify({stops:rr.stops||[],homeLeg:rr.homeLeg??null,homeNight:rr.homeNight??null}))return false;
  }else{
   if(canonicalStringify(lv||null)!==canonicalStringify(rv||null))return false;
  }
 }
 return true;
}

function applyDocToLocal(doc,prevState,prevStaysMap){
 const parts=doc?.parts||{};
 const nextState={...(prevState&&typeof prevState==='object'?prevState:{}),city:{}};
 const prevCities=prevState?.city&&typeof prevState.city==='object'?prevState.city:{};
 if(parts.route?.v){
  const rv=parts.route.v;
  if(Array.isArray(rv.stops))nextState.stops=rv.stops.map(s=>({...s}));
  if('homeLeg' in rv)nextState.homeLeg=rv.homeLeg;
  if('homeNight' in rv)nextState.homeNight=rv.homeNight;
  else delete nextState.homeNight;
 }
 const nextStays={...(prevStaysMap&&typeof prevStaysMap==='object'?prevStaysMap:{})};
 const extraParts={};
 for(const [k,p] of Object.entries(parts)){
  if(k==='route')continue;
  if(k.startsWith('city:')){
   const cid=k.slice(5);
   const prevC=prevCities[cid];
   const v=p?.v&&typeof p.v==='object'?{...p.v}:{days:[{wd:0,ids:[]}],base:''};
   const days=Array.isArray(v.days)&&v.days.length?v.days:[{wd:0,ids:[]}];
   const prevD=typeof prevC?.d==='number'?prevC.d:0;
   v.d=Math.max(0,Math.min(days.length-1,prevD));
   nextState.city[cid]=v;
  }else if(k.startsWith('stays:')){
   const cid=k.slice(6);
   nextStays[cid]=Array.isArray(p?.v)?p.v.map(x=>({...x})):[];
  }else{
   extraParts[k]=p;
  }
 }
 return {state:nextState,staysMap:nextStays,extraParts};
}

function summarizePlan(doc,cityNameOf){
 const stops=doc?.parts?.route?.v?.stops||[];
 const nm=typeof cityNameOf==='function'?cityNameOf:c=>c==='family'?'가족 여행':c;
 const items=stops.filter(s=>s&&s.c!=='family');
 if(!items.length){
  const cityCount=Object.keys(doc?.parts||{}).filter(k=>k.startsWith('city:')&&(doc.parts[k]?.v?.days||[]).some(d=>d?.ids?.length)).length;
  return cityCount?`도시 일정 ${cityCount}곳`:'빈 일정';
 }
 const nights=items.reduce((a,s)=>a+(typeof s.n==='number'&&s.n>0?s.n:0),0);
 const names=items.slice(0,4).map(s=>`${nm(s.c)}${s.n===0?' 당일':s.n?` ${s.n}박`:''}`);
 const more=items.length>4?` 외 ${items.length-4}곳`:'';
 return `${names.join(' · ')}${more}${nights?` (총 ${nights}박)`:''}`;
}

function createSyncClient(opts={}){
 const fetchFn=opts.fetch||(typeof fetch==='function'?fetch.bind(globalThis):null);
 const storage=opts.storage||(typeof localStorage!=='undefined'?localStorage:null);
 const now=opts.now||(()=>Date.now());
 const debounceMs=opts.debounceMs??2000;
 const scheduleFn=opts.setTimeout||((fn,ms)=>typeof setTimeout==='function'?setTimeout(fn,ms):0);
 const clearScheduleFn=opts.clearTimeout||(id=>{if(typeof clearTimeout==='function')clearTimeout(id)});

 let status='idle'; // idle | connected | syncing | offline | error | need-confirm
 let lastError='';
 let lastErrorCode='';
 let authStopped=false;
 let damaged=false;
 let pushTimer=null;
 let retryTimer=null;
 let retryDelay=5000;
 let busy=false;
 let rerunRequested=false;
 let rerunManual=false;
 let deferredSync=false;

 function getConfig(){
  const c=readJson(storage,CFG_KEY,{});
  return {token:c.token||'',gistId:c.gistId||''};
 }
 function isConnected(){
  const c=getConfig();
  return Boolean(c.token&&c.gistId);
 }
 function setStatus(st,err='',code=''){
  status=st;
  lastError=err;
  lastErrorCode=err?(code||''):'';
  opts.onStatus?.({status,error:lastError,errorCode:lastErrorCode,lastSyncAt:loadMeta(storage).lastSyncAt,connected:isConnected(),authStopped,damaged});
 }

 function getHeader(headers,name){
  if(!headers)return null;
  if(typeof headers.get==='function')return headers.get(name);
  const low=name.toLowerCase();
  for(const [k,v] of Object.entries(headers)){
   if(k.toLowerCase()===low)return String(v);
  }
  return null;
 }

 function classifyHttpError(resStatus,headers){
  if(resStatus===401){
   const e=new Error('토큰이 맞지 않거나 만료됐습니다. 새 토큰으로 다시 연결해 주세요');
   e.code='AUTH';
   return e;
  }
  const rem=getHeader(headers,'x-ratelimit-remaining');
  const retryAfter=getHeader(headers,'retry-after');
  if(resStatus===429||(resStatus===403&&(rem==='0'||retryAfter!=null))){
   const e=new Error('GitHub 요청 한도를 넘었습니다. 잠시 뒤 자동으로 다시 시도합니다');
   e.code='RATE_LIMIT';
   const sec=Number(retryAfter);
   if(Number.isFinite(sec)&&sec>0)e.retryAfterMs=Math.min(120000,Math.max(1000,Math.round(sec*1000)));
   return e;
  }
  if(resStatus===403){
   const e=new Error('토큰에 gist 권한이 없습니다. gist 권한이 있는 새 토큰으로 다시 연결해 주세요');
   e.code='PERM';
   return e;
  }
  if(resStatus===404){
   const e=new Error('동기화 저장소(Gist)를 찾을 수 없습니다');
   e.code='NOT_FOUND';
   return e;
  }
  const e=new Error(`GitHub 응답 ${resStatus}`);
  e.code='HTTP';
  return e;
 }

 async function api(token,path,reqOpts={}){
  if(!fetchFn)throw new Error('네트워크를 쓸 수 없습니다');
  let res;
  try{
   res=await fetchFn(API+path,{
    ...reqOpts,
    cache:'no-store',
    headers:{
     Accept:'application/vnd.github+json',
     Authorization:`Bearer ${token}`,
     ...(reqOpts.body?{'Content-Type':'application/json'}:{}),
     ...(reqOpts.headers||{}),
    },
   });
  }catch{
   const e=new Error('인터넷에 연결되어 있지 않습니다');
   e.code='NETWORK';
   throw e;
  }
  if(!res.ok){
   throw classifyHttpError(res.status,res.headers);
  }
  return res.json();
 }

 async function readGistFile(token,gist,keepalive=false){
  const f=gist?.files?.[SYNC_FILE];
  if(!f)return null;
  let text=f.content;
  if(f.truncated&&f.raw_url){
   let r;
   try{
    r=await fetchFn(f.raw_url,{cache:'no-store',keepalive,headers:{Authorization:`Bearer ${token}`}});
   }catch{
    const e=new Error('인터넷에 연결되어 있지 않습니다');
    e.code='NETWORK';
    throw e;
   }
   if(!r.ok){
    const e=new Error('동기화 파일을 읽지 못했습니다');
    e.code='HTTP';
    throw e;
   }
   text=await r.text();
  }
  return parseRemoteText(text);
 }

 function handleError(err,{allowRetry=true}={}){
  const code=err?.code||'';
  if(code==='AUTH'||code==='PERM'){
   authStopped=true;
   clearRetry();
   setStatus('error',err.message,code);
   return;
  }
  if(code==='NOT_FOUND'){
   clearRetry();
   setStatus('error',err.message,code);
   return;
  }
  if(code==='DAMAGED'){
   damaged=true;
   clearRetry();
   setStatus('error',err.message,code);
   return;
  }
  if(code==='STORAGE'){
   clearRetry();
   setStatus('error',err.message,code);
   return;
  }
  if(code==='NETWORK'){
   setStatus('offline',err.message,code);
  }else{
   setStatus('error',err?.message||'동기화에 실패했습니다',code||'HTTP');
  }
  if(allowRetry&&!authStopped&&!damaged&&isConnected()){
   scheduleRetry(err?.retryAfterMs);
  }
 }

 function clearRetry(){
  if(retryTimer){clearScheduleFn(retryTimer);retryTimer=null}
 }
 function scheduleRetry(overrideMs){
  clearRetry();
  const hasOverride=Number.isFinite(overrideMs)&&overrideMs>0;
  const d=hasOverride?overrideMs:retryDelay;
  if(!hasOverride)retryDelay=Math.min(120000,retryDelay*2);
  retryTimer=scheduleFn(()=>{
   retryTimer=null;
   if(isConnected()&&!authStopped&&!damaged)syncNow({auto:true});
  },d);
 }

 function readLocal(){
  const state=readJson(storage,DATA_KEY,{stops:[{c:'family',n:null,leg:0}],city:{}});
  const staysMap=readJson(storage,STAYS_KEY,{});
  return {state,staysMap};
 }

 function backupLocal(state,staysMap){
  writeJson(storage,BACKUP_KEY,{savedAt:new Date(now()).toISOString(),state,staysMap});
 }

 function makePushedSnap(doc){
  const snap={};
  for(const [k,p] of Object.entries(doc?.parts||{})){
   if(k==='route'||k.startsWith('city:')||k.startsWith('stays:')){
    snap[k]={t:Number(p?.t)||0,hash:canonicalStringify(p?.v)};
   }
  }
  return snap;
 }

 function partsMatchSnap(metaParts,snap){
  const keys=new Set([...Object.keys(metaParts||{}),...Object.keys(snap||{})]);
  for(const k of keys){
   const a=metaParts?.[k];
   const b=snap?.[k];
   if(!a&&!b)continue;
   if(!a||!b)return false;
   if(a.hash!==b.hash||(Number(a.t)||0)!==(Number(b.t)||0))return false;
  }
  return true;
 }

 function commitMerged(mergedDoc,prevState,prevStaysMap,extraTop,pending){
  const applied=applyDocToLocal(mergedDoc,prevState,prevStaysMap);
  if(!writeJson(storage,DATA_KEY,applied.state)||!writeJson(storage,STAYS_KEY,applied.staysMap)){
   const e=new Error('이 기기에 저장할 수 없습니다');
   e.code='STORAGE';
   throw e;
  }
  const meta=loadMeta(storage);
  const nextParts=makePushedSnap(mergedDoc);
  const nextMeta={
   ...meta,
   parts:nextParts,
   pending:Boolean(pending),
   initialized:true,
   lastSyncAt:new Date(now()).toISOString(),
   extraParts:applied.extraParts,
   extraTop:extraTop||meta.extraTop||{},
  };
  if(!writeJson(storage,META_KEY,nextMeta)){
   const e=new Error('이 기기에 저장할 수 없습니다');
   e.code='STORAGE';
   throw e;
  }
  return applied;
 }

 async function patchRemote(token,gistId,doc,keepalive=false){
  const body=JSON.stringify({files:{[SYNC_FILE]:{content:JSON.stringify(doc,null,1)}}});
  try{
   await api(token,`/gists/${gistId}`,{method:'PATCH',body,keepalive});
  }catch(err){
   // 읽기는 됐는데 쓰기만 404면 저장소가 없는 것이 아니라 gist 권한이 없는 토큰이다
   if(err?.code==='NOT_FOUND')throw classifyHttpError(403);
   throw err;
  }
 }

 async function connect(token){
  token=String(token||'').trim();
  if(!token)throw new Error('토큰을 넣어 주세요');
  const wasAuthStopped=authStopped&&isConnected();
  authStopped=false;
  damaged=false;
  retryDelay=5000;
  setStatus('syncing');
  let gistId=null;
  try{
   for(let page=1;page<=5&&!gistId;page++){
    const list=await api(token,`/gists?per_page=100&page=${page}`);
    for(const g of list){
     if(g.description!==GIST_DESC||!g.files)continue;
     if(g.files[SYNC_FILE]){gistId=g.id;break}
    }
    if(list.length<100)break;
   }
   if(!gistId){
    const {state,staysMap}=readLocal();
    const ts=now();
    const localParts=extractParts(state,staysMap);
    const stamped=diffAndStamp(localParts,defaultMeta(),ts);
    const initDoc=buildLocalDoc(localParts,stamped.meta,new Date(ts).toISOString());
    const initSnap=makePushedSnap(initDoc);
    const made=await api(token,'/gists',{
     method:'POST',
     body:JSON.stringify({description:GIST_DESC,public:false,files:{[SYNC_FILE]:{content:JSON.stringify(initDoc,null,1)}}}),
    });
    gistId=made.id;
    if(!writeJson(storage,CFG_KEY,{token,gistId})){
     const e=new Error('이 기기에 저장할 수 없습니다');
     e.code='STORAGE';
     throw e;
    }
    // connect 대기 중 로컬이 바뀌었는지 확인
    const after=readLocal();
    const afterParts=extractParts(after.state,after.staysMap);
    const afterStamped=diffAndStamp(afterParts,stamped.meta,now());
    const editedDuringConnect=afterStamped.changed||!partsMatchSnap(afterStamped.meta.parts,initSnap);
    if(!writeJson(storage,META_KEY,{...afterStamped.meta,pending:editedDuringConnect,initialized:true,lastSyncAt:new Date(ts).toISOString()})){
     const e=new Error('이 기기에 저장할 수 없습니다');
     e.code='STORAGE';
     throw e;
    }
    setStatus('connected');
    if(editedDuringConnect)schedulePush();
    return gistId;
   }
   if(!writeJson(storage,CFG_KEY,{token,gistId})){
    const e=new Error('이 기기에 저장할 수 없습니다');
    e.code='STORAGE';
    throw e;
   }
   const r=await syncNow({auto:false});
   if(!r.ok&&r.error)throw r.error;
   return gistId;
  }catch(err){
   if(wasAuthStopped)authStopped=true;
   handleError(err,{allowRetry:false});
   throw err;
  }
 }

 function disconnect(){
  if(pushTimer){clearScheduleFn(pushTimer);pushTimer=null}
  clearRetry();
  removeKey(storage,CFG_KEY);
  authStopped=false;
  damaged=false;
  deferredSync=false;
  setStatus('idle');
 }

 function onLocalSave(state,staysMap){
  const curState=state||readLocal().state;
  const curStays=staysMap||readLocal().staysMap;
  const localParts=extractParts(curState,curStays);
  const meta=loadMeta(storage);
  const {changed,meta:nextMeta}=diffAndStamp(localParts,meta,now());
  if(!changed)return false;
  nextMeta.pending=true;
  writeJson(storage,META_KEY,nextMeta);
  if(isConnected()&&!authStopped&&!damaged){
   schedulePush();
  }
  return true;
 }

 function schedulePush(){
  if(pushTimer)clearScheduleFn(pushTimer);
  pushTimer=scheduleFn(()=>{
   pushTimer=null;
   if(isConnected()&&!authStopped&&!damaged)pushNow();
  },debounceMs);
 }

 async function syncNow({auto=false,keepalive=false}={}){
  if(!isConnected())return {ok:false,skipped:true};
  if(auto&&(authStopped||damaged))return {ok:false,skipped:true};
  if(!auto){authStopped=false;damaged=false}
  if(busy){
   rerunRequested=true;
   if(!auto)rerunManual=true;
   return {ok:false,busy:true};
  }
  busy=true;
  setStatus('syncing');
  try{
   const {token,gistId}=getConfig();
   const gist=await api(token,`/gists/${gistId}`,{keepalive});
   const remote=await readGistFile(token,gist,keepalive);
   const {state,staysMap}=readLocal();
   let meta=loadMeta(storage);
   const localParts=extractParts(state,staysMap);
   const ts=now();
   const iso=new Date(ts).toISOString();

   // 첫 병합: 아직 타임스탬프 없이 이 기기에 일정이 있는 경우
   if(!meta.initialized){
    const remEmpty=isRemotePlanEmpty(remote);
    const locEmpty=isLocalPlanEmpty(state,staysMap);
    if(remEmpty){
     const stamped=diffAndStamp(localParts,meta,ts);
     const doc=buildLocalDoc(localParts,stamped.meta,iso);
     const snap=makePushedSnap(doc);
     await patchRemote(token,gistId,doc,keepalive);
     const curMeta=loadMeta(storage);
     const unchanged=!curMeta.pending||partsMatchSnap(curMeta.parts,snap);
     const finalMeta={...stamped.meta,pending:!unchanged,initialized:true,lastSyncAt:iso};
     if(!writeJson(storage,META_KEY,finalMeta)){
      const e=new Error('이 기기에 저장할 수 없습니다');e.code='STORAGE';throw e;
     }
     if(!unchanged)rerunRequested=true;
     retryDelay=5000;
     setStatus('connected');
     return {ok:true,action:'pushed-initial'};
    }
    if(locEmpty){
     if(opts.canCommit&&!opts.canCommit()){
      deferredSync=true;
      setStatus('connected');
      return {ok:false,deferred:true};
     }
     backupLocal(state,staysMap);
     const applied=commitMerged(remote,state,staysMap,null,false);
     retryDelay=5000;
     setStatus('connected');
     opts.onApply?.(applied,{replaced:true});
     opts.onToast?.('다른 기기의 일정을 불러왔습니다',{actionLabel:'되돌리기',ms:8000,onAction:()=>undoLastReplace()});
     return {ok:true,action:'took-remote'};
    }
    if(partsEqual(localParts,remote)){
     if(opts.canCommit&&!opts.canCommit()){
      deferredSync=true;
      setStatus('connected');
      return {ok:false,deferred:true};
     }
     commitMerged(remote,state,staysMap,null,false);
     retryDelay=5000;
     setStatus('connected');
     return {ok:true,action:'equal'};
    }
    // 둘 다 내용이 있고 다르면 한 번 묻는다
    const localDocForSum=buildLocalDoc(localParts,meta,iso);
    const choice=opts.onConflict
     ?await opts.onConflict({localDoc:localDocForSum,remoteDoc:remote})
     :'remote';
    if(choice!=='local'&&choice!=='remote'){
     setStatus('need-confirm');
     return {ok:false,action:'deferred-conflict'};
    }
    if(choice==='local'){
     writeJson(storage,REMOTE_BACKUP_KEY,{savedAt:iso,remote});
     let maxT=ts;
     for(const p of Object.values(remote.parts||{})){
      if(Number(p?.t)>=maxT)maxT=Number(p.t)+1;
     }
     const nextParts={};
     const pushParts={...localParts};
     for(const [k,p] of Object.entries(remote.parts||{})){
      if(k.startsWith('city:')&&!(k in pushParts)){
       pushParts[k]={days:[{wd:0,ids:[]}],base:''};
      }else if(k.startsWith('stays:')&&!(k in pushParts)){
       pushParts[k]=[];
      }
     }
     for(const [k,v] of Object.entries(pushParts)){
      nextParts[k]={t:maxT,hash:canonicalStringify(v)};
     }
     const extraParts={};
     const extraTop={};
     for(const [k,v] of Object.entries(remote)){
      if(k!=='version'&&k!=='updatedAt'&&k!=='parts')extraTop[k]=v;
     }
     for(const [k,p] of Object.entries(remote.parts||{})){
      if(k!=='route'&&!k.startsWith('city:')&&!k.startsWith('stays:'))extraParts[k]=p;
     }
     const nextMeta={...meta,parts:nextParts,pending:false,initialized:true,lastSyncAt:iso,extraParts,extraTop};
     const doc=buildLocalDoc(pushParts,nextMeta,iso);
     await patchRemote(token,gistId,doc,keepalive);
     if(!writeJson(storage,META_KEY,nextMeta)){
      const e=new Error('이 기기에 저장할 수 없습니다');e.code='STORAGE';throw e;
     }
     retryDelay=5000;
     setStatus('connected');
     return {ok:true,action:'chose-local'};
    }else{
     if(opts.canCommit&&!opts.canCommit()){
      deferredSync=true;
      setStatus('connected');
      return {ok:false,deferred:true};
     }
     backupLocal(state,staysMap);
     const applied=commitMerged(remote,state,staysMap,null,false);
     retryDelay=5000;
     setStatus('connected');
     opts.onApply?.(applied,{replaced:true});
     opts.onToast?.('다른 기기의 일정을 불러왔습니다',{actionLabel:'되돌리기',ms:8000,onAction:()=>undoLastReplace()});
     return {ok:true,action:'chose-remote'};
    }
   }

   // 일반 병합: sync 시작 시에는 자동 정리(plan0 등)를 새 시각으로 찍지 않고 기존 meta.parts 시각만 쓴다
   const localDoc=buildLocalDoc(localParts,meta,iso);
   const {mergedDoc,remoteWon,localNewer,extraTop}=mergeDocs(localDoc,remote||{parts:{}},iso);

   if(remoteWon&&opts.canCommit&&!opts.canCommit()){
    deferredSync=true;
    setStatus('connected');
    return {ok:false,deferred:true};
   }

   if(remoteWon){
    backupLocal(state,staysMap);
   }
   const needPush=Boolean(meta.pending||localNewer||!remote);
   const applied=commitMerged(mergedDoc,state,staysMap,extraTop,needPush);
   const snap=makePushedSnap(mergedDoc);

   if(remoteWon){
    opts.onApply?.(applied,{replaced:false});
   }

   if(needPush){
    await patchRemote(token,gistId,mergedDoc,keepalive);
    const curMeta=loadMeta(storage);
    const unchanged=partsMatchSnap(curMeta.parts,snap);
    curMeta.pending=!unchanged;
    curMeta.lastSyncAt=new Date(now()).toISOString();
    if(!writeJson(storage,META_KEY,curMeta)){
     const e=new Error('이 기기에 저장할 수 없습니다');e.code='STORAGE';throw e;
    }
    if(!unchanged)rerunRequested=true;
   }
   retryDelay=5000;
   setStatus('connected');
   return {ok:true,remoteWon,pushed:needPush,localNewer};
  }catch(err){
   handleError(err,{allowRetry:true});
   return {ok:false,error:err};
  }finally{
   busy=false;
   if(rerunRequested){
    const man=rerunManual;
    rerunRequested=false;
    rerunManual=false;
    if(isConnected()&&(!authStopped&&!damaged||man)){
     syncNow({auto:!man});
    }
   }
  }
 }

 async function pushNow(){
  return syncNow({auto:true});
 }

 function flushKeepalive(){
  if(!isConnected()||authStopped||damaged)return false;
  const meta=loadMeta(storage);
  if(!meta.pending)return false;
  syncNow({auto:true,keepalive:true});
  return true;
 }

 function flushDeferred(){
  if(deferredSync&&isConnected()&&!authStopped&&!damaged){
   deferredSync=false;
   syncNow({auto:true});
   return true;
  }
  return false;
 }

 function undoLastReplace(){
  const bak=readJson(storage,BACKUP_KEY,null);
  if(!bak||!bak.state)return false;
  if(!writeJson(storage,DATA_KEY,bak.state)||!writeJson(storage,STAYS_KEY,bak.staysMap||{}))return false;
  const ts=now();
  const localParts=extractParts(bak.state,bak.staysMap||{});
  const meta=loadMeta(storage);
  const nextParts={};
  for(const [k,v] of Object.entries(localParts)){
   nextParts[k]={t:ts,hash:canonicalStringify(v)};
  }
  writeJson(storage,META_KEY,{...meta,parts:nextParts,pending:true,initialized:true});
  opts.onApply?.({state:bak.state,staysMap:bak.staysMap||{}},{restored:true});
  if(isConnected()&&!authStopped&&!damaged)pushNow();
  return true;
 }

 return {
  getConfig,
  isConnected,
  connect,
  disconnect,
  onLocalSave,
  syncNow,
  pushNow,
  flushKeepalive,
  flushDeferred,
  undoLastReplace,
  getStatus:()=>({status,error:lastError,errorCode:lastErrorCode,lastSyncAt:loadMeta(storage).lastSyncAt,connected:isConnected(),authStopped,damaged}),
 };
}

const TripSync={
 CFG_KEY,DATA_KEY,STAYS_KEY,META_KEY,BACKUP_KEY,REMOTE_BACKUP_KEY,SYNC_FILE,GIST_DESC,TOKEN_URL,
 canonicalStringify,syncInPlace,isEmptyPart,extractParts,isLocalPlanEmpty,isRemotePlanEmpty,parseRemoteText,diffAndStamp,buildLocalDoc,mergeDocs,partsEqual,applyDocToLocal,summarizePlan,createSyncClient,
};
if(typeof module!=='undefined'&&module.exports)module.exports=TripSync;
if(typeof window!=='undefined'){
 window.TripSync=TripSync;

 /* 브라우저 연결부: UI, 이벤트, 안전 재그리기 */
 let client=null;
 let redrawFn=null;
 let canRedrawFn=null;
 let reloadPending=false;
 let syncDialogOpen=false;
 let syncDialogTrigger=null;
 let syncOverlay=null;
 let conflictResolve=null;
 let syncingTimer=null;
 let shownStatus=null;

 function fmtTime(iso){
  if(!iso)return '아직 없음';
  try{
   const d=new Date(iso);
   if(isNaN(d))return '아직 없음';
   const p=n=>String(n).padStart(2,'0');
   return `${d.getMonth()+1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }catch{return '아직 없음'}
 }

 function isUserBusy(){
  const ae=document.activeElement;
  if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return true;
  if(syncDialogOpen)return true;
  if(document.querySelector('.modal:not([hidden])'))return true;
  if(canRedrawFn&&!canRedrawFn())return true;
  return false;
 }

 function applyStateToMemory(state){
  if(typeof window.S==='object'&&window.S&&state){
   window.S.stops=state.stops||window.S.stops;
   window.S.homeLeg=state.homeLeg;
   const prevCities=window.S.city||{};
   const nextCities=state.city||{};
   const out={};
   for(const [cid,cv] of Object.entries(nextCities)){
    if(prevCities[cid]&&typeof prevCities[cid]==='object'){
     out[cid]=syncInPlace(prevCities[cid],cv);
    }else{
     out[cid]=cv;
    }
   }
   window.S.city=out;
  }
 }

 function reloadFromStorage(){
  if(isUserBusy()){reloadPending=true;return}
  reloadPending=false;
  const st=readJson(localStorage,DATA_KEY,null);
  if(st)applyStateToMemory(st);
  if(redrawFn){
   const y=window.scrollY;
   redrawFn();
   window.scrollTo(0,y);
  }
 }

 function tryRedraw(){
  if(isUserBusy())return;
  if(reloadPending){reloadFromStorage();return}
  client?.flushDeferred?.();
 }

 function applyInMemory(applied){
  if(applied?.state)applyStateToMemory(applied.state);
  if(redrawFn){
   const y=window.scrollY;
   redrawFn();
   window.scrollTo(0,y);
  }
 }

 function renderHeaderStatus(st){
  shownStatus=st.status;
  const errLabel=st.authStopped?'다시 연결':'동기화 오류';
  const btn=document.getElementById('sync-btn');
  if(btn){
   if(!st.connected){
    btn.className='btn sync-btn';
    btn.innerHTML='기기 연결';
    btn.setAttribute('aria-label','기기 연결');
   }else{
    const map={
     connected:['ok','연결됨'],
     syncing:['ing','맞추는 중'],
     offline:['off','오프라인'],
     error:['err',errLabel],
     'need-confirm':['ing','확인 필요'],
     idle:['ok','연결됨'],
    };
    const [cls,label]=map[st.status]||map.connected;
    btn.className=`btn sync-btn st-${cls}`;
    btn.innerHTML=`<i class="sdot"></i><span>${label}</span>`;
    btn.setAttribute('aria-label',`기기 연결 상태: ${label}`);
   }
  }
  const badge=document.getElementById('sync-city-err');
  if(badge){
   if(st.connected&&(st.status==='error'||st.status==='offline'||st.status==='need-confirm')){
    const label=st.status==='offline'?'오프라인':st.status==='need-confirm'?'확인 필요':errLabel;
    badge.hidden=false;
    badge.textContent=label;
    badge.title=st.error||'';
    badge.setAttribute('aria-label',`기기 연결 상태: ${label}`);
   }else{
    badge.hidden=true;
   }
  }
  if(syncDialogOpen&&!conflictResolve)renderSyncDialog();
 }

 function updateHeaderBtn(st){
  if(syncingTimer){clearTimeout(syncingTimer);syncingTimer=null}
  if(st.status==='syncing'&&shownStatus&&shownStatus!=='syncing'){
   syncingTimer=setTimeout(()=>{
    syncingTimer=null;
    if(client&&client.getStatus().status==='syncing')renderHeaderStatus(client.getStatus());
   },600);
   return;
  }
  renderHeaderStatus(st);
 }

 function ensureSyncModal(){
  let el=document.getElementById('sync-modal');
  if(!el){
   el=document.createElement('div');
   el.id='sync-modal';
   el.className='modal';
   el.hidden=true;
   document.body.appendChild(el);
   el.addEventListener('click',e=>{if(e.target===el)closeSyncDialog()});
  }
  return el;
 }

 function openSyncDialog(triggerEl=null){
  if(client&&client.getStatus().status==='need-confirm'){
   client.syncNow({auto:false});
   return;
  }
  if(triggerEl)syncDialogTrigger=triggerEl;
  const el=ensureSyncModal();
  el.hidden=false;
  syncDialogOpen=true;
  if(!syncOverlay&&typeof window.createOverlayHistory==='function'){
   syncOverlay=window.createOverlayHistory('syncOverlay',()=>closeSyncDialog(true));
  }
  syncOverlay?.push('sync');
  renderSyncDialog();
 }

 function closeSyncDialog(fromPop=false){
  const el=document.getElementById('sync-modal');
  if(el&&!el.hidden)el.hidden=true;
  if(syncDialogOpen){
   syncDialogOpen=false;
   if(!fromPop)syncOverlay?.pop();
  }
  if(conflictResolve){
   const r=conflictResolve;
   conflictResolve=null;
   r(null);
  }
  if(syncDialogTrigger&&syncDialogTrigger.isConnected){
   syncDialogTrigger.focus({preventScroll:true});
   syncDialogTrigger=null;
  }
  tryRedraw();
 }

 function copyId(text){
  const done=()=>window.toast?.('복사했습니다');
  if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(done,()=>{})}
  else{
   const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';
   document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch{}ta.remove();done();
  }
 }

 function renderSyncDialog(){
  const el=document.getElementById('sync-modal');
  if(!el||!client)return;
  const st=client.getStatus();
  const cfg=client.getConfig();
  const escFn=window.esc||(s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
  const prevTok=el.querySelector('#sync-tok')?.value||'';
  if(!st.connected){
   el.innerHTML=`<div class="mbox sync-box" role="dialog" aria-modal="true" aria-label="기기 연결">
    <h2>기기 연결</h2>
    <ol class="sync-steps sm">
     <li><a href="${TOKEN_URL}" target="_blank" rel="noopener">GitHub 토큰 만들기</a>에서 <b>gist</b> 권한만 확인하고 생성합니다.</li>
     <li>나온 토큰(ghp_…)을 복사해 아래에 붙여 넣습니다.</li>
     <li>다른 기기에도 같은 토큰을 넣으면 일정이 맞춰집니다.</li>
    </ol>
    <form id="sync-form" novalidate>
     <label>GitHub 토큰<input type="password" id="sync-tok" autocomplete="off" placeholder="ghp_..."></label>
     <p class="bad sm" id="sync-err" role="alert" ${st.error?'':'hidden'}>${escFn(st.error||'')}</p>
     <div class="macts"><button type="submit" class="btn main">연결</button><button type="button" class="btn" data-sync-close>닫기</button></div>
    </form>
   </div>`;
   const tokInp=el.querySelector('#sync-tok');
   if(prevTok)tokInp.value=prevTok;
   const form=el.querySelector('#sync-form');
   form.onsubmit=async e=>{
    e.preventDefault();
    const tok=tokInp.value.trim();
    const errEl=el.querySelector('#sync-err');
    if(!tok){errEl.textContent='토큰을 넣어 주세요';errEl.hidden=false;return}
    errEl.hidden=true;
    try{
     await client.connect(tok);
     window.toast?.('기기를 연결했습니다');
     if(!conflictResolve)renderSyncDialog();
    }catch(err){
     if(!conflictResolve)renderSyncDialog();
     const curErr=el.querySelector('#sync-err');
     if(curErr){curErr.textContent=err?.message||'연결하지 못했습니다';curErr.hidden=false}
    }
   };
  }else if(st.authStopped){
   el.innerHTML=`<div class="mbox sync-box" role="dialog" aria-modal="true" aria-label="다시 연결">
    <h2>다시 연결</h2>
    <p class="bad sm" id="sync-err" role="alert">${escFn(st.error||'토큰이 맞지 않거나 만료됐습니다. 새 토큰으로 다시 연결해 주세요')}</p>
    <p class="sm sub" style="margin-top:8px">이 기기의 일정은 지워지지 않습니다. <a href="${TOKEN_URL}" target="_blank" rel="noopener">GitHub 토큰 만들기</a>에서 <b>gist</b> 권한으로 새 토큰을 만들어 붙여 넣으세요.</p>
    <form id="sync-form" novalidate style="margin-top:10px">
     <label>새 GitHub 토큰<input type="password" id="sync-tok" autocomplete="off" placeholder="ghp_..."></label>
     <div class="macts"><button type="submit" class="btn main" ${st.status==='syncing'?'disabled':''}>다시 연결</button><button type="button" class="btn" data-sync-close>닫기</button></div>
    </form>
    <div class="sync-gid"><span class="sub sm">Gist ID</span><code class="num">${escFn(cfg.gistId)}</code><button type="button" class="cp" data-sync-copy>복사</button></div>
    <div class="sync-disc">
     <button type="button" class="btn" data-sync-disc>이 기기 연결 끊기</button>
     <p class="sub sm">저장된 일정은 남습니다.</p>
    </div>
   </div>`;
   const tokInp=el.querySelector('#sync-tok');
   if(prevTok)tokInp.value=prevTok;
   const form=el.querySelector('#sync-form');
   form.onsubmit=async e=>{
    e.preventDefault();
    const tok=tokInp.value.trim();
    const errEl=el.querySelector('#sync-err');
    if(!tok){errEl.textContent='토큰을 넣어 주세요';errEl.hidden=false;return}
    try{
     await client.connect(tok);
     window.toast?.('다시 연결하고 일정을 맞췄습니다');
     if(!conflictResolve)renderSyncDialog();
    }catch(err){
     if(!conflictResolve)renderSyncDialog();
     const curErr=el.querySelector('#sync-err');
     if(curErr){curErr.textContent=err?.message||'연결하지 못했습니다';curErr.hidden=false}
    }
   };
  }else{
   el.innerHTML=`<div class="mbox sync-box" role="dialog" aria-modal="true" aria-label="기기 연결">
    <h2>기기 연결됨</h2>
    <p class="sm sub">마지막 맞춤: <b class="num">${escFn(fmtTime(st.lastSyncAt))}</b></p>
    ${st.error?`<p class="bad sm" role="alert" style="margin-top:8px">${escFn(st.error)}</p>`:''}
    <div class="sync-gid"><span class="sub sm">Gist ID</span><code class="num">${escFn(cfg.gistId)}</code><button type="button" class="cp" data-sync-copy>복사</button></div>
    <div class="macts">
     <button type="button" class="btn main" data-sync-now ${st.status==='syncing'?'disabled':''}>지금 맞추기</button>
     <button type="button" class="btn" data-sync-close>닫기</button>
    </div>
    <div class="sync-disc">
     <button type="button" class="btn" data-sync-disc>이 기기 연결 끊기</button>
     <p class="sub sm">저장된 일정은 남습니다.</p>
    </div>
   </div>`;
  }
  el.querySelector('[data-sync-close]')?.addEventListener('click',()=>closeSyncDialog());
  el.querySelector('[data-sync-copy]')?.addEventListener('click',()=>copyId(cfg.gistId));
  el.querySelector('[data-sync-now]')?.addEventListener('click',async()=>{
   const r=await client.syncNow({auto:false});
   if(r.ok)window.toast?.('일정을 맞췄습니다');
  });
  el.querySelector('[data-sync-disc]')?.addEventListener('click',()=>{
   client.disconnect();
   window.toast?.('연결을 끊었습니다');
   renderSyncDialog();
  });
 }

 function askConflict({localDoc,remoteDoc}){
  return new Promise(resolve=>{
   const el=ensureSyncModal();
   const tripObj=window.T||window.TRIP;
   const nm=c=>c==='family'?(tripObj?.family?.name||'가족 여행'):(tripObj?.cities?.[c]?.name||c);
   const escFn=window.esc||(s=>String(s??''));
   el.innerHTML=`<div class="mbox sync-box" role="dialog" aria-modal="true" aria-label="어느 일정을 쓸까요?">
    <h2>어느 일정을 쓸까요?</h2>
    <p class="sub sm">두 기기에 서로 다른 일정이 있습니다. 하나를 고르면 다른 쪽에도 맞춰집니다.</p>
    <div class="sync-pick">
     <button type="button" class="btn" data-pick="local"><b>이 기기의 일정</b><span class="sub sm num">${escFn(summarizePlan(localDoc,nm))}</span></button>
     <button type="button" class="btn" data-pick="remote"><b>다른 기기의 일정</b><span class="sub sm num">${escFn(summarizePlan(remoteDoc,nm))}</span></button>
    </div>
   </div>`;
   el.hidden=false;
   syncDialogOpen=true;
   conflictResolve=resolve;
   if(!syncOverlay&&typeof window.createOverlayHistory==='function'){
    syncOverlay=window.createOverlayHistory('syncOverlay',()=>closeSyncDialog(true));
   }
   syncOverlay?.push('sync-conflict');
   const done=choice=>{
    conflictResolve=null;
    el.hidden=true;
    syncDialogOpen=false;
    syncOverlay?.pop();
    resolve(choice);
   };
   el.querySelector('[data-pick="local"]').onclick=()=>done('local');
   el.querySelector('[data-pick="remote"]').onclick=()=>done('remote');
  });
 }

 TripSync.init=function(screenOpts={}){
  redrawFn=screenOpts.onRedraw||null;
  canRedrawFn=screenOpts.canRedraw||null;
  if(!client){
   client=createSyncClient({
    onStatus:updateHeaderBtn,
    onConflict:askConflict,
    onApply:applyInMemory,
    canCommit:()=>!isUserBusy(),
    onToast:(msg,o)=>window.toast?.(msg,o),
   });
  }
  renderHeaderStatus(client.getStatus());
  document.addEventListener('click',e=>{
   const b=e.target.closest('#sync-btn, #sync-city-err');
   if(b)openSyncDialog(b);
  });
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&syncDialogOpen)closeSyncDialog();
  });
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible'){
    if(client.isConnected())client.syncNow({auto:true});
   }else if(document.visibilityState==='hidden'){
    client.flushKeepalive();
   }
  });
  window.addEventListener('online',()=>{
   if(client.isConnected())client.syncNow({auto:true});
  });
  window.addEventListener('pageshow',e=>{
   if(e.persisted)reloadFromStorage();
  });
  window.addEventListener('storage',e=>{
   if(e.key===DATA_KEY||e.key===STAYS_KEY)reloadFromStorage();
  });
  document.addEventListener('focusout',()=>setTimeout(tryRedraw,0));
  if(client.isConnected()){
   setTimeout(()=>client.syncNow({auto:true}),0);
  }
  return client;
 };
 TripSync.notifySave=function(){
  if(client)client.onLocalSave(window.S,typeof window.TripLogic?.loadCustomStaysMap==='function'?window.TripLogic.loadCustomStaysMap(localStorage):null);
 };
 TripSync.flushRedraw=tryRedraw;
}
})();
