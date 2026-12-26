import { pixelRendererSource } from "./pixelRenderer";
import { tileEngineSource } from "./tileEngine";
import { mapLoadingSource } from "./mapLoading";
import { fogLayerSource, fogStyle } from "./fogLayer";
import { tripTrailSource } from "./tripTrail";
import { tentSprite, worldPresenceSprite } from "./mapSprites";
import { crownIconUri } from "../avatar/spriteUris";
import { leafletCss, leafletJs } from "../vendor/leafletSource";
import { mapFontBold, mapFontSemiBold, mapFontTile } from "./mapFont";
import { flagFill, flags, rainbow } from "../ui/tokens";


// World Map document (M2-01..M2-14). Native chrome (HUD, buttons, sheets) is drawn by React
// Native above this WebView; this page draws only the pixel world: basemap, fog, reveal,
// pending edge, trail and the avatar marker.
const face = (weight: number, data: string) => `@font-face{font-family:Signika;font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
const style = `
${face(600, mapFontSemiBold)}${face(700, mapFontBold)}
html,body,#map{height:100%;margin:0;background:${fogStyle.deep}}
.leaflet-container{font-family:Signika,system-ui,-apple-system,sans-serif;background:${fogStyle.deep}}
#map-feedback{position:absolute;top:calc(var(--wb-top,12px) + 8px);left:16px;right:16px;width:max-content;max-width:calc(100% - 32px);box-sizing:border-box;z-index:1000;display:flex;align-items:center;gap:8px;background:#12203aeb;padding:6px 6px 6px 14px;border:1px solid #ffffff33;border-radius:20px;color:#fff;font:600 14px/18px Signika,system-ui,-apple-system,sans-serif;box-shadow:0 8px 24px #0a122459}
#map-feedback[hidden]{display:none}
.wb-still .leaflet-tile,.wb-still .leaflet-zoom-animated,.wb-still .leaflet-pane{transition:none!important}
#map-feedback button{min-height:44px;color:#16243e;background:#ffcc43;border:0;border-radius:22px;padding:0 16px;font:700 15px Signika,system-ui,-apple-system,sans-serif;cursor:pointer}
.pixel-tile{image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none}
.fog-layer{position:absolute;left:0;top:0;pointer-events:none;image-rendering:pixelated}
.wb-avatar{position:relative;width:48px;height:60px;pointer-events:none}
.wb-avatar .ground{position:absolute;left:6px;top:45px;width:36px;height:11px;box-sizing:border-box;border-radius:50%;background:#0a1224e6;border:2px solid #f3f4ee}
.wb-avatar img{position:absolute;left:8px;top:14px;width:33px;height:38px;image-rendering:pixelated;image-rendering:crisp-edges}
/* Clothes that move (change 0060): 27 x 23 drawn pixels, so 6 more on the left and 7 above, with every
   frame beside the next and a clear column between them. */
.wb-avatar .moves{position:absolute;left:-7.23px;top:-3.73px;width:68.54px;height:58.27px;overflow:hidden}
.wb-avatar .moves img{left:0;top:0;height:100%}
@keyframes wb-moves{to{transform:translateX(-100%)}}
/* design/pets 06: the unicorn 38.7 pt wide on the avatar's right, a step behind, with its own contact shadow. */
.wb-avatar .pet-ground{position:absolute;left:46px;top:46px;width:32px;height:9px;border-radius:50%;background:#0a122459}
.wb-avatar img.pet{left:41px;top:14px;width:39px;height:39px}
.wb-runner{position:relative;width:0;height:0}
.wb-runner .pet-ground{position:absolute;left:-16px;top:-4px;width:32px;height:9px;border-radius:50%;background:#0a122459}
.wb-runner img{position:absolute;left:-20px;top:-36px;width:39px;height:39px;image-rendering:pixelated;image-rendering:crisp-edges}
.wb-reach{transform:translate(-50%,-50%);width:46px;height:20px;box-sizing:border-box;border-radius:10px;background:#101d34;color:#f9faff;font:700 12px/20px Signika,system-ui,-apple-system,sans-serif;text-align:center}
/* An evening over the ground while an adventure is paused (design/places map 09): it darkens everything below the player,
   and the camp's light keeps the ground around them warm. */
.wb-dusk{position:absolute;background:#454a70}
.wb-glow{image-rendering:pixelated;image-rendering:crisp-edges}
.leaflet-dusk-pane{mix-blend-mode:multiply;animation:wb-dusk .7s ease-out}
.wb-still .leaflet-dusk-pane{animation:none}
@keyframes wb-dusk{from{opacity:0}}
.wb-evening .wb-owner{filter:brightness(.55)}
.wb-tent{display:block;width:72px;height:68px;image-rendering:pixelated;image-rendering:crisp-edges}
.wb-start{width:20px;height:20px;box-sizing:border-box;background:#fffefb;border:4px solid #16243e}
/* Owner tags (design/journeys 05, T05): a 24 pt tag with 5 pt corners, Signika Bold 13 in capitals. The frames
   draw a flag; D24 keeps the owner's current appearance beside the name, so the portrait takes the flag's place. */
.wb-owner{transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;white-space:nowrap;border:0;border-radius:5px;height:24px;box-sizing:border-box;padding:0 12px 0 6px;font:700 13px/24px Signika,system-ui,-apple-system,sans-serif;text-transform:uppercase;letter-spacing:0;cursor:pointer}
.wb-owner .wb-face{width:18px;height:18px;border-radius:4px;box-sizing:border-box;border:0;image-rendering:pixelated;background:#101d34;object-fit:cover}
.wb-owner .wb-crown{height:10px;image-rendering:pixelated}
/* A closed loop (design/places map 36): each cell flashes and takes the player's color, then the flag goes up. */
.wb-catch{animation:wb-catch .45s steps(5,end) both}
@keyframes wb-catch{0%{fill:#fffefb;fill-opacity:0;stroke-opacity:0}1%{fill:#fffefb;fill-opacity:.95}40%{fill:#fffefb;fill-opacity:.8}}
.wb-flag img{display:block;position:absolute;left:0;bottom:0;image-rendering:pixelated;image-rendering:crisp-edges}
.wb-flag.up img{animation:wb-up .4s steps(4,end) .5s both}
@keyframes wb-up{0%{transform:translateY(-34px);opacity:0}1%{opacity:1}75%{transform:none}88%{transform:translateY(-4px)}}
.wb-sparks i{position:absolute;animation:wb-spark .9s steps(6,end) both}
@keyframes wb-spark{0%{opacity:0;transform:translateY(8px)}20%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
.wb-dots .wb-owner{padding:2px}.wb-dots .wb-owner .wb-face{width:30px;height:30px}
.wb-dots .wb-owner .wb-name,.wb-dots .wb-owner .wb-crown{display:none}
body.wb-tiles-down #pixel-status{visibility:hidden}
#pixel-status{position:absolute;left:16px;top:calc(var(--wb-top,12px) + 8px);z-index:999;display:none;max-width:70%;background:#12203ab8;color:#fff;border:1px solid #ffffff33;border-radius:16px;padding:6px 12px;font:600 12px/1.4 Signika,system-ui,-apple-system,sans-serif;pointer-events:none}
`;


/*
 * Early boot (before Leaflet loads): start the tile worker so the TileJSON, the
 * IndexedDB open and the worker's own startup overlap the Leaflet download.
 * The worker is a Blob made from the renderer + engine scripts of this page;
 * if Workers are unavailable (or fail to start) the same engine runs on the
 * main thread.
 */
const backendBoot = String.raw`
(function(){
const GLUE="var eng=WaybornEngine.create();self.onmessage=function(e){var m=e.data;(m.op==='detail'?eng.detail(m.cx,m.cy):eng.draw(m)).then(function(r){self.postMessage({t:'ok',id:m.id,r:r},r.data?[r.data.buffer]:[])},function(err){self.postMessage({t:'err',id:m.id,msg:String(err&&err.message||err)})})};self.postMessage({t:'ready'});";
const pending=new Map();let seq=0,worker=null,local=null,ready=false,timer=0;
function useLocal(){
  if(local)return;clearTimeout(timer);local=WaybornEngine.create();
  if(worker){try{worker.terminate()}catch(e){}worker=null}
  const p=[...pending.values()];pending.clear();p.forEach(j=>(j.req.op==='detail'?local.detail(j.req.cx,j.req.cy):local.draw(j.req)).then(j.res,j.rej));
}
try{
  const src=document.getElementById('wb-renderer').textContent+'\n'+document.getElementById('wb-engine').textContent+'\n'+GLUE;
  worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
  worker.onmessage=e=>{const m=e.data;if(m.t==='ready'){ready=true;clearTimeout(timer);return}
    const j=pending.get(m.id);if(!j)return;pending.delete(m.id);if(m.t==='ok')j.res(m.r);else j.rej(new Error(m.msg))};
  worker.onerror=()=>useLocal();
  timer=setTimeout(()=>{if(!ready)useLocal()},4000);
}catch(e){useLocal()}
function call(msg){
  if(local)return msg.op==='detail'?local.detail(msg.cx,msg.cy):local.draw(msg);
  return new Promise((res,rej)=>{const id=++seq;pending.set(id,{req:msg,res,rej});worker.postMessage(Object.assign({id},msg))});
}
window.wbBackend={
  mode:()=>local?'main thread':'worker',
  draw(req){return call({op:'draw',z:req.z,x:req.x,y:req.y,pass:req.pass})},
  detail(cx,cy){return call({op:'detail',cx,cy})}
};
})();
`;

/*
 * Pixel mode controller. Leaflet keeps panning/zooming and the hero marker; an
 * L.GridLayer of 256 px canvases (one per display tile, on Leaflet's own tile
 * grid) shows WaybornPixel output above the raster tiles, which stay underneath
 * until a pixel tile arrives. Tiles are drawn by the worker; finished tiles live
 * in a memory LRU. Panning only creates the newly visible tiles.
 */
const pixelController = String.raw`
const S=3,TS=256,MINZ=16,MAXZ=19,CAP=300,TWO_PASS=false,FLIGHT=4;
map.createPane('pixel').style.zIndex=350;
const statusEl=document.getElementById('pixel-status');
function status(t){statusEl.textContent=t||'';statusEl.style.display=t?'block':'none'}
const perf=window.wbPerf={firstGround:null,firstFull:null,tiles:[],fails:0,backend:'',detail:[],detailFails:0};
const lru=new Map();            // 'z/x/y' -> {pass:1|2, cv, aw, ah, ax0, ay0}
const live=new Map();           // 'z/x/y' -> Set of tile canvases on screen
const jobs=new Map();           // 'z/x/y'+pass -> job
const msAcc=new Map();          // 'z/x/y' -> render ms so far (ground + objects)
const stats={drawn:0,hits:0,sumMs:0,retries:0,cells:0};
const dJobs=new Map(),dReady=new Set();let dFlight=0;const DFLIGHT=2;
let pixelOn=false,inflight=0,ahead=[],pathPts=[],planTimer=0,statTimer=0;
function lruGet(k){const e=lru.get(k);if(e){lru.delete(k);lru.set(k,e)}return e}
function lruSet(k,e){lru.delete(k);lru.set(k,e);while(lru.size>CAP)lru.delete(lru.keys().next().value)}
function paint(c,e){const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,TS,TS);x.drawImage(e.cv,S*e.ax0-TS*c._x,S*e.ay0-TS*c._y,e.aw*S,e.ah*S);loading.tileDrawn();if(c._done){const d=c._done;c._done=null;d(null,c)}}
function showStatus(){statTimer=0;
  if(!pixelOn){status('');return}
  if(map.getZoom()<MINZ){status('Zoom in to enter the pixel world');return}
  status(stats.drawn || stats.hits ? '' : stats.retries ? 'Pixel tiles delayed · standard map shown where available' : 'Loading pixel tiles…')}
function soonStatus(){if(!statTimer)statTimer=setTimeout(showStatus,150)}

const PixelGrid=L.GridLayer.extend({
  createTile(coords,done){
    const c=document.createElement('canvas');c.width=c.height=TS;c.className='pixel-tile';
    const key=coords.z+'/'+coords.x+'/'+coords.y;c._k=key;c._x=coords.x;c._y=coords.y;c._done=done;
    let set=live.get(key);if(!set)live.set(key,set=new Set());set.add(c);
    const e=lruGet(key);
    // Leaflet registers the tile after createTile returns, before accepting done().
    if(e)requestAnimationFrame(()=>{
      if(!live.get(key)?.has(c)||!c._done)return;
      const cached=lru.get(key)||e;
      paint(c,cached);
      if(cached.pass===2){stats.hits++;soonStatus()}
    });
    needDetail(cellsOf(coords.z,coords.x,coords.y),0);
    want(coords.z,coords.x,coords.y,true,0);
    return c;
  }
});
const pixelGrid=new PixelGrid({pane:'pixel',tileSize:TS,minZoom:MINZ,maxZoom:MAXZ,keepBuffer:1,updateWhenIdle:false});
pixelGrid.on('tileunload',e=>{const c=e.tile,set=live.get(c._k);if(set){set.delete(c);if(!set.size)live.delete(c._k)}});

function targetZoom(){return map._animatingZoom&&map._animateToZoom!==undefined?map._animateToZoom:map.getZoom()}
function visible(){const z=map.getZoom(),b=map.getPixelBounds();return{z,x0:Math.floor(b.min.x/TS),x1:Math.floor((b.max.x-1)/TS),y0:Math.floor(b.min.y/TS),y1:Math.floor((b.max.y-1)/TS)}}
function inRange(j){const v=visible();if(j.z!==v.z&&j.z!==targetZoom())return false;if(j.z!==v.z)return true;
  if(j.x>=v.x0-2&&j.x<=v.x1+2&&j.y>=v.y0-2&&j.y<=v.y1+2)return true;
  return ahead.some(a=>a[0]===j.x&&a[1]===j.y)}

/* A tile is wanted at priority 0 (visible, ground), 1 (visible, objects) or 2 (prefetch). Never aborted by panning. */
function want(z,x,y,full,prio,redo){
  const key=z+'/'+x+'/'+y,e=lru.get(key);
  if(!redo&&e&&(e.pass===2||(!full&&e.pass>=1)))return;
  const pass=(!e&&TWO_PASS&&prio<2)?'g':'f',jk=key+pass,old=jobs.get(jk);
  if(old){if(prio<old.prio)old.prio=prio;return}
  jobs.set(jk,{jk,key,z,x,y,pass,prio,tries:0,at:0,running:false});
  pump();
}
function pump(){
  if(!pixelOn)return;
  while(inflight<FLIGHT){
    let best=null;const t=Date.now();
    for(const j of jobs.values()){if(j.running)continue;if(!inRange(j)){jobs.delete(j.jk);continue}if(j.at>t)continue;if(!best||j.prio<best.prio)best=j}
    if(!best)break;run(best);
  }
}
async function run(j){
  j.running=true;inflight++;
  try{const r=await wbBackend.draw({z:j.z,x:j.x,y:j.y,pass:j.pass});done(j,r);if(jobs.get(j.jk)===j)jobs.delete(j.jk)}
  catch(err){
    j.running=false;j.tries++;perf.fails++;stats.retries++;
    j.at=Date.now()+Math.min(10000,400*Math.pow(2,j.tries));setTimeout(pump,j.at-Date.now()+20);
    const set=live.get(j.key);if(set)set.forEach(c=>{if(c._done){const d=c._done;c._done=null;d(err,c)}});   // raster tile stays visible; the job keeps retrying
    soonStatus();
  }finally{inflight--;pump()}
}
function done(j,r){
  const cv=document.createElement('canvas');cv.width=r.aw;cv.height=r.ah;
  cv.getContext('2d').putImageData(new ImageData(r.data instanceof Uint8ClampedArray?r.data:new Uint8ClampedArray(r.data),r.aw,r.ah),0,0);
  const e={pass:j.pass==='g'?1:2,cv,aw:r.aw,ah:r.ah,ax0:r.ax0,ay0:r.ay0,det:!!r.detail},prev=lru.get(j.key);
  if(!prev||prev.pass<=e.pass||(e.det&&!prev.det))lruSet(j.key,e);
  const acc=(msAcc.get(j.key)||0)+r.ms;msAcc.set(j.key,acc);if(msAcc.size>1000)msAcc.delete(msAcc.keys().next().value);
  perf.tiles.push({k:j.key,pass:j.pass,ms:r.ms,at:performance.now()});
  const now=performance.now();if(perf.firstGround===null)perf.firstGround=now;if(e.pass===2&&perf.firstFull===null)perf.firstFull=now;
  if(e.pass===2){stats.drawn++;stats.sumMs+=acc;msAcc.delete(j.key)}
  const set=live.get(j.key);if(set)set.forEach(c=>paint(c,e));
  if(j.pass==='g'&&inRange(j))want(j.z,j.x,j.y,true,1);
  if(!r.detail&&r.missing&&r.missing.length){
    if(r.missing.every(c=>dReady.has(c[0]+'/'+c[1]))){r.missing.forEach(c=>dReady.delete(c[0]+'/'+c[1]));}   // the engine lost a cell it had: fetch again
    if(j.prio<2)needDetail(r.missing,0);   // the prefetch ring only draws what is on hand; its detail is fetched when it scrolls into view
  }
  soonStatus();
}

/* Detail cells (z16 tiles of OSM trees, small paths, land use): fetched in the background, at most 2 at a time,
   retried with backoff, never blocking a tile. When a cell lands the tiles it touches are redrawn. */
function cellsOf(z,x,y){return WaybornPixel.sourceTiles(z,WaybornPixel.tileRect(x,y),WaybornPixel.DETAIL_Z)}
function needDetail(cells,prio){
  cells.forEach(c=>{const k=c[0]+'/'+c[1];if(dReady.has(k))return;const j=dJobs.get(k);if(j){if(prio<j.prio)j.prio=prio;return}dJobs.set(k,{k,x:c[0],y:c[1],prio,tries:0,at:0,running:false})});
  dpump();
}
function dpump(){
  if(!pixelOn)return;
  while(dFlight<DFLIGHT){
    let best=null;const t=Date.now();
    for(const j of dJobs.values()){if(j.running||j.at>t)continue;if(!best||j.prio<best.prio)best=j}
    if(!best)break;drun(best);
  }
}
async function drun(j){
  j.running=true;dFlight++;const t0=performance.now();
  try{await wbBackend.detail(j.x,j.y);dJobs.delete(j.k);dReady.add(j.k);perf.detail.push({k:j.k,ms:performance.now()-t0,at:performance.now()});stats.cells++;refreshDetail()}
  catch(err){j.running=false;j.tries++;perf.detailFails++;j.at=Date.now()+Math.min(60000,4000*Math.pow(2,j.tries-1));setTimeout(dpump,j.at-Date.now()+20)}
  finally{dFlight--;dpump();soonStatus()}
}
function refreshDetail(){
  for(const [key,e] of [...lru]){
    if(e.det)continue;
    const p=key.split('/').map(Number),cells=cellsOf(p[0],p[1],p[2]);
    if(!cells.every(c=>dReady.has(c[0]+'/'+c[1])))continue;
    if(live.has(key))want(p[0],p[1],p[2],true,0,true);else lru.delete(key);
  }
}

/* Prefetch one ring beyond the view, plus 3 tiles ahead along the walking direction of the last GPS fixes. */
function plan(){
  planTimer=0;if(!pixelOn||map.getZoom()<MINZ)return;
  const v=visible(),n=pathPts.length;ahead=[];
  if(n>=2){
    const a=map.project(pathPts[Math.max(0,n-4)],v.z),b=map.project(pathPts[n-1],v.z),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len>8)for(let k=1;k<=3;k++){const t=[Math.floor((b.x+dx/len*TS*k)/TS),Math.floor((b.y+dy/len*TS*k)/TS)];if(!ahead.some(q=>q[0]===t[0]&&q[1]===t[1]))ahead.push(t)}
  }
  for(let y=v.y0;y<=v.y1;y++)for(let x=v.x0;x<=v.x1;x++)if(live.has(v.z+'/'+x+'/'+y))want(v.z,x,y,true,0);   // a job dropped mid-zoom-animation is asked again
  for(let y=v.y0-1;y<=v.y1+1;y++)for(let x=v.x0-1;x<=v.x1+1;x++)if(x<v.x0||x>v.x1||y<v.y0||y>v.y1)want(v.z,x,y,true,2);
  ahead.forEach(t=>{want(v.z,t[0],t[1],true,2);needDetail(cellsOf(v.z,t[0],t[1]),1)});
}
function soonPlan(){if(!planTimer)planTimer=setTimeout(plan,120)}

function setPixel(on){on=!!on;if(on===pixelOn)return;pixelOn=on;
  if(on){pixelGrid.addTo(map);showStatus();soonPlan();pump();dpump()}
  else{map.removeLayer(pixelGrid);jobs.clear();ahead=[];status('')}}
map.on('moveend',soonPlan);
map.on('zoomend',()=>{showStatus();soonPlan()});
`;

/** Tiles never loaded while offline show plain fog blue with a label (M2-13). */
const missingTile =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><style>${face(600, mapFontTile)}</style><rect width="256" height="256" fill="${fogStyle.near}"/><text x="128" y="132" text-anchor="middle" font-family="Signika,system-ui,sans-serif" font-size="13" font-weight="600" fill="#56698a">Map not loaded</text></svg>`,
  );

export const mapDocument = `<!doctype html>
<html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"><style>${leafletCss}</style><style>${style}</style></head>
<body><div id="map"></div><div id="pixel-status"></div>
<div id="map-feedback"><span id="map-status" role="status">Loading map…</span><button id="map-retry" type="button" hidden>Retry map</button></div>
<script id="wb-leaflet">${leafletJs}</script><script id="wb-renderer">${pixelRendererSource}</script><script id="wb-engine">${tileEngineSource}</script><script>${backendBoot}</script>
<script>
const feedback=document.getElementById('map-feedback');
const message=document.getElementById('map-status');
const retry=document.getElementById('map-retry');
// The native Map says "Map unavailable" in its own sheet and retries (design/journeys M05); the document
// itself shows only "Loading map…".
function postTiles(state){
  const data=JSON.stringify({type:'wayborn-tiles',state});
  if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(data);else if(window.parent!==window)window.parent.postMessage(data,'*');
}
const loading=${mapLoadingSource}(state=>{
  feedback.hidden=state!=='loading';
  // M05: with no basemap the native sheet speaks for the map; the pixel fallback note would repeat it.
  document.body.classList.toggle('wb-tiles-down',state==='unavailable');
  retry.hidden=true;
  message.textContent='Loading map…';
  postTiles(state);
});
let latest;
let applyUpdate;
let latestDiscovery;
let applyDiscovery;
let latestTerritory;
let applyTerritory;
let latestCapture=null;
let applyCapture;
let latestStart=null;
let applyStart;
let latestPet=null;
let applyPet;
window.updateWayborn=data=>{
  if(data?.type==='wayborn-retry-tiles'){loadMap();return;}
  if(data?.type==='wayborn-discovery'){
    latestDiscovery={confirmed:[],provisional:[],...latestDiscovery,...data.discovery};
    if(applyDiscovery)applyDiscovery();
    return;
  }
  if(data?.type==='wayborn-pet'){
    latestPet=data.pet;
    if(applyPet)applyPet();
    return;
  }
  if(data?.type==='wayborn-territory-layer'){
    latestTerritory=data;
    if(applyTerritory)applyTerritory();
    return;
  }
  if(data?.type==='wayborn-capture'){
    latestCapture=data.capture;
    if(applyCapture)applyCapture();
    return;
  }
  if(data?.type==='wayborn-loop-start'){
    latestStart=data.start;
    if(applyStart)applyStart();
    return;
  }
  if(!data||data.type!=='wayborn-location')return;
  latest=data;
  if(data.insets){
    document.documentElement.style.setProperty('--wb-top',data.insets.top+'px');
  }
  if(applyUpdate)applyUpdate(data);
};
window.addEventListener('message',e=>{
  if(e.source!==window.parent)return;
  try{window.updateWayborn(typeof e.data==='string'?JSON.parse(e.data):e.data)}catch{}
});
// Leaflet is inlined (src/vendor/leafletSource.ts), so the map, fog, trail and avatar
// appear without a connection; only the basemap tiles need the network.
let redraw;
function loadMap(){
  loading.begin();
  if(redraw)redraw();else initializeMap();
}
retry.addEventListener('click',loadMap);
function initializeMap(){
const preview=[46.0514,14.506];
// No zoom buttons: pinch and double-tap zoom; the native layers and recenter buttons sit above. The credits are native too
// (src/map/credits.ts), at the end of the pack that covers the map's lower edge.
const map=L.map('map',{zoomControl:false,attributionControl:false}).setView(preview,17);
window.wbView={center:()=>map.getCenter(),zoom:()=>map.getZoom()};/* read by the UI tests, like wbFog */
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,errorTileUrl:${JSON.stringify(missingTile)}});
// The "Map not loaded" placeholder (M2-13) is not a drawable basemap tile (MAP-04).
tiles.on('tileload',e=>{if(!String(e.tile.src).startsWith('data:'))loading.tileDrawn()}).addTo(map);
redraw=()=>tiles.redraw();
${pixelController}
window.wbPerf.backend=wbBackend.mode();setPixel(true);

/* Fog of war (FOG-04/05, D17 decisions 5 and 14). One canvas in a pane above the basemap and
   below the trail and avatar. Revealed squares are left transparent, so the terrain shows
   unchanged; pending squares get only a dashed ink edge where they meet fog. */
const Fog=${fogLayerSource};
/* The canvas covers the view plus MARGIN squares on each side and moves with the map pane, so
   panning redraws nothing until the view has moved SLACK squares from where it was drawn. The
   view always keeps MARGIN-SLACK (9) squares of context, enough for the near and mid bands. */
const STEP=${fogStyle.step},SLACK=4,MARGIN=13,BAND=['${fogStyle.near}','${fogStyle.mid}','${fogStyle.deep}'];
map.createPane('fog').style.zIndex=380;
const fogCanvas=document.createElement('canvas');
fogCanvas.className='fog-layer leaflet-zoom-animated';
map.getPane('fog').appendChild(fogCanvas);
let fogRings={zoom:null,source:null,confirmed:[],pending:[]},fogState=null,fogFrame=0,fogForce=false,fogRedraws=0;
function project(rings,z){return rings.map(ring=>ring.map(p=>{const w=map.project([p[0],p[1]],z);return[w.x,w.y]}))}
function drawFog(){
  fogFrame=0;
  const force=fogForce;fogForce=false;
  const z=map.getZoom(),source=latestDiscovery||{confirmed:[],provisional:[]};
  const size=map.getSize(),origin=map.getPixelOrigin(),tl=map.containerPointToLayerPoint([0,0]).add(origin);
  const gx0=Math.floor(tl.x/STEP)-MARGIN,gy0=Math.floor(tl.y/STEP)-MARGIN;
  const cols=Math.ceil(size.x/STEP)+2*MARGIN+1,rows=Math.ceil(size.y/STEP)+2*MARGIN+1;
  // Still covered by the drawn canvas: nothing to do while panning (W4).
  if(!force&&fogState&&fogState.zoom===z&&fogState.source===source&&fogState.cols===cols&&fogState.rows===rows&&
    Math.abs(gx0-fogState.gx0)<=SLACK&&Math.abs(gy0-fogState.gy0)<=SLACK)return;
  fogRedraws++;
  if(fogRings.zoom!==z||fogRings.source?.confirmed!==source.confirmed)fogRings.confirmed=project(source.confirmed,z);
  if(fogRings.zoom!==z||fogRings.source?.provisional!==source.provisional)fogRings.pending=project(source.provisional,z);
  fogRings.zoom=z;fogRings.source=source;
  const confirmed=Fog.rasterize(fogRings.confirmed,gx0,gy0,cols,rows,STEP);
  const pending=Fog.rasterize(fogRings.pending,gx0,gy0,cols,rows,STEP);
  const grid=Fog.classify(confirmed,pending,cols,rows);
  const dpr=Math.min(2,window.devicePixelRatio||1),w=cols*STEP,h=rows*STEP;
  if(fogCanvas.width!==Math.round(w*dpr)||fogCanvas.height!==Math.round(h*dpr)){
    fogCanvas.width=Math.round(w*dpr);fogCanvas.height=Math.round(h*dpr);
    fogCanvas.style.width=w+'px';fogCanvas.style.height=h+'px';
  }
  L.DomUtil.setPosition(fogCanvas,L.point(gx0*STEP-origin.x,gy0*STEP-origin.y));
  const ctx=fogCanvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  for(let b=0;b<3;b++){
    ctx.fillStyle=BAND[b];
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;if(grid.kind[i]===Fog.FOG&&grid.band[i]===b)ctx.fillRect(x*STEP,y*STEP,STEP,STEP)}
  }
  ctx.fillStyle='${fogStyle.star}';
  Fog.stars(grid.kind,grid.band,gx0,gy0,cols,rows).forEach(([x,y])=>{ctx.fillRect(x*STEP+4,y*STEP,4,12);ctx.fillRect(x*STEP,y*STEP+4,12,4)});
  const edges=Fog.pendingEdges(grid.kind,cols,rows);
  ctx.setLineDash([${fogStyle.pendingEdgeDash.join(",")}]);ctx.lineWidth=${fogStyle.pendingEdgeWidth};ctx.strokeStyle='${fogStyle.pendingEdge}';ctx.lineCap='butt';
  ctx.beginPath();
  edges.forEach(([x0,y0,x1,y1])=>{ctx.moveTo(x0*STEP,y0*STEP);ctx.lineTo(x1*STEP,y1*STEP)});
  ctx.stroke();ctx.setLineDash([]);
  fogState={gx0,gy0,cols,rows,zoom:z,source,kind:grid.kind,band:grid.band,edges,origin:L.point(gx0*STEP,gy0*STEP)};
}
function soonFog(){if(!fogFrame)fogFrame=requestAnimationFrame(drawFog)}
function redrawFog(){fogForce=true;soonFog()}
map.on('move',soonFog);
map.on('zoomend viewreset resize',redrawFog);
map.on('zoomanim',e=>{
  if(!fogState)return;
  const nw=map.unproject(fogState.origin,fogState.zoom);
  L.DomUtil.setTransform(fogCanvas,map._latLngToNewLayerPoint(nw,e.zoom,e.center),map.getZoomScale(e.zoom,fogState.zoom));
});
/* Read-only inspection for the FOG-04 browser test: what the fog shows at a place. */
window.wbFog={
  at(lat,lng){
    if(!fogState)return null;
    const p=map.project([lat,lng],fogState.zoom),x=Math.floor(p.x/STEP)-fogState.gx0,y=Math.floor(p.y/STEP)-fogState.gy0;
    if(x<0||y<0||x>=fogState.cols||y>=fogState.rows)return null;
    const i=y*fogState.cols+x,k=fogState.kind[i];
    return k===Fog.CONFIRMED?'confirmed':k===Fog.PENDING?'pending':['fog-near','fog-mid','fog-deep'][fogState.band[i]];
  },
  pixel(x,y){
    const r=fogCanvas.getBoundingClientRect(),dpr=fogCanvas.width/r.width;
    return Array.from(fogCanvas.getContext('2d').getImageData(Math.floor((x-r.left)*dpr),Math.floor((y-r.top)*dpr),1,1).data);
  },
  edges(){
    if(!fogState)return[];
    const r=fogCanvas.getBoundingClientRect();
    return fogState.edges.map(([x0,y0,x1,y1])=>[r.left+x0*STEP,r.top+y0*STEP,r.left+x1*STEP,r.top+y1*STEP]);
  },
  point(lat,lng){const p=map.latLngToContainerPoint([lat,lng]),c=map.getContainer().getBoundingClientRect();return[c.left+p.x,c.top+p.y]},
  basemapFilter(){return getComputedStyle(map.getPane('tilePane')).filter+'|'+getComputedStyle(map.getPane('pixel')).filter},
  redraws(){return fogRedraws},
};
applyDiscovery=()=>{if(latestDiscovery)redrawFog()};
applyDiscovery();
soonFog();

/* Territory (M4): owner colours and tags above the fog. The data holds only ground inside the
   revealed map. Ground captured by this adventure has the player's color at once (change 0071), with the lines of its cells. */
map.createPane('territory').style.zIndex=390;
const territoryLayer=L.layerGroup().addTo(map),captureLayer=L.layerGroup().addTo(map),startLayer=L.layerGroup().addTo(map);
const FILL=${flagFill},OWN=${JSON.stringify(flags.green)};
const CROWN_ICON='${crownIconUri()}';
function press(owner){
  const message=JSON.stringify({type:'wayborn-territory',name:owner.name,mine:owner.mine});
  if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(message);else if(window.parent!==window)window.parent.postMessage(message,'*');
}
applyTerritory=()=>{
  territoryLayer.clearLayers();
  const data=latestTerritory;if(!data)return;
  (data.territory||[]).forEach(owner=>{
    /* Guild ground keeps its owner's name, portrait and chosen color; the guild's blue is its edge. */
    const look=owner.colour;
    L.polygon(owner.polygons,{pane:'territory',color:look.edge,weight:owner.guild?4:3,fillColor:look.fill,fillOpacity:FILL}).on('click',()=>press(owner)).addTo(territoryLayer);
    // Names are other players' input: set as text, never as markup.
    const tag=document.createElement('button');tag.type='button';tag.className='wb-owner';
    tag.style.background=look.tag;tag.style.color='#f9faff';
    const face=document.createElement('img');face.className='wb-face';face.alt='';face.src=owner.portrait||'';face.style.borderColor=look.edge;
    const label=document.createElement('span');label.className='wb-name';label.textContent=owner.mine?'You':owner.name;
    tag.appendChild(face);tag.appendChild(label);
    if(owner.crown){const crown=document.createElement('img');crown.className='wb-crown';crown.alt='';crown.src=CROWN_ICON;tag.appendChild(crown)}
    tag.setAttribute('aria-label',(owner.mine?'Your territory':(owner.guild?'Guild territory held by ':'Territory held by ')+owner.name)+(owner.mine&&owner.guild?', in your guild':''));
    if(owner.guild)tag.dataset.guild='1';
    L.marker(owner.label,{keyboard:false,zIndexOffset:200,icon:L.divIcon({className:'wb-owner-anchor',iconSize:[0,0],html:tag})}).on('click',()=>press(owner)).addTo(territoryLayer);
  });
};
applyStart=()=>{
  startLayer.clearLayers();
  if(latestStart)L.circleMarker(latestStart,{pane:'territory',radius:16,color:'#ffcc43',weight:4,fill:false,interactive:false}).addTo(startLayer);
};
/* The latest loop that filled cell by cell, so a repeated message never plays it again. */
let filled=0,fillTimer=0,filling=null;
const middleOf=ring=>[ring.reduce((sum,p)=>sum+p[0],0)/ring.length,ring.reduce((sum,p)=>sum+p[1],0)/ring.length];
function drawCapture(playing){
  captureLayer.clearLayers();
  const data=latestCapture;if(!data)return;
  const {fill,edge}=data.colour,fresh=playing?data.fresh.cells:[],starts=new Set(fresh.map(ring=>ring[0].join())),there=fresh.length?data.cells.filter(ring=>!starts.has(ring[0].join())):data.cells;
  if(there.length)L.polygon(there.map(ring=>[ring]),{pane:'territory',color:edge,opacity:.38,weight:1.5,fillColor:fill,fillOpacity:FILL,interactive:false}).addTo(captureLayer);
  if(!playing&&data.shapes.length)L.polygon(data.shapes,{pane:'territory',color:edge,weight:3,fill:false,interactive:false}).addTo(captureLayer);
  if(playing){
    const from=map.latLngToLayerPoint(data.fresh.from),far=fresh.map(ring=>from.distanceTo(map.latLngToLayerPoint(middleOf(ring)))),most=Math.max(1,...far);
    fresh.forEach((ring,i)=>{const cell=L.polygon(ring,{pane:'territory',color:edge,opacity:.38,weight:1.5,fillColor:fill,fillOpacity:FILL,interactive:false,className:'wb-catch'}).addTo(captureLayer).getElement();
      if(cell)cell.style.animationDelay=Math.round(far[i]/most*700)+'ms'});
    const box=L.latLngBounds(fresh.flat()),a=map.latLngToLayerPoint(box.getNorthWest()),b=map.latLngToLayerPoint(box.getSouthEast()),w=b.x-a.x,h=b.y-a.y;
    const sparks=[[.05,.1,6,'#ffce51'],[.42,-.06,5,'#fffefb'],[.93,.02,6,'#ffce51'],[1.03,.45,5,fill],[-.05,.52,5,'#fffefb'],[.96,.85,6,fill],[.55,1.03,5,'#ffce51'],[-.02,.3,4,'#ffce51'],[.7,-.03,4,fill]]
      .map(([x,y,s,colour],i)=>'<i style="left:'+Math.round(x*w)+'px;top:'+Math.round(y*h)+'px;width:'+s+'px;height:'+s+'px;background:'+colour+';animation-delay:'+(450+i%3*130)+'ms"></i>').join('');
    L.marker(box.getNorthWest(),{interactive:false,keyboard:false,icon:L.divIcon({className:'wb-sparks',iconSize:[0,0],html:sparks})}).addTo(captureLayer);
  }
  if(data.flag){const k=data.fresh?3.4:2.4;
    L.marker(data.flag.at,{interactive:false,keyboard:false,zIndexOffset:100,icon:L.divIcon({className:'wb-flag'+(playing?' up':''),iconSize:[0,0],html:'<img alt="" src="'+data.flag.uri+'" style="width:'+11*k+'px;height:'+14*k+'px;left:'+-1.5*k+'px">'})}).addTo(captureLayer)}
}
applyCapture=()=>{
  const fresh=latestCapture&&latestCapture.fresh;
  /* Too many cells to move one by one, or Reduce Motion: they are simply there. */
  if(fresh&&fresh.id!==filled){filled=fresh.id;filling=null;clearTimeout(fillTimer);
    if(fresh.cells.length<=500&&!(latest&&latest.reduceMotion)){filling=fresh.id;fillTimer=setTimeout(()=>{filling=null;drawCapture(false)},1450);drawCapture(true);return}}
  if(filling&&fresh&&fresh.id===filling)return;
  filling=null;clearTimeout(fillTimer);drawCapture(false);
};
/* Zoomed out (MAP-25b) the tags shrink to their portraits. */
const syncDots=()=>document.getElementById('map').classList.toggle('wb-dots',map.getZoom()<17);
map.on('zoomend',syncDots);syncDots();
applyTerritory();applyCapture();applyStart();
/* Read-only inspection for browser tests. */
window.wbTerritory={owners:()=>((latestTerritory&&latestTerritory.territory)||[]).map(o=>o.mine?'You':o.name),guilds:()=>((latestTerritory&&latestTerritory.territory)||[]).filter(o=>o.guild).map(o=>o.mine?'You':o.name),colours:()=>((latestTerritory&&latestTerritory.territory)||[]).map(o=>[o.mine?'You':o.name,o.colour.fill]),loops:()=>latestCapture?latestCapture.shapes.length:0,captured:()=>latestCapture?{cells:latestCapture.cells.length,fill:latestCapture.colour.fill,playing:!!filling}:null};

/* Trail: ink casing with a gold line (M2-03), one polyline pair per segment, never joined
   across a pause, interruption or GPS gap. */
const casing=L.polyline([],{color:'#16243e',weight:10,lineJoin:'round',lineCap:'round',interactive:false}).addTo(map);
const line=L.polyline([],{color:'#ffcc43',weight:5,lineJoin:'round',lineCap:'round',interactive:false}).addTo(map);
const startMarker=L.marker(preview,{interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[20,20],iconAnchor:[10,10],html:'<div class="wb-start"></div>'})});
/* The camp of a paused adventure: a tent beside the player, on the other side when the unicorn stands there, and the evening. */
const tentIcon=left=>L.divIcon({className:'',iconSize:[72,68],iconAnchor:[left?88:-16,76],html:'<img class="wb-tent" alt="" src="${tentSprite}">'});
const tentMarker=L.marker(preview,{interactive:false,keyboard:false,zIndexOffset:500,icon:tentIcon(false)});
map.createPane('dusk').style.zIndex=450;
const dusk=L.DomUtil.create('div','wb-dusk',map.getPane('dusk'));
const GLOW=48,glowPx=4;
const glowMarker=L.marker(preview,{pane:'dusk',interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[GLOW*glowPx,GLOW*glowPx],iconAnchor:[GLOW*glowPx/2,GLOW*glowPx/2+14],html:'<canvas class="wb-glow" width="'+GLOW+'" height="'+GLOW+'" style="width:'+GLOW*glowPx+'px;height:'+GLOW*glowPx+'px"></canvas>'})});
/* The light in whole pixels: five shades, with a checked edge between two of them. */
function drawGlow(){const canvas=glowMarker.getElement().querySelector('canvas'),pen=canvas.getContext('2d'),shades=['#fff3d6','#f0d3a4','#b49b97','#7b7590','#454a70'];
  for(let y=0;y<GLOW;y++)for(let x=0;x<GLOW;x++){const far=Math.hypot(x-GLOW/2+.5,y-GLOW/2+.5)/(GLOW/2)*4.6-1.1,step=Math.floor(far);
    pen.fillStyle=shades[Math.max(0,Math.min(4,step+(far-step>.5&&(x+y)%2?1:0)))];pen.fillRect(x,y,1,1)}}
function placeDusk(){const size=map.getSize();L.DomUtil.setPosition(dusk,map.containerPointToLayerPoint([-120,-120]));dusk.style.width=size.x+240+'px';dusk.style.height=size.y+240+'px'}
let evening=false;
function setEvening(on,at){
  const pane=map.getPane('dusk');
  if(on!==evening||!pane.style.display){evening=on;pane.style.display=on?'block':'none';L.DomUtil[on?'addClass':'removeClass'](map.getContainer(),'wb-evening');
    map[on?'on':'off']('move resize zoomend',placeDusk);if(on)placeDusk()}
  show(tentMarker,on);
  if(on&&!map.hasLayer(glowMarker)){glowMarker.addTo(map);drawGlow()}else show(glowMarker,on);
  if(on){tentMarker.setIcon(tentIcon(!!petSprite&&!trip));tentMarker.setLatLng(at);glowMarker.setLatLng(at)}
}
/* The player marker is the pixel avatar (Avatar / World presence), anchored at its ground ellipse. */
let avatarSprite="${worldPresenceSprite}";
let petSprite='',petTrot=[],moves=null;
const drawn=()=>moves?'<div class="moves"><img alt="" src="'+moves.uri+'" style="width:'+moves.frames*moves.pitch*100+'%'+(moves.frames>1?';animation:wb-moves '+moves.frames*moves.ms+'ms steps('+moves.frames+') infinite':'')+'"></div>':'<img alt="" src="'+avatarSprite+'">';
function avatarIcon(){return L.divIcon({className:'',iconSize:[48,60],iconAnchor:[24,50],html:'<div class="wb-avatar" role="img" aria-label="'+(petSprite&&!trip?'Your position, with your unicorn':'Your position')+'"><div class="ground"></div>'+(petSprite&&!trip?'<div class="pet-ground"></div><img class="pet" alt="" src="'+petSprite+'">':'')+drawn()+'</div>'})}
const avatar=L.marker(preview,{interactive:false,keyboard:false,zIndexOffset:1000,icon:avatarIcon()});
/* The unicorn at rest beside you: whole poses, one after another. The tail's pose is one pixel wider. */
let petRest=null,restTimer=0,restAt=0;
function restPet(){clearTimeout(restTimer);restTimer=0;
  const box=petRest&&petSprite&&!trip&&avatar.getElement(),img=box&&box.querySelector('img.pet');if(!img)return;
  const beat=petRest.beats[restAt%petRest.beats.length];restAt++;
  img.src=petRest.art[beat[0]];img.style.width=beat[0]===2?'41.2px':'';restTimer=setTimeout(restPet,beat[1])}
function setRest(rest){
  if(!rest&&petRest){petRest=null;clearTimeout(restTimer);restTimer=0;restAt=0;avatar.setIcon(avatarIcon())}
  if(rest){petRest=rest;if(!restTimer)restPet()}}
/* Weak GPS (M2-12): the avatar stays at the last accepted position inside a dashed ring. */
const uncertainty=L.circleMarker(preview,{radius:60,color:'#ffcc43',weight:3,dashArray:'8 6',fillColor:'#fffefb',fillOpacity:.35,interactive:false});
/* The unicorn's sheet (design/pets T01 to T10 and 16 to 19), only while it is open: a close view centred on the position
   the trip would start from or on its ground, the reach, the places in the question on the fog's grid and everything else dimmed. */
const PETZOOM=18;
map.createPane('pet').style.zIndex=395;
const petCanvas=document.createElement('canvas');petCanvas.className='fog-layer';map.getPane('pet').appendChild(petCanvas);
const petReach=L.circle(preview,{pane:'pet',radius:20,color:'#ffce51',weight:3,fillColor:'#fffefb',fillOpacity:.35,interactive:false});
const petLabel=L.marker(preview,{interactive:false,keyboard:false,zIndexOffset:1100,icon:L.divIcon({className:'',iconSize:[0,0],html:'<div class="wb-reach"></div>'})});
let petFrame=0;
function petEdges(ctx,mask,cols,rows){
  const kind=Uint8Array.from(mask,v=>v?Fog.PENDING:Fog.FOG);
  ctx.beginPath();Fog.pendingEdges(kind,cols,rows).forEach(([x0,y0,x1,y1])=>{ctx.moveTo(x0*STEP,y0*STEP);ctx.lineTo(x1*STEP,y1*STEP)});
}
function drawPet(){
  petFrame=0;
  /* The ground turns the player's when the rainbow closes. */
  const pet=latestPet&&latestPet.open?latestPet:null,rings=pet?(pet.targets.length?pet.targets:pet.away.length?pet.away:!trip||trip.home?pet.captured:[]):[];
  petCanvas.style.display=rings.length||(pet&&pet.sparks)?'':'none';
  if(!rings.length&&!(pet&&pet.sparks))return;
  const burst=pet.sparks&&(!trip||trip.home);
  const z=map.getZoom(),size=map.getSize(),origin=map.getPixelOrigin(),tl=map.containerPointToLayerPoint([0,0]).add(origin);
  const gx0=Math.floor(tl.x/STEP)-MARGIN,gy0=Math.floor(tl.y/STEP)-MARGIN;
  const cols=Math.ceil(size.x/STEP)+2*MARGIN+1,rows=Math.ceil(size.y/STEP)+2*MARGIN+1,w=cols*STEP,h=rows*STEP;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  petCanvas.width=Math.round(w*dpr);petCanvas.height=Math.round(h*dpr);petCanvas.style.width=w+'px';petCanvas.style.height=h+'px';
  L.DomUtil.setPosition(petCanvas,L.point(gx0*STEP-origin.x,gy0*STEP-origin.y));
  const ctx=petCanvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineCap='square';
  const world=project(rings,z),all=Fog.rasterize(world,gx0,gy0,cols,rows,STEP);
  const squares=on=>{for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!!all[y*cols+x]===on)ctx.fillRect(x*STEP,y*STEP,STEP,STEP)};
  if(pet.targets.length){
    ctx.fillStyle='#0a122480';squares(false);
    const masks=world.map(ring=>Fog.rasterize([ring],gx0,gy0,cols,rows,STEP));
    ctx.strokeStyle='#101d34';ctx.lineWidth=7;masks.forEach(m=>{petEdges(ctx,m,cols,rows);ctx.stroke()});
    ctx.lineCap='butt';ctx.strokeStyle='#ffce51';ctx.lineWidth=3;ctx.setLineDash([8,4]);masks.forEach(m=>{petEdges(ctx,m,cols,rows);ctx.stroke()});ctx.setLineDash([]);
  }else if(pet.away.length){
    ctx.fillStyle='#0a122480';squares(false);
  }else{
    const own=pet.colour||OWN;
    ctx.fillStyle=own.fill+'6b';squares(true);
    ctx.strokeStyle=own.edge;ctx.lineWidth=3;petEdges(ctx,all,cols,rows);ctx.stroke();
    const c=burst&&pet.center?map.project([pet.center.latitude,pet.center.longitude],z).subtract([gx0*STEP,gy0*STEP]):null;
    if(c)[[27,-58,4,'#ffce51'],[1,-70,3,'#f9faff'],[67,-20,3,'#88edc0'],[-45,-30,3,'#ffce51'],[-67,32,4,'#88edc0'],[61,36,4,'#ffce51'],[11,72,3,'#f9faff']].forEach(([x,y,s,colour])=>{
      ctx.fillStyle=colour;const px=Math.round(c.x+x),py=Math.round(c.y+y);ctx.fillRect(px,py-2*s,s,3*s);ctx.fillRect(px-s,py-s,3*s,s)});
  }
}
/* A trip (design/pets T02 to T07). White dashes show the way around the ground, and a rainbow in the unicorn's mane's
   colours covers the share of the time that has passed. The unicorn stands at its end. When the trip is back the rainbow
   runs once around, flashes and stays closed while its sheet is open. */
const Trail=${tripTrailSource};
const RAINBOW=${JSON.stringify(rainbow)},GLINT=['#ffd3e8','#fff0b8','#d8fff4','#d9c4ff'],STARS=['#fffefb','#ffce51','#88edd6','#f796c4'];
const petRunner=L.marker(preview,{interactive:false,keyboard:false,zIndexOffset:900,icon:L.divIcon({className:'',iconSize:[0,0],html:'<div class="wb-runner"><div class="pet-ground"></div><img alt="" class="pet"></div>'})});
const petTrail=document.createElement('canvas');petTrail.className='fog-layer';petTrail.style.imageRendering='pixelated';petTrail.style.display='none';map.getPane('pet').appendChild(petTrail);
const RUNMS=1700;
let trip=null,tripTimer=0;
/* A fixed pattern, so every star has its own place without a random generator. */
const speckle=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
function tripShare(){
  const t=trip.trail;
  if(!t.closed)return Math.max(0,Math.min(1,(Date.now()-t.sentAt)/(t.dueAt-t.sentAt)));
  return trip.runs?Math.min(1,(performance.now()-trip.started)/RUNMS):1;
}
function placeTrip(){
  const z=map.getZoom(),scale=Math.pow(2,z-18);
  trip.z=z;trip.scale=scale;
  /* Far out only the unicorn stays. The trail would be a blot. */
  trip.line=z>=15.5?Trail.build(trip.loops,scale,z>=17.5?3:2,z>=17.5?2:z>=16.5?1.6:1.2):null;
  if(trip.line){
    const l=trip.line;petTrail.width=l.cols;petTrail.height=l.rows;petTrail.style.width=l.cols*l.px+'px';petTrail.style.height=l.rows*l.px+'px';
    L.DomUtil.setPosition(petTrail,L.point(l.left*l.px,l.top*l.px).subtract(map.getPixelOrigin()));
  }
  petTrail.style.display=trip.line?'':'none';
}
function star(ctx,x,y,size,colour){
  ctx.fillStyle=colour;ctx.fillRect(x-size,y,2*size+1,1);ctx.fillRect(x,y-size,1,2*size+1);
  if(size===2){ctx.fillStyle='#fffefb';ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-1,1,3)}
}
function paintTrip(share,beat,lively){
  const l=trip.line;if(!l)return;
  const ctx=petTrail.getContext('2d'),run=share*l.length,over=trip.runs?performance.now()-trip.started-RUNMS:1e9,flash=over>=0&&over<140;
  ctx.clearRect(0,0,l.cols,l.rows);
  /* The sheet of a trip on which somebody was faster shows only who holds the ground now. */
  if(trip.trail.closed&&!trip.trail.whole)return;
  l.pixels.forEach(q=>{
    if(share>0&&q.at<=run){
      const shine=lively?(((q.at-beat*8)%90)+90)%90:99;
      ctx.fillStyle=q.band<0?(flash?'#ffce51':'#101d34'):flash?'#fffefb':shine<9?GLINT[q.band]:RAINBOW[q.band];
    }else if(!trip.trail.closed&&q.off<2)ctx.fillStyle=q.off<1&&(q.at/18)%1<.5?'#f9faff':'#101d34';
    else return;
    ctx.fillRect(q.x,q.y,1,1);
  });
  if(!trip.trail.closed||share<1)for(let i=0;i<7;i++){
    const g=share-.018*(i+.4);if(g<=0)break;
    const p=Trail.point(l,g),seed=Math.floor(g*200)+i,spread=trip.z>=17.5?17:9;
    star(ctx,Math.floor(p[0]/l.px-l.left+(speckle(seed,0)-.5)*spread),Math.floor(p[1]/l.px-l.top+(speckle(0,seed)-.5)*spread),[2,1,2,0,1,1,0][(i+(lively?beat>>1:0))%7],STARS[seed%4]);
  }
}
function stepTrip(){
  clearTimeout(tripTimer);tripTimer=0;
  if(!trip)return;
  if(trip.z!==map.getZoom())placeTrip();
  const {trail}=trip,share=tripShare(),running=trail.closed&&trip.runs&&share<1,home=trail.closed&&!running;
  /* During an adventure and with Reduce Motion the unicorn stands still. The time still moves the trail. */
  const lively=trail.lively&&!still&&!document.hidden,beat=Math.floor(performance.now()/(running?80:160));
  petRunner.setLatLng(map.unproject(home||!trip.line?[trip.middle[0]*trip.scale,trip.middle[1]*trip.scale]:Trail.point(trip.line,share),trip.z));
  show(petRunner,true);
  const element=petRunner.getElement();
  if(element){
    const image=element.querySelector('img'),pose=home||!lively?1:[0,1,2,1][beat%4];
    const a=trip.line&&!home?Trail.point(trip.line,Math.max(0,share-.012)):null,b=a&&Trail.point(trip.line,Math.min(1,share+.012));
    const left=!a||b[0]<=a[0],look=pose+':'+left+':'+(trip.z>=17.5);
    if(look!==trip.look){
      trip.look=look;image.src=petTrot[pose]||petSprite;
      image.style.transform=(left?'':'scaleX(-1) ')+(pose===2?'translateY(-4px)':'');
      element.querySelector('.wb-runner').style.transform=trip.z>=17.5?'':'scale(.62)';
    }
  }
  /* The trail moves about a pixel in two seconds. Only the open sheet repaints its shine and stars. */
  const now=performance.now(),every=running||home&&now-trip.started<RUNMS+400?0:trail.open&&lively?160:still||!trail.lively?60000:2000;
  if(now-trip.painted>=every||trip.dirty){trip.painted=now;trip.dirty=false;paintTrip(share,beat,lively&&trail.open)}
  if(home&&!trip.home){trip.home=true;soonPet()}
  if(home&&(!trip.runs||now-trip.started>RUNMS+400))return;
  tripTimer=setTimeout(stepTrip,running||home?33:lively?160:Math.min(every,5000));
}
function setTrip(trail){
  if(!trail){if(trip){trip=null;clearTimeout(tripTimer);tripTimer=0;show(petRunner,false);petTrail.style.display='none';petTrail.width=petTrail.height=0;avatar.setIcon(avatarIcon())}return}
  if(!trip||trip.id!==trail.id||trip.trail.closed!==trail.closed){
    const loops=Trail.path(project(trail.rings,18)),points=project(trail.rings,18).flat();
    const middle=[0,1].map(i=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
    trip={id:trail.id,loops,middle,trail,z:null,scale:1,line:null,look:'',painted:-1e9,dirty:true,home:false,started:performance.now(),runs:trail.closed&&trail.whole&&!still&&trail.lively&&!document.hidden};
    avatar.setIcon(avatarIcon());
  }
  trip.trail=trail;trip.dirty=true;stepTrip();
}
map.on('zoomstart',()=>{if(trip)petTrail.style.display='none'});
map.on('zoomend viewreset',()=>{if(trip){trip.z=null;trip.dirty=true;trip.look='';stepTrip()}});
document.addEventListener('visibilitychange',()=>{if(trip&&!document.hidden){trip.dirty=true;stepTrip()}});
function soonPet(){if(!petFrame)petFrame=requestAnimationFrame(drawPet)}
map.on('moveend zoomend viewreset resize',()=>{if(latestPet)soonPet()});
applyPet=()=>{
  setTrip(latestPet&&latestPet.trail);
  const pet=latestPet&&latestPet.open?latestPet:null,at=pet&&pet.center?[pet.center.latitude,pet.center.longitude]:last;
  show(petReach,!!(pet&&pet.reach&&pet.center));show(petLabel,!!(pet&&pet.reach==='solid'&&pet.center));
  if(pet&&pet.center){
    petReach.setLatLng(at);petReach.setRadius(pet.reachM);petReach.setStyle({dashArray:pet.reach==='dashed'?'8 6':null});
    petLabel.setLatLng([at[0]-pet.reachM/111195,at[1]]);
    const text=petLabel.getElement()&&petLabel.getElement().querySelector('.wb-reach');if(text)text.textContent=pet.reachM+' m';
  }
  if(pet&&at){
    if(!petView)petView={center:map.getCenter(),zoom:map.getZoom(),following};
    if(map.getZoom()!==PETZOOM||!petView.at||petView.at[0]!==at[0]||petView.at[1]!==at[1])map.setView(placed(at,PETZOOM),PETZOOM,{animate:false});
    petView.at=at;
  }else if(!pet&&petView){
    const back=petView;petView=null;following=back.following;
    if(following&&last)map.setView(placed(last,back.zoom),back.zoom,{animate:false});else map.setView(back.center,back.zoom,{animate:false});
  }
  soonPet();
};
/* Read-only inspection for browser tests. */
window.wbPet={sprite:()=>!!petSprite&&!trip,targets:()=>latestPet?latestPet.targets.length:0,captured:()=>latestPet?latestPet.captured.length:0,reach:()=>latestPet&&latestPet.reach,open:()=>!!petView,trail:()=>trip&&{id:trip.id,share:tripShare(),closed:trip.trail.closed,home:trip.home,at:petRunner.getLatLng()}};
let following=true,last=null,nonce=-1,focusNonce=0,insets={top:0,bottom:0};
/* The view to return to after the capture sheet, while it is open. */
let petView=null;
map.on('dragstart',()=>{following=false});
/* Keep the player in the visible part of the map between the HUD and the bottom controls. */
function placed(latlng,zoom){
  const size=map.getSize(),visible=(insets.top+(size.y-insets.bottom))/2,shift=size.y/2-visible;
  return map.unproject(map.project(latlng,zoom).add([0,shift]),zoom);
}
function focus(latlng,animate){
  const target=placed(latlng);
  map.panTo(target,{animate:animate&&!still});
}
function show(layer,on){if(on&&!map.hasLayer(layer))layer.addTo(map);if(!on&&map.hasLayer(layer))map.removeLayer(layer)}
let still=false;
function update(data){if(!data||data.type!=='wayborn-location')return;
setPixel(data.pixel);
// Reduce Motion: instant camera and no tile fade or zoom transition.
if(still!==!!data.reduceMotion){still=!still;L.DomUtil[still?'addClass':'removeClass'](map.getContainer(),'wb-still')}
const reframed=!!data.insets&&(data.insets.top!==insets.top||data.insets.bottom!==insets.bottom);
if(data.insets)insets=data.insets;
const recentered=data.recenter!==nonce;
const moved=data.point&&(!last||last[0]!==data.point.latitude||last[1]!==data.point.longitude);
let framed=false;
if(data.focus&&data.focus.nonce!==focusNonce){focusNonce=data.focus.nonce;following=false;framed=true;
  const f=data.focus;map.fitBounds([[f.south,f.west],[f.north,f.east]],{maxZoom:17,padding:[48,48],animate:false});
  /* The pixel world draws from MINZ; framing a wider area still lands on drawable ground. */
  if(map.getZoom()<MINZ)map.setZoom(MINZ,{animate:false})}
if(recentered){if(!framed){following=true;if(nonce!==-1&&!data.point)map.panTo(preview,{animate:false})}nonce=data.recenter}
petTrot=data.trot||petTrot;
// A new look swaps only the marker's icon; the document and the marker position stay.
if((data.sprite&&data.sprite!==avatarSprite)||(data.pet||'')!==petSprite||(data.moves?data.moves.uri:'')!==(moves?moves.uri:'')){avatarSprite=data.sprite||avatarSprite;moves=data.moves||null;petSprite=data.pet||'';avatar.setIcon(avatarIcon())}
if(data.point){
  last=[data.point.latitude,data.point.longitude];
  show(avatar,true);avatar.setLatLng(last);
  show(uncertainty,!!data.weak);uncertainty.setLatLng(last);
  if(petView){if(reframed&&petView.at)focus(petView.at,false)}
  else if(following&&(moved||recentered||reframed))focus(last,true);
}else{show(avatar,false);show(uncertainty,false)}
setRest(data.rest);
const segments=(data.segments||[]).concat(data.path&&data.path.length?[data.path]:[]).map(s=>s.map(p=>[p.latitude,p.longitude])).filter(s=>s.length);
pathPts=segments.length?segments[segments.length-1]:[];
casing.setLatLngs(segments);line.setLatLngs(segments);
show(startMarker,segments.length>0);if(segments.length)startMarker.setLatLng(segments[0][0]);
setEvening(data.phase==='paused'&&!!last,last);
if(pixelOn)soonPlan();}
applyUpdate=update;if(latest)update(latest);if(latestPet)applyPet();
window.addEventListener('resize',()=>map.invalidateSize());
}
loadMap();
// Tiles can still be offline or loading when the map is ready to show a fix.
if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage('wayborn-ready');
else if(window.parent!==window)window.parent.postMessage('wayborn-ready','*');
</script></body></html>`;
