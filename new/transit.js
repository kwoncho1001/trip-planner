// 철도 선로, 기차역·버스터미널 표식, 도시철도: 전체 여행 지도와 도시 지도가 같이 쓴다.
function decodeDelta(arr){
 if(!Array.isArray(arr)||arr.length<2)return [];
 let x=arr[0],y=arr[1];
 const out=[[y/1e4,x/1e4]];
 for(let i=2;i+1<arr.length;i+=2){
  x+=arr[i];y+=arr[i+1];
  out.push([y/1e4,x/1e4]);
 }
 return out;
}
function stopKindLabel(kind){return kind==='rail'?'기차역':'버스터미널'}
function stopAriaLabel(name,kind){return `${name}, ${stopKindLabel(kind)}`}

const RAIL_SVG='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5V5a3.5 3.5 0 0 1 8 0v4.5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 9.5zM4 6.5h8M5.5 11l-2 3.5M10.5 11l2 3.5"/></svg>';
const BUS_SVG='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 11V5.5A1.5 1.5 0 0 1 3 4h10a1.5 1.5 0 0 1 1.5 1.5V11zM1.5 7.5h13M6 4v3.5M10 4v3.5"/><circle cx="4.5" cy="11.5" r="1.3" fill="currentColor"/><circle cx="11.5" cy="11.5" r="1.3" fill="currentColor"/></svg>';

const TransitLogic={decodeDelta,stopKindLabel,stopAriaLabel,RAIL_SVG,BUS_SVG};
if(typeof module!=='undefined'&&module.exports)module.exports=TransitLogic;

if(typeof window!=='undefined'){
 const _railCache=new Map();
 const _metroCache=new Map();
 const _ov=(a,b)=>Math.abs(a[0]-b[0])<(a[2]+b[2])/2&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2;
 const _esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 function ensureRailPane(m){
  if(!m.getPane('railPane')){
   const p=m.createPane('railPane');
   p.style.zIndex='350';
   p.style.pointerEvents='none';
  }
  return 'railPane';
 }

 function decodedRail(kind,lod){
  const key=`${kind}:${lod}`;
  if(!_railCache.has(key)){
   const src=window.TRANSIT?.rail?.[kind]?.[lod]||[];
   _railCache.set(key,src.map(decodeDelta).filter(a=>a.length>1));
  }
  return _railCache.get(key);
 }

 function drawRail(m,g){
  if(!g||!window.TRANSIT?.rail)return;
  const dark=Boolean(window.TripTheme?.isDark?.());
  const theme=dark?'dark':'light';
  const z=m.getZoom(),band=z>=11&&m._railInBase?3:z<=5?0:z<=7?1:2; // 가까이에서는 바탕 지도의 정밀한 선로를 쓴다
  if(g._railBand===band&&g._railTheme===theme)return;
  g._railBand=band;g._railTheme=theme;
  g.clearLayers();
  if(band===3)return;
  const pane=ensureRailPane(m);
  const lod=z>=8?'mid':'low';
  const addLines=(kind,isHsr)=>{
   const lines=decodedRail(kind,lod);
   if(!lines.length)return;
   if(z<=5){
    L.polyline(lines,{pane,color:dark?'#6b7280':'#7b807d',weight:isHsr?1.8:1.3,opacity:.8,interactive:false}).addTo(g);
   }else if(z<=7){
    L.polyline(lines,{pane,color:dark?'#9ca3af':'#474c49',weight:isHsr?2.8:2.2,opacity:.85,interactive:false}).addTo(g);
    L.polyline(lines,{pane,color:dark?'#141618':'#fff',weight:isHsr?1.5:1.1,dashArray:'4 6',opacity:.9,interactive:false}).addTo(g);
   }else{
    L.polyline(lines,{pane,color:dark?'#9ca3af':'#3c413e',weight:isHsr?3.8:3,opacity:.88,interactive:false}).addTo(g);
    L.polyline(lines,{pane,color:dark?'#141618':'#fff',weight:isHsr?2:1.5,dashArray:'6 8',opacity:.92,interactive:false}).addTo(g);
   }
  };
  addLines('rail',false);
  addLines('hsr',true);
 }

 function stopIconHtml(kind,opts={}){
  const k=kind==='rail'?'rail':'bus';
  const hot=opts.hot?' hot':'';
  const label=opts.label?`<span class="st-nm">${_esc(opts.label)}</span>`:'';
  return `<div class="st-mk k-${k}${hot}">${k==='rail'?RAIL_SVG:BUS_SVG}</div>${label}`;
 }

 function stopPopupHtml(s){
  const kind=stopKindLabel(s.kind);
  const local=s.local?`<span class="sub sm st-loc">${_esc(s.local)}</span>`:'';
  const to=s.to?`<p class="sm st-to">${/^(?:가는 곳:)|(?:다|요)\.?$/.test(s.to.trim())?_esc(s.to):'가는 곳: '+_esc(s.to)}</p>`:'';
  return `<div class="st-pop"><b>${_esc(s.name)}</b>${local}<span class="sub sm">${_esc(kind)}</span>${to}</div>`;
 }

 function drawStops(m,g,stops,opts={}){
  if(!g)return;
  g.clearLayers();
  const list=stops||window.TRANSIT?.stops||[];
  if(!list.length)return;
  const z=m.getZoom(),B=m.getBounds().pad(.1);
  const put=opts.put||[],dotBoxes=opts.dotBoxes||[];
  const excludeCity=opts.excludeCity||null;
  const showBusMinZoom=opts.showBusMinZoom??7;
  const nameMinZoom=opts.nameMinZoom??11;
  const isPh=opts.isPhone??(typeof phone==='function'?phone():false);
  const hit=isPh?32:22;

  for(const s of list){
   if(excludeCity&&s.city===excludeCity)continue;
   if(s.lat==null||s.lng==null||!B.contains([s.lat,s.lng]))continue;
   const isRail=s.kind==='rail';
   if(z<showBusMinZoom&&!isRail)continue;
   const q=m.latLngToContainerPoint([s.lat,s.lng]);
   const aria=stopAriaLabel(s.name,s.kind);

   let small=z<showBusMinZoom;
   if(!small){
    const fullBox=[q.x,q.y,24,24];
    if(put.some(b=>_ov(b,fullBox)))small=true;
   }
   if(small){
    const dotBox=[q.x,q.y,8,8];
    if(dotBoxes.some(b=>_ov(b,dotBox)))continue;
    put.push(dotBox);
    const sz=isPh?32:10;
    const mk=L.marker([s.lat,s.lng],{
     title:aria,alt:aria,zIndexOffset:isRail?60:40,
     icon:L.divIcon({className:'st-hit',iconSize:[sz,sz],html:`<span class="st-dot ${isRail?'k-rail':'k-bus'}" aria-label="${_esc(aria)}"></span>`})
    }).addTo(g);
    mk.on('click',()=>openMapPopup(m,[s.lat,s.lng],stopPopupHtml(s),{maxWidth:250,className:'cp-wrap'}));
    continue;
   }

   put.push([q.x,q.y,24,24]);
   let showName=false;
   if(z>=nameMinZoom){
    const nw=Math.min(130,s.name.length*11+14);
    const nmBox=[q.x,q.y+21,nw,18];
    if(!put.some(b=>_ov(b,nmBox))){showName=true;put.push(nmBox)}
   }
   const mk=L.marker([s.lat,s.lng],{
    title:aria,alt:aria,zIndexOffset:isRail?80:50,
    icon:L.divIcon({className:'st-hit',iconSize:[hit,hit],html:stopIconHtml(s.kind,{label:showName?s.name:''})})
   }).addTo(g);
   mk.on('click',()=>openMapPopup(m,[s.lat,s.lng],stopPopupHtml(s),{maxWidth:250,className:'cp-wrap'}));
  }
 }

 function decodedMetro(cityId){
  if(!_metroCache.has(cityId)){
   const raw=window.TRANSIT?.metro?.[cityId];
   if(!raw){_metroCache.set(cityId,null);return null}
   const lines=(raw.lines||[]).map(l=>({
    name:l.name||'',ref:l.ref||'',colour:l.colour||'#51585c',
    paths:(l.paths||[]).map(decodeDelta).filter(a=>a.length>1)
   })).filter(l=>l.paths.length);
   const stations=(raw.stations||[]).map(s=>({lat:s[1]/1e4,lng:s[0]/1e4,name:s[2]||''}));
   _metroCache.set(cityId,{lines,stations});
  }
  return _metroCache.get(cityId);
 }

 function drawMetro(m,g,cityId){
  if(!g||!cityId)return;
  const dark=Boolean(window.TripTheme?.isDark?.());
  const theme=dark?'dark':'light';
  const z=m.getZoom();
  if(z<11){
   if(g._mLines){g._mLines.clearLayers();g._mLinesOn=false}
   if(g._mSt)g._mSt.clearLayers();
   return;
  }
  const data=decodedMetro(cityId);
  if(!data)return;
  const pane=ensureRailPane(m);
  if(!g._mLines){g._mLines=L.layerGroup().addTo(g);g._mSt=L.layerGroup().addTo(g)}
  if(!g._mLinesOn||g._mLinesTheme!==theme){
   g._mLines.clearLayers();
   g._mLinesOn=true;g._mLinesTheme=theme;
   for(const l of data.lines){
    L.polyline(l.paths,{pane,color:dark?'#0b0c0d':'#fff',weight:5,opacity:.9,interactive:false}).addTo(g._mLines);
    L.polyline(l.paths,{pane,color:l.colour,weight:3,opacity:.92,interactive:false}).addTo(g._mLines);
   }
  }
  g._mSt.clearLayers();
  if(z<13)return;
  const B=m.getBounds().pad(.1),put=[];
  for(const st of data.stations){
   if(!B.contains([st.lat,st.lng]))continue;
   L.circleMarker([st.lat,st.lng],{pane,radius:3.5,color:dark?'#9aa19d':'#5d625f',weight:1.5,fillColor:dark?'#141618':'#fff',fillOpacity:1,interactive:false}).addTo(g._mSt);
   if(z>=15&&st.name){
    const q=m.latLngToContainerPoint([st.lat,st.lng]);
    const nw=Math.min(120,st.name.length*9+10);
    const box=[q.x+nw/2+6,q.y,nw,16];
    if(!put.some(b=>_ov(b,box))){
     put.push(box);
     L.marker([st.lat,st.lng],{pane,interactive:false,icon:L.divIcon({className:'mt-lb',iconSize:[0,0],html:`<span>${_esc(st.name)}</span>`})}).addTo(g._mSt);
    }
   }
  }
 }

 window.TransitMap={decodeDelta,stopKindLabel,stopAriaLabel,stopIconHtml,stopPopupHtml,drawRail,drawStops,drawMetro};
}
