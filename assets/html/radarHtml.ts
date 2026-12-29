export const radarHtml = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no,minimum-scale=1,maximum-scale=1"/>
<title>レーダー+衛星</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{display:flex;flex-direction:column;height:100vh;height:100dvh;background:#1a1a2e;color:#e0e0e0;font-family:sans-serif;font-size:12px}
#header{padding:4px 8px;background:#0f3460;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
#header .title{font-weight:bold;font-size:13px}
#timeDisp{font-size:11px;color:#90caf9}
#controls{padding:4px 6px;background:#16213e;flex-shrink:0;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px}
.ctrl-row{display:contents}
.btn-group{display:flex;gap:2px}
button{padding:4px 8px;border:1px solid #4a90e2;background:#1a3a5c;color:#e0e0e0;border-radius:4px;font-size:11px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button.active{background:#4a90e2;color:#fff;border-color:#4a90e2}
button:disabled{opacity:0.35;border-color:#555}
#autoStatus{font-size:10px;color:#81c784;margin-left:4px}
#autoStatus.paused{color:#ffb74d}
#map{flex:1;background:#000;touch-action:none}
#bottom{padding:3px 6px;background:#0f3460;flex-shrink:0}
#sliderRow{display:flex;align-items:center;gap:6px}
#frameSlider{flex:1;accent-color:#4a90e2;height:20px;margin:0;cursor:pointer}
#frameLabel{font-size:10px;white-space:nowrap;color:#90caf9;min-width:36px;text-align:right}
#loadRow{display:flex;align-items:center;gap:6px;height:12px}
.load-bar{flex:1;height:4px;background:#333;border-radius:2px;overflow:hidden}
.load-bar-fill{height:100%;background:#4a90e2;transition:width 0.2s;width:0%}
#loadStatus{font-size:10px;color:#aaa;min-width:120px}
.sep{color:#555;font-size:10px}
select{padding:3px 4px;border:1px solid #4a90e2;background:#1a3a5c;color:#e0e0e0;border-radius:4px;font-size:11px}
#legendBtn.active{background:#4a90e2;color:#fff;border-color:#4a90e2}
#legendPanel{position:fixed;bottom:49px;left:6px;z-index:900;background:rgba(10,30,60,0.93);border:1px solid #4a90e2;border-radius:8px;padding:6px 8px;display:none}
.leg-title{font-size:11px;font-weight:bold;color:#90caf9;display:flex;justify-content:space-between;align-items:center;margin-bottom:3px}
.leg-unit{font-size:9px;color:#aaa;text-align:right;margin-bottom:2px}
.leg-row{display:flex;align-items:center;gap:5px;margin-bottom:1px}
.leg-sw{width:22px;height:13px;flex-shrink:0;border:1px solid rgba(255,255,255,0.2)}
.leg-lb{font-size:11px;color:#e0e0e0;min-width:24px}
#toast{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3000;background:rgba(10,30,60,0.94);border:1px solid #4a90e2;border-radius:8px;padding:8px 14px;font-size:13px;display:none;pointer-events:none;text-align:center;max-width:90%}
#vidBox{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2500;background:rgba(5,15,30,0.95);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px}
#vidMsg{font-size:13px;text-align:center}
#vidView{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
#vidView canvas,#vidView video{max-width:100%;max-height:100%}
#vidBtns button{font-size:14px;padding:8px 24px;margin:0 6px}
/* 幅の広い画面では地図を後ろに回し、再生操作を上の操作パネル直下に置く */
@media (min-width:768px){
  #map{order:1}
  #legendPanel{bottom:6px}
}
</style>
</head>
<body>

<div id="header">
  <span class="title">🌧️🛰️ レーダー+衛星</span>
  <span id="timeDisp">-</span>
</div>

<div id="controls">
  <div class="ctrl-row">
    <div class="btn-group">
      <button id="aJP" class="active" onclick="setArea('jp')">日本域</button>
      <button id="aFD" onclick="setArea('fd')">全球</button>
    </div>
    <span class="sep">|</span>
    <div class="btn-group">
      <button id="bETC" class="active" onclick="setBand('ETC')">雲頂</button>
      <button id="bB13" onclick="setBand('B13')">赤外</button>
      <button id="bB03" onclick="setBand('B03')">可視</button>
      <button id="bB08" onclick="setBand('B08')">水蒸気</button>
    </div>
    <span class="sep">|</span>
    <button onclick="onBuild()">更新</button>
  </div>
  <div class="ctrl-row">
    <div class="btn-group">
      <button id="mBoth"  class="active" onclick="setMode('both')">重ね</button>
      <button id="mRadar" onclick="setMode('radar')">レーダー</button>
      <button id="mSat"   onclick="setMode('sat')">衛星</button>
    </div>
    <span class="sep">|</span>
    <button id="twBtn" onclick="toggleTw()" title="台湾レーダー（中央氣象署）を重ねる">台湾</button>
    <span id="twStatus" style="font-size:10px;color:#aaa"></span>
    <span class="sep">|</span>
    <label style="font-size:11px"><input type="checkbox" id="osmOn" onchange="toggleOsm(this.checked)"> OSM</label>
    <span class="sep">|</span>
    <select id="speedSelect" onchange="onSpeedChange(this.value)">
      <option value="0">遅い</option>
      <option value="1" selected>普通</option>
      <option value="2">速い</option>
      <option value="3">最速</option>
    </select>
    <span id="autoStatus">🔄 AUTO</span>
    <button id="legendBtn" onclick="toggleLegend()" title="降水強度凡例">凡</button>
    <span class="sep">|</span>
    <button onclick="copyShot()" title="表示中の地図を画像としてクリップボードにコピー">コピー</button>
    <button onclick="saveShot()" title="表示中の地図を画像として保存">保存</button>
    <button onclick="saveVideo()" title="アニメーション1周分を動画にして保存">動画</button>
  </div>
  <div class="ctrl-row">
    <div class="btn-group">
      <button id="t1h" onclick="setTimeRange(1)">1時間</button>
      <button id="t2h" class="active" onclick="setTimeRange(2)">2時間</button>
      <button id="t3h" onclick="setTimeRange(3)">3時間</button>
    </div>
    <span class="sep">|</span>
    <div class="btn-group">
      <button onclick="stepBack(300)">◀5h</button>
      <button onclick="stepBack(60)">◀1h</button>
      <button id="btnFwd" onclick="stepForward(60)" style="display:none">1h▶</button>
    </div>
    <button id="btnNow" onclick="goNow()" style="display:none;background:#c62828;border-color:#e53935;padding:4px 8px">▶現在</button>
    <span id="histLabel" style="font-size:10px;color:#ffb74d;margin-left:2px"></span>
  </div>
  <div class="ctrl-row">
    <button id="amedasBtn" onclick="toggleAmedas()">アメダス</button>
    <select id="amedasKind" onchange="onAmedasKindChange()">
      <option value="wind">矢羽（風）</option>
      <option value="temp">気温</option>
      <option value="dewPoint">露点温度</option>
      <option value="humidity">湿度</option>
      <option value="normalPressure">気圧</option>
      <option value="precipitation10m">10分雨量</option>
      <option value="precipitation1h">1h雨量</option>
      <option value="precipitation3h">3h雨量</option>
      <option value="precipitation24h">24h雨量</option>
      <option value="snow1h">1h降雪</option>
      <option value="snow6h">6h降雪</option>
      <option value="snow24h">24h降雪</option>
      <option value="twDaily">当日雨量（台湾のみ）</option>
    </select>
    <span id="amedasStatus" style="font-size:10px;color:#aaa;margin-left:4px"></span>
    <span class="sep">|</span>
    <button id="twObsBtn" onclick="toggleTwObs()" title="台湾の地上観測（中央氣象署・10分更新）を表示">台湾観測</button>
    <span id="twObsStatus" style="font-size:10px;color:#aaa"></span>
  </div>
</div>

<div id="map"></div>
<div id="toast"></div>
<div id="vidBox">
  <div id="vidMsg"></div>
  <div id="vidView"></div>
  <div id="vidBtns">
    <button id="vidSave" onclick="storeVideo()">保存</button>
    <button id="vidClose" onclick="closeVideo()">中止</button>
  </div>
</div>

<div id="bottom">
  <div id="sliderRow">
    <button style="height:20px;padding:0 10px;line-height:18px" onclick="onPlay()">▶</button>
    <button style="height:20px;padding:0 10px;line-height:18px" onclick="onPause()">⏸</button>
    <input id="frameSlider" type="range" min="0" max="0" value="0" oninput="onSlider(this.value)"/>
    <span id="frameLabel">0/0</span>
  </div>
  <div id="loadRow">
    <span id="loadStatus"></span>
    <div class="load-bar"><div id="loadBarFill" class="load-bar-fill"></div></div>
  </div>
</div>

<!-- 降水強度凡例パネル（凡ボタンで表示） -->
<div id="legendPanel">
  <div class="leg-title">降水強度
    <button onclick="toggleLegend()" style="padding:0 4px;border:none;background:none;color:#aaa;font-size:13px;cursor:pointer;line-height:1">✕</button>
  </div>
  <div class="leg-unit">mm/h</div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(180,0,104)"></div><span class="leg-lb">≥80</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(255,40,0)"></div><span class="leg-lb">50</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(255,153,0)"></div><span class="leg-lb">30</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(255,245,0)"></div><span class="leg-lb">20</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(0,65,255)"></div><span class="leg-lb">10</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(33,140,255)"></div><span class="leg-lb">5</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(160,210,255)"></div><span class="leg-lb">1</span></div>
  <div class="leg-row"><div class="leg-sw" style="background:rgb(242,242,255)"></div><span class="leg-lb">&lt;1</span></div>
</div>

<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
'use strict';

/* ── 定数 ── */
var FIXED_FRAME_COUNT = 12; /* フレーム数固定 — ステップ間隔で時間範囲を調整（レイヤ数一定でメモリ安全）*/
var LOAD_TIMEOUT   = 10000;
var PROBE_TIMEOUT  = 5000;
var SPEEDS         = [600,300,150,80];
var AUTO_INTERVAL  = 60*1000;
var PAUSE_DURATION = 10*60*1000;
var LEAD_SEC       = 12.5*60;
var RADAR_INT      = 5*60;

var PROBE = {
  fd:{zoom:5,x:28,y:12},
  jp:{zoom:6,x:56,y:24}
};
var SAT_SEG = {
  ETC:'SND/ETC', B13:'B13/TBB', B03:'B03/ALBD', B08:'B08/TBB'
};
var AREA_PARAMS = {
  jp:{nativeZoom:6,interval:2.5*60,center:[35.5,137.0],zoom:6},
  fd:{nativeZoom:5,interval:10*60, center:[26.2,127.7],zoom:5}
};

/* ── common.js インライン ── */
function pad2(n){ return n<10?'0'+n:''+n; }
function fmtUtc(d){
  return ''+d.getUTCFullYear()+pad2(d.getUTCMonth()+1)+pad2(d.getUTCDate())+
    pad2(d.getUTCHours())+pad2(d.getUTCMinutes())+pad2(d.getUTCSeconds());
}
function getBaseTime(leadSec,intervalSec){
  var t=Date.now()-leadSec*1000;
  t=t-(t%(intervalSec*1000));
  var d=new Date(t);
  return new Date(d.getFullYear(),d.getMonth(),d.getDate(),
    d.getHours(),d.getMinutes(),d.getSeconds());
}
/* 過去モード対応: historicalOffsetMin>0 なら offset分だけ過去に遡る */
function getHistoricalBaseTime(leadSec,intervalSec){
  var t=Date.now()-(isHistoricalMode()?historicalOffsetMin*60000:leadSec*1000);
  t=t-(t%(intervalSec*1000));
  var d=new Date(t);
  return new Date(d.getFullYear(),d.getMonth(),d.getDate(),
    d.getHours(),d.getMinutes(),d.getSeconds());
}
function fmtLocal(d){
  return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+' '+
    pad2(d.getHours())+':'+pad2(d.getMinutes())+' JST';
}

/* ── Leaflet 地図 ── */
var map=L.map('map',{
  zoomControl:true,
  scrollWheelZoom:true,
  fadeAnimation:false,
  zoomAnimation:false,
  tap:false
}).setView([35.5,137.0],6);
map.setMinZoom(5);map.setMaxZoom(12); /* minZoom: iOSメモリ対策で4→5に制限 */
/* 操作パネルの高さが変わると（台湾観測の状態表示の文言・有無で折り返しが変わる等）、地図の枠が上下に動く。
   Leaflet は枠の大きさの変化に気づかず、地図の中身が一緒にずれて表示範囲が北にずれて見えるため、
   枠の大きさが変わったら、中心を保ったまま地図を更新する（アニメーションなし） */
if(window.ResizeObserver){
  new ResizeObserver(function(){map.invalidateSize({animate:false});}).observe(document.getElementById('map'));
}

/* CartoDB Dark（常時表示ベースマップ）— ズーム中も黒画面にならない */
/* 2026-08-28のCARTOポリシー変更でAPIキー必須化（無料枠: 月500万リクエスト） */
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png?key={key}',{
  maxZoom:19,
  crossOrigin:'anonymous',
  subdomains:['a','b','c','d'],
  attribution:'© CARTO | データ: 気象庁',
  key:'cb1_4108_1_936707f67d4427e512a7d29c'
}).addTo(map);

map.createPane('satPane');
map.createPane('radarPane');
map.createPane('coastPane');
map.getPane('satPane').style.zIndex   = 200;
map.getPane('radarPane').style.zIndex = 350;
map.getPane('coastPane').style.zIndex = 600;
/* coastPane はポインタイベントを透過させる */
map.getPane('coastPane').style.pointerEvents = 'none';

var osmLayer=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:18,crossOrigin:'anonymous',attribution:'© OpenStreetMap contributors'
});

/* ── 海岸線（GitHub Raw から fetch で動的取得）── */
(function(){
  var REPO='https://raw.githubusercontent.com/masauehr/iphone-weather-app/main/assets/geodata/';
  function addCoast(url,style){
    fetch(url).then(function(r){return r.json();})
      .then(function(data){L.geoJSON(data,{pane:'coastPane',style:style}).addTo(map);})
      .catch(function(){});
  }
  addCoast(REPO+'world_coastline.json',{color:'#00cc44',weight:0.8,opacity:0.72,fill:false});
  addCoast(REPO+'japan_coastline.json',{color:'#00cc44',weight:1.2,opacity:0.85,fill:false});
})();

/* ── 状態変数 ── */
var satFrames=[],radarFrames=[];
var satLayers=[],radarLayers=[];
var currentIdx=-1,prevRadarIdx=-1;
var timerId=null,playing=false,speedIdx=1;
var isLoading=false;
var autoTimerId=null,pauseAt=0;
var latestSatTime=null,latestRadarTime=null;
var currentArea='jp',currentBand='ETC',displayMode='both';
var _wasPlaying=false;
var currentNativeMax=10;
var timeRangeHours=2;
var vid=null;         /* 動画の作成中・保存待ちの状態 */
var amedasDoneJst=''; /* アメダスの描画（または失敗）が済んだ時刻 */
var historicalOffsetMin=0;
function isHistoricalMode(){return historicalOffsetMin>0;}

/* ── 表示位置の保存/復元（localStorage）── */
function saveState(){
  try{
    var c=map.getCenter();
    localStorage.setItem('radarState',JSON.stringify({
      lat:c.lat,lng:c.lng,zoom:map.getZoom(),
      area:currentArea,band:currentBand
    }));
  }catch(e){}
}
function loadState(){
  try{
    var s=localStorage.getItem('radarState');
    return s?JSON.parse(s):null;
  }catch(e){return null;}
}

/* ── DOM ── */
var elTime    =document.getElementById('timeDisp');
var elSlider  =document.getElementById('frameSlider');
var elLabel   =document.getElementById('frameLabel');
var elFill    =document.getElementById('loadBarFill');
var elStatus  =document.getElementById('loadStatus');
var elAuto    =document.getElementById('autoStatus');

/* ── URL生成 ── */
function satUrl(area,ymdhms,band){
  return 'https://www.jma.go.jp/bosai/himawari/data/satimg/'+
    ymdhms+'/'+area+'/'+ymdhms+'/'+SAT_SEG[band]+'/{z}/{x}/{y}.jpg';
}
function probeUrl(area,ymdhms,band){
  var p=PROBE[area];
  return 'https://www.jma.go.jp/bosai/himawari/data/satimg/'+
    ymdhms+'/'+area+'/'+ymdhms+'/'+SAT_SEG[band]+'/'+
    p.zoom+'/'+p.x+'/'+p.y+'.jpg';
}
function radarUrl(ymdhms){
  return 'https://www.jma.go.jp/bosai/jmatile/data/nowc/'+
    ymdhms+'/none/'+ymdhms+'/surf/hrpns/{z}/{x}/{y}.png';
}

/* ── 奇数ズーム対策: maxNativeZoom を偶数に丸める ── */
function getEffectiveRadarNativeMax(){
  var z=map.getZoom();
  var nMax=(z%2===1)?z-1:z;
  if(nMax<4)nMax=4;
  if(nMax>10)nMax=10;
  return nMax;
}

/* ── Layer生成 ── */
function makeSatLayer(f,band){
  var l=L.tileLayer(satUrl(f.area,fmtUtc(f.time),band),{
    minNativeZoom:f.nativeZoom,maxNativeZoom:f.nativeZoom,
    minZoom:5,maxZoom:12,opacity:0,
    updateWhenIdle:false,keepBuffer:1,pane:'satPane',crossOrigin:'anonymous'
  });
  l.on('tileload',function(){reapplyOpacity();});
  l.on('load',function(){reapplyOpacity();});
  return l;
}
function makeRadarLayer(ymdhms,nMax){
  var l=L.tileLayer(radarUrl(ymdhms),{
    minNativeZoom:4,maxNativeZoom:nMax||10,
    minZoom:5,maxZoom:12,opacity:0,
    updateWhenIdle:false,keepBuffer:1,pane:'radarPane',crossOrigin:'anonymous'
  });
  l.on('tileload',function(e){
    e.tile.style.imageRendering='pixelated';
    reapplyOpacity();
  });
  l.on('load',function(){reapplyOpacity();});
  return l;
}

/* ── ズーム変化時にレーダー全レイヤを再構築 ── */
function rebuildRadarLayersAtZoom(newMax){
  var oldIdx=prevRadarIdx;
  var i;
  for(i=0;i<radarLayers.length;i++){
    if(radarLayers[i])map.removeLayer(radarLayers[i]);
    radarLayers[i]=makeRadarLayer(fmtUtc(radarFrames[i].time),newMax);
    radarLayers[i].addTo(map);
  }
  currentNativeMax=newMax;
  prevRadarIdx=-1;
  if(oldIdx>=0&&radarLayers[oldIdx]){
    radarLayers[oldIdx].setOpacity(radarOpacity());
    prevRadarIdx=oldIdx;
  }
  reapplyOpacity();
  if(_wasPlaying)play();
}

/* ── クリーンアップ ── */
function cleanup(){
  var i;
  for(i=0;i<satLayers.length;i++)if(satLayers[i])map.removeLayer(satLayers[i]);
  for(i=0;i<radarLayers.length;i++)if(radarLayers[i])map.removeLayer(radarLayers[i]);
  satLayers=[];radarLayers=[];satFrames=[];radarFrames=[];
  currentIdx=-1;prevRadarIdx=-1;
}

/* ── ロードUI ── */
function setLoadUI(done,total,msg){
  elFill.style.width=(total>0?Math.round(done/total*100):0)+'%';
  elStatus.textContent=msg||('読込中 '+done+'/'+total);
}
function clearLoadUI(){elFill.style.width='0%';elStatus.textContent='';}

/* ── 自動更新インジケーター ── */
function updateAutoUI(){
  if(isHistoricalMode()){
    elAuto.textContent='⏮ 過去';elAuto.className='paused';return;
  }
  if(pauseAt>0&&Date.now()-pauseAt<PAUSE_DURATION){
    var rem=Math.ceil((PAUSE_DURATION-(Date.now()-pauseAt))/60000);
    elAuto.textContent='⏸ PAUSE '+rem+'分';elAuto.className='paused';
  } else {
    elAuto.textContent='🔄 AUTO';elAuto.className='';
  }
}

/* ── 最近接レーダーindex ── */
function closestRadar(satTime){
  var best=0,bestD=Infinity;
  for(var i=0;i<radarFrames.length;i++){
    var d=Math.abs(radarFrames[i].time-satTime);
    if(d<bestD){bestD=d;best=i;}
  }
  return best;
}

/* ── Opacity値 ── */
function satOpacity(){  return displayMode==='radar'?0:0.9; }
function radarOpacity(){return displayMode==='sat'?0:(displayMode==='radar'?0.9:0.6);}

/* ── opacity再適用（zoomend・tileload共用） ── */
function reapplyOpacity(){
  if(currentIdx>=0&&satLayers[currentIdx])
    satLayers[currentIdx].setOpacity(satOpacity());
  if(prevRadarIdx>=0&&radarLayers[prevRadarIdx])
    radarLayers[prevRadarIdx].setOpacity(radarOpacity());
}

/* ── フレーム表示 ── */
function showFrame(idx){
  if(!satFrames.length)return;
  idx=((idx%satFrames.length)+satFrames.length)%satFrames.length;
  if(currentIdx>=0&&satLayers[currentIdx])satLayers[currentIdx].setOpacity(0);
  currentIdx=idx;
  if(satLayers[idx])satLayers[idx].setOpacity(satOpacity());

  var hasRadar=radarLayers.length>0;
  if(hasRadar&&displayMode!=='sat'){
    var ri=closestRadar(satFrames[idx].time);
    if(ri!==prevRadarIdx){
      if(prevRadarIdx>=0&&radarLayers[prevRadarIdx])radarLayers[prevRadarIdx].setOpacity(0);
      if(radarLayers[ri])radarLayers[ri].setOpacity(radarOpacity());
      prevRadarIdx=ri;
    }
  } else {
    if(prevRadarIdx>=0&&radarLayers[prevRadarIdx])radarLayers[prevRadarIdx].setOpacity(0);
    prevRadarIdx=-1;
  }
  twShow(satFrames[idx].time);  /* 台湾レーダー: 同時刻に最も近い1枚だけ表示 */
  twObsApply(false);            /* 台湾観測: 同時刻に最も近い観測スナップショットに切替（変わったときだけ再描画） */
  elSlider.value=String(idx);
  elLabel.textContent=(idx+1)+'/'+satFrames.length;
  elTime.textContent=fmtLocal(satFrames[idx].time);
  /* アメダス: 10分バケットが変わったときだけ更新（同バケットの連続フレームはスキップ） */
  if(amedasOn){
    var _jst=fmtJst(satFrames[idx].time);
    if(_jst!==lastAmedasJst) scheduleAmedasUpdate(50);
  }
}

/* ── 表示モード切替（現フレームに即反映） ── */
function applyMode(){
  if(currentIdx<0)return;
  if(satLayers[currentIdx])satLayers[currentIdx].setOpacity(satOpacity());
  var hasRadar=radarLayers.length>0;
  if(hasRadar){
    if(displayMode==='sat'){
      if(prevRadarIdx>=0&&radarLayers[prevRadarIdx])radarLayers[prevRadarIdx].setOpacity(0);
      prevRadarIdx=-1;
    } else {
      var ri=closestRadar(satFrames[currentIdx].time);
      if(prevRadarIdx>=0&&prevRadarIdx!==ri&&radarLayers[prevRadarIdx])
        radarLayers[prevRadarIdx].setOpacity(0);
      if(radarLayers[ri])radarLayers[ri].setOpacity(radarOpacity());
      prevRadarIdx=ri;
    }
  }
  twRefresh();  /* 表示モード変更を台湾にも反映（衛星のみ=非表示） */
}

/* ── 再生制御 ── */
function play(){
  if(playing||!satFrames.length||isLoading)return;
  playing=true;
  (function tick(){
    if(!playing)return;
    var nextIdx=(currentIdx+1)%satFrames.length;
    showFrame(nextIdx);
    // 最新フレーム到達時は1秒停止してからループ
    var delay=nextIdx===satFrames.length-1?1000:SPEEDS[speedIdx];
    timerId=setTimeout(tick,delay);
  })();
}
function pause(){playing=false;clearTimeout(timerId);timerId=null;}

/* ── ズーム中はアニメーション停止・終了後に再開＋opacity再適用 ── */
map.on('zoomstart',function(){
  _wasPlaying=playing;
  pause();
});
map.on('zoomend',function(){
  saveState();
  /* レーダー: 奇数ズーム対策 — nativeMax が変化した場合は全レイヤ再構築 */
  if(currentArea==='jp'&&radarLayers.length>0){
    var newMax=getEffectiveRadarNativeMax();
    if(newMax!==currentNativeMax){
      rebuildRadarLayersAtZoom(newMax);
      return;
    }
  }
  reapplyOpacity();
  setTimeout(function(){reapplyOpacity();if(_wasPlaying)play();},300);
  if(amedasOn) scheduleAmedasUpdate(500);
});
map.on('moveend',function(){saveState();setTimeout(reapplyOpacity,100);if(amedasOn) scheduleAmedasUpdate(500);});

/* ── フェーズ1: 衛星プローブ ── */
function probe(area,band,candidates,onDone){
  var total=candidates.length,resolved=0,valid=[];
  function finish(){
    valid.sort(function(a,b){return a.time-b.time;});
    onDone(valid);
  }
  candidates.forEach(function(f){
    var ymdhms=fmtUtc(f.time);
    var img=new Image(),done=false;
    img.crossOrigin='anonymous';
    function resolve(ok){
      if(done)return;done=true;
      if(ok)valid.push(f);
      resolved++;
      setLoadUI(resolved,total,'衛星確認中 '+resolved+'/'+total+'（有効 '+valid.length+'）');
      if(resolved===total)finish();
    }
    img.onload=function(){resolve(true);};
    img.onerror=function(){resolve(false);};
    setTimeout(function(){resolve(false);},PROBE_TIMEOUT);
    img.src=probeUrl(area,ymdhms,band);
  });
}

/* ── レーダープローブ（nowcデータの存在確認）── */
function probeRadar(candidates,onDone){
  var total=candidates.length,resolved=0,valid=[];
  function finish(){
    valid.sort(function(a,b){return a.time-b.time;});
    onDone(valid);
  }
  var p=PROBE['jp'];
  candidates.forEach(function(f){
    var ymdhms=fmtUtc(f.time);
    var url='https://www.jma.go.jp/bosai/jmatile/data/nowc/'+
      ymdhms+'/none/'+ymdhms+'/surf/hrpns/'+
      p.zoom+'/'+p.x+'/'+p.y+'.png';
    var img=new Image(),done=false;
    img.crossOrigin='anonymous';
    function resolve(ok){
      if(done)return;done=true;
      if(ok)valid.push(f);
      resolved++;
      if(resolved===total)finish();
    }
    img.onload=function(){resolve(true);};
    img.onerror=function(){resolve(false);};
    setTimeout(function(){resolve(false);},PROBE_TIMEOUT);
    img.src=url;
  });
}

/* ── フェーズ2: 全レイヤープリロード ── */
function loadAll(band,area){
  var needRadar=true;
  var total=satFrames.length+(needRadar?radarFrames.length:0);
  if(!total){isLoading=false;elStatus.textContent='レイヤなし';return;}

  elSlider.max=String(satFrames.length-1);
  elSlider.value=String(satFrames.length-1);
  elLabel.textContent=satFrames.length+'/'+satFrames.length;
  setLoadUI(0,total);

  var loaded=0;
  function onReady(){
    loaded++;
    setLoadUI(loaded,total);
    if(loaded===total){
      setTimeout(function(){
        isLoading=false;clearLoadUI();
        showFrame(satFrames.length-1);play();
      },400);
    }
  }

  satLayers=new Array(satFrames.length).fill(null);
  satFrames.forEach(function(f,i){
    var l=makeSatLayer(f,band);
    l.addTo(map);satLayers[i]=l;
    var n=false;
    l.on('load',function(){if(!n){n=true;onReady();}});
    setTimeout(function(){if(!n){n=true;onReady();}},LOAD_TIMEOUT);
  });

  if(needRadar){
    currentNativeMax=getEffectiveRadarNativeMax();
    radarLayers=new Array(radarFrames.length).fill(null);
    radarFrames.forEach(function(f,i){
      var l=makeRadarLayer(fmtUtc(f.time),currentNativeMax);
      l.addTo(map);radarLayers[i]=l;
      var n=false;
      l.on('load',function(){if(!n){n=true;onReady();}});
      setTimeout(function(){if(!n){n=true;onReady();}},LOAD_TIMEOUT);
    });
  }
}

/* 応答が止まった通信を打ち切る（止まると「取得中」フラグが戻らず、以降の更新が全て止まるため）。
   台湾レーダー・台湾観測の両方で使う */
function withTimeout(p,ms){
  return new Promise(function(res,rej){
    var t=setTimeout(function(){rej(new Error('timeout'));},ms||30000);
    p.then(function(v){clearTimeout(t);res(v);},function(e){clearTimeout(t);rej(e);});
  });
}

/* ── 台湾レーダー（中央氣象署 雷達整合回波圖）── */
/* 配信リポジトリ taiwan-radar-frames（GitHub Actionsが10分ごとに更新・過去3時間分）の
   透過PNGを読むだけ。APIキーは使わない（キーは配信側のGitHub secretにのみ存在）。
   index.json: {bounds, attribution, frames:[{t(UTC ISO), file}]}。時刻は公式の観測時刻（推定ではない）。
   出典表示は規約上の義務（index.json の attribution を地図右下に表示）。 */
var TW_BASE=window.TW_BASE_OVERRIDE||'https://masauehr.github.io/taiwan-radar-frames/';  /* TW_BASE_OVERRIDE は検証用 */
var TW_POLL=5*60*1000;        /* index.json の確認間隔（配信は10分ごと） */
var TW_MATCH_MS=15*60*1000;   /* 日本側フレームとの許容時刻差（超えたら台湾は非表示） */
var TW_OPACITY=0.75;
/* [台湾]・[台湾観測]のON/OFFの保存キー。既定をONにした2026-11-08にV2へ変更（それ以前に保存されたOFFを一度リセットするため） */
var TW_KEY='twOnV3',TW_OBS_KEY='twObsOnV2';  /* [台湾]はレート制限対策で既定OFFに戻した（2026-11-28）ためV3へ変更 */
/* 保存が無い初回はON。ユーザーが自分でOFFにした（'0'が保存された）場合だけOFFのまま */
function twDefaultOn(key){
  try{return localStorage.getItem(key)!=='0';}catch(e){return true;}
}
/* [台湾]レーダーは既定OFF。ユーザーがONにした（'1'が保存された）場合だけONのまま */
function twRadarSavedOn(){
  try{return localStorage.getItem(TW_KEY)==='1';}catch(e){return false;}
}
var twOn=false,twFrames=[],twPollId=null,twBusy=false,twErr=false,twAttrText='';

map.createPane('twPane');
map.getPane('twPane').style.zIndex=360;            /* レーダー(350)の上・海岸線(600)の下 */
map.getPane('twPane').style.pointerEvents='none';

/* 旧方式（ブラウザ内蓄積）のIndexedDBを掃除（残っていても害はないが容量を空ける） */
try{indexedDB.deleteDatabase('twRadar');}catch(e){}

/* 出典表示の更新（配信側の文言に追従） */
function twSetAttr(text){
  if(twAttrText===text)return;
  if(twAttrText)map.attributionControl.removeAttribution(twAttrText);
  twAttrText=text;
  if(text)map.attributionControl.addAttribution(text);
}

/* index.json を読み、新しいフレームを追加・消えたフレームを削除 */
function twLoad(){
  if(!twOn||twBusy)return;
  twBusy=true;
  withTimeout(fetch(TW_BASE+'index.json?_='+Date.now(),{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.json();
  }),30000).then(function(idx){
    var keep={},i;
    for(i=0;i<idx.frames.length;i++)keep[idx.frames[i].file]=1;
    twFrames=twFrames.filter(function(f){
      if(keep[f.file])return true;
      map.removeLayer(f.layer);return false;
    });
    var have={};
    for(i=0;i<twFrames.length;i++)have[twFrames[i].file]=1;
    for(i=0;i<idx.frames.length;i++){
      var f=idx.frames[i];
      if(have[f.file])continue;
      var layer=L.imageOverlay(TW_BASE+f.file,idx.bounds,{pane:'twPane',opacity:0,interactive:false,crossOrigin:'anonymous'});
      layer.addTo(map);
      twFrames.push({t:Date.parse(f.t),file:f.file,layer:layer});
    }
    twFrames.sort(function(a,b){return a.t-b.t;});
    twSetAttr('台湾レーダー: '+(idx.attribution||'交通部中央氣象署'));
    twErr=false;
  }).catch(function(){twErr=true;}).then(function(){
    twBusy=false;twUpdateUI();twRefresh();
  });
}
function twClear(){
  twFrames.forEach(function(f){map.removeLayer(f.layer);});
  twFrames=[];
}

/* 日本側のフレーム時刻に最も近い台湾フレームだけを表示 */
function twShow(time){
  var best=null,bestD=Infinity,i;
  if(twOn&&displayMode!=='sat'&&time){
    for(i=0;i<twFrames.length;i++){
      var d=Math.abs(twFrames[i].t-time.getTime());
      if(d<bestD){bestD=d;best=twFrames[i];}
    }
    if(bestD>TW_MATCH_MS)best=null;
  }
  for(i=0;i<twFrames.length;i++)twFrames[i].layer.setOpacity(twFrames[i]===best?TW_OPACITY:0);
}
function twRefresh(){
  twShow(currentIdx>=0&&satFrames[currentIdx]?satFrames[currentIdx].time:null);
}
function twUpdateUI(){
  var el=document.getElementById('twStatus'),n=twFrames.length;
  if(!twOn){el.textContent='';return;}
  if(twErr&&!n){el.textContent='取得失敗';return;}
  if(!n){el.textContent='取得中…';return;}
  var d=new Date(twFrames[n-1].t);
  el.textContent=n+'枚 〜'+pad2(d.getHours())+':'+pad2(d.getMinutes());
}

function twSet(on){
  twOn=on;
  try{localStorage.setItem(TW_KEY,on?'1':'0');}catch(e){}
  document.getElementById('twBtn').className=on?'active':'';
  clearInterval(twPollId);twPollId=null;
  if(on){
    twLoad();
    twPollId=setInterval(twLoad,TW_POLL);
  } else {
    twClear();
    twSetAttr('');
  }
  twUpdateUI();
}
window.toggleTw=function(){twSet(!twOn);};

/* ── 台湾観測（中央氣象署 O-A0003-001 10分綜観観測・363局）── */
/* アメダスと同じ見た目（矢羽・数値ラベル・JMA配色）で表示し、動画のコマの時刻に追従する。
   配信リポジトリ taiwan-radar-frames が10分ごとに保存した観測スナップショット（過去3時間分）を読む。
   配信に観測が無い間は、気象署の公開S3 JSON（最新のみ・キー不要）を直接取得する。
   日本のアメダス処理とは独立（種別選択だけ共有）。出典表示は規約上の義務。
   気圧はAirPressure=測站気圧（観測は約30局のみ・山は欠測）。標高500m以下の局だけ、標高と気温から
   標準大気の式で海面気圧に換算して表示する（簡易的な推定で、気象庁・気象署の海面気圧とは別物）。
   雨量はNow.Precipitation=当日累積（10分雨量ではない）。 */
var TWO_URL='https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-A0003-001.json';
var TWO_POLL=5*60*1000;          /* 配信の確認間隔（配信は10分ごと） */
var TWO_MATCH_MS=15*60*1000;     /* 動画のコマの時刻との許容差（超えたら台湾観測は非表示） */
var TWO_KEYS=['wd','ws','temp','rh','rain','gust','pres','weather'];  /* 配信のスナップショットの値の並び */
var TWO_ATTR='台湾観測: 提供機關／交通部中央氣象署';
var TWO_SLP_MAX_ALT=500;         /* 海面気圧に換算する標高の上限(m)。高いと誤差が大きい */
var twObsOn=false,twObsData=[],twObsMarkers=[],twObsPoll=null,twObsTimer=null;
var twObsBusy=false,twObsErr=false,twObsTime=0;
var twObsStations=[],twObsSnaps=[],twObsKeys=TWO_KEYS,twObsFeed=false,twObsLatest=[];
var twObsPositions=[];                 /* 描画中の地点 [{id,lat,lon,name,county}]（ホバーの地点名・ダブルクリックのリンク用） */
var twObsShownIdx=-9,twObsOut=false;   /* 表示中のスナップショット(-9=未表示)・範囲外か */

/* 欠測(-99等)→null */
function twObsNum(x){
  var v=parseFloat(x);
  return (isNaN(v)||v<=-90)?null:v;
}
/* 測站気圧 → 海面気圧（標準大気の式。気温は観測所の気温で代用）。標高が高い・値が欠けるときは null */
function twObsSlp(d){
  if(d.pres==null||d.temp==null||d.alt==null||d.alt>TWO_SLP_MAX_ALT)return null;
  return d.pres*Math.pow(1-0.0065*d.alt/(d.temp+0.0065*d.alt+273.15),-5.257);
}
/* 気象署の最新ファイル → 地点ごとの配列（配信に観測が無いときの代替・最新のみ） */
function twObsParse(j){
  var st=j.cwaopendata.dataset.Station,out=[],tmax=0;
  for(var i=0;i<st.length;i++){
    var s=st[i],w=s.WeatherElement||{},cs=(s.GeoInfo&&s.GeoInfo.Coordinates)||[];
    var lat=null,lon=null;
    for(var k=0;k<cs.length;k++){
      if(cs[k].CoordinateName==='WGS84'){
        lat=parseFloat(cs[k].StationLatitude);lon=parseFloat(cs[k].StationLongitude);
      }
    }
    if(lat===null||isNaN(lat)||isNaN(lon))continue;
    var t=s.ObsTime&&s.ObsTime.DateTime?Date.parse(s.ObsTime.DateTime):0;
    if(t>tmax)tmax=t;
    out.push({id:s.StationId,county:(s.GeoInfo||{}).CountyName||'',name:s.StationName,lat:lat,lon:lon,
      wd:twObsNum(w.WindDirection),ws:twObsNum(w.WindSpeed),
      temp:twObsNum(w.AirTemperature),rh:twObsNum(w.RelativeHumidity),
      rain:twObsNum(w.Now&&w.Now.Precipitation),
      alt:twObsNum((s.GeoInfo||{}).StationAltitude),pres:twObsNum(w.AirPressure)});
  }
  return {list:out,t:tmax};
}

/* 種別ごとの値・配色・表示（台湾が対応する種別のみ） */
var TWO_TYPES={
  wind:{isArrow:true,scale:'wind',
    getVal:function(d){return d.ws;},fmt:function(v){return v.toFixed(0);}},
  temp:{scale:'temp',
    getVal:function(d){return d.temp;},fmt:function(v){return v.toFixed(1);}},
  dewPoint:{scale:'temp',
    getVal:function(d){
      if(d.temp==null||d.rh==null||d.rh<=0)return null;
      var g=Math.log(d.rh/100)+17.62*d.temp/(243.12+d.temp);
      return 243.12*g/(17.62-g);
    },fmt:function(v){return v.toFixed(1);}},
  humidity:{scale:'humidity',
    getVal:function(d){return d.rh;},fmt:function(v){return v.toFixed(0);}},
  normalPressure:{scale:'pressure',
    getVal:function(d){return twObsSlp(d);},fmt:function(v){return v.toFixed(0);}},
  twDaily:{scale:'precip_24h',
    getVal:function(d){return d.rain;},fmt:function(v){return v.toFixed(1);}}
};

function twObsClear(){
  for(var i=0;i<twObsMarkers.length;i++)map.removeLayer(twObsMarkers[i]);
  twObsMarkers=[];
  twObsPositions=[];
}
function twObsSetStatus(t){document.getElementById('twObsStatus').textContent=t;}

/* 動画のコマの時刻に最も近い観測スナップショットを選ぶ。-1=観測なし / -2=許容差を超える */
function twObsPick(time){
  if(!twObsSnaps.length)return -1;
  if(!time||!twObsFeed)return twObsSnaps.length-1;   /* 時刻指定なし・最新のみ → 最新 */
  var best=-1,bestD=Infinity;
  for(var i=0;i<twObsSnaps.length;i++){
    var d=Math.abs(twObsSnaps[i].t-time.getTime());
    if(d<bestD){bestD=d;best=i;}
  }
  return bestD>TWO_MATCH_MS?-2:best;
}
/* スナップショット＋地点情報 → 描画用の配列 */
function twObsBuild(i){
  var sn=twObsSnaps[i];
  if(!twObsFeed){twObsData=twObsLatest;twObsTime=sn.t;return;}
  var ix={},k,out=[];
  for(k=0;k<twObsKeys.length;k++)ix[twObsKeys[k]]=k;
  for(k=0;k<twObsStations.length;k++){
    var m=twObsStations[k],a=sn.v[m.id];
    if(!a)continue;
    out.push({id:m.id,county:m.county,name:m.name,lat:m.lat,lon:m.lon,alt:m.alt,wd:a[ix.wd],ws:a[ix.ws],temp:a[ix.temp],rh:a[ix.rh],rain:a[ix.rain],pres:a[ix.pres]});
  }
  twObsData=out;twObsTime=sn.t;
}
/* 現在の動画のコマに合わせて表示するスナップショットを更新（変わったときだけ再描画） */
function twObsApply(force){
  if(!twObsOn)return;
  var fr=(currentIdx>=0&&satFrames[currentIdx])?satFrames[currentIdx].time:null;
  var i=twObsPick(fr);
  if(!force&&i===twObsShownIdx)return;
  twObsShownIdx=i;
  twObsOut=(i===-2);
  if(i>=0)twObsBuild(i);else twObsData=[];
  twObsRender();
}

function twObsRender(){
  twObsClear();
  if(!twObsOn)return;
  if(twObsErr&&!twObsSnaps.length){twObsSetStatus('取得失敗');return;}
  if(!twObsSnaps.length){twObsSetStatus('取得中…');return;}
  if(twObsOut){twObsSetStatus('この時刻の観測なし');return;}
  if(!twObsData.length)return;
  var d0=new Date(twObsTime);
  var info=twObsData.length+'局 '+pad2(d0.getHours())+':'+pad2(d0.getMinutes())+(twObsFeed?'':'（最新のみ）');
  var cfg=TWO_TYPES[amedasKind];
  if(!cfg){twObsSetStatus('この種別は台湾非対応');return;}
  var z=map.getZoom();
  if(z<6){twObsSetStatus('ズーム6以上で表示');return;}
  twObsSetStatus(info);

  var b=map.getBounds(),sw=b.getSouthWest(),ne=b.getNorthEast();
  var THIN={6:1.0,7:0.5,8:0.2};
  var gridDeg=THIN[z]||0,seen={};
  for(var i=0;i<twObsData.length;i++){
    var d=twObsData[i];
    if(d.lat<sw.lat-0.1||d.lat>ne.lat+0.1||d.lon<sw.lng-0.1||d.lon>ne.lng+0.1)continue;
    var val=cfg.getVal(d);
    if(val===null||val===undefined)continue;
    if(gridDeg>0){  /* ズームアウト時の間引き: セルごとに先頭1局 */
      var ck=Math.floor(d.lat/gridDeg)+'_'+Math.floor(d.lon/gridDeg);
      if(seen[ck])continue;
      seen[ck]=1;
    }
    var c=amedasColor(cfg.scale,val),html='',ax=0,ay=0;
    if(cfg.isArrow){
      if(val>0.2&&d.wd!==null){
        var rot=(d.wd+180)%360;  /* 風向(吹いてくる方位) → 吹先方向 */
        var stroke=BLUE_FILL[c]?'rgba(255,255,255,0.9)':'rgba(0,0,0,0.85)';
        var oc=outlineColor(c);
        var sh='-1px 0 '+oc+',0 1px '+oc+',1px 0 '+oc+',0 -1px '+oc;
        html='<div style="text-align:center;pointer-events:none">'+
          '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="28" viewBox="0 0 12 20"'+
          ' style="transform-origin:center;transform:rotate('+rot+'deg);display:block;margin:auto">'+
          '<polygon points="6,0 0,20 6,15 12,20" stroke="'+stroke+'" stroke-width="1.5" fill="'+c+'"/></svg>'+
          '<div style="font-size:13px;font-weight:bold;color:'+c+';text-shadow:'+sh+';line-height:1">'+val.toFixed(0)+'</div>'+
          '</div>';
        ax=9;ay=14;
      }else{
        html='<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10">'+
          '<circle cx="5" cy="5" r="4" stroke="rgba(0,0,0,0.7)" stroke-width="1" fill="rgb(160,210,255)"/></svg>';
        ax=5;ay=5;
      }
    }else{
      html=styledText(cfg.fmt(val),c);ax=14;ay=7;
    }
    var mk=L.marker([d.lat,d.lon],{icon:L.divIcon({html:html,className:'',iconSize:[0,0],iconAnchor:[ax,ay]}),
      interactive:false,keyboard:false});
    mk.addTo(map);
    twObsMarkers.push(mk);
    twObsPositions.push({id:d.id,lat:d.lat,lon:d.lon,name:d.name,county:d.county});
  }
}
function twObsSchedule(ms){
  clearTimeout(twObsTimer);
  twObsTimer=setTimeout(twObsRender,ms||300);
}

/* JSON取得（30秒で打ち切り） */
function twObsJson(url,bust){
  return withTimeout(fetch(bust?url+(url.indexOf('?')<0?'?':'&')+'_='+Date.now():url,{cache:bust?'no-store':'default'}).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.json();
  }),30000);
}
/* 配信から観測を読む。観測が無ければ false */
function twObsLoadFeed(){
  return twObsJson(TW_BASE+'index.json',true).then(function(idx){
    var o=idx.obs;
    if(!o||!o.frames||!o.frames.length)return false;
    twObsKeys=o.keys||TWO_KEYS;
    var pSt=twObsStations.length&&twObsFeed?Promise.resolve():
      twObsJson(TW_BASE+o.stations,true).then(function(j){twObsStations=j.stations;});
    return pSt.then(function(){
      var have={},i;
      for(i=0;i<twObsSnaps.length;i++)have[twObsSnaps[i].file]=twObsSnaps[i];
      return Promise.all(o.frames.map(function(f){
        if(have[f.file])return have[f.file];
        return twObsJson(TW_BASE+f.file,false).then(function(j){return {t:Date.parse(j.t),file:f.file,v:j.v};});
      }));
    }).then(function(list){
      list.sort(function(a,b){return a.t-b.t;});
      twObsSnaps=list;twObsFeed=true;
      return true;
    });
  });
}
/* 気象署の最新ファイルを直接取得（配信に観測が無いときの代替・最新のみ） */
function twObsLoadLatest(){
  return twObsJson(TWO_URL,true).then(function(j){
    var r=twObsParse(j);
    twObsLatest=r.list;twObsSnaps=[{t:r.t,file:'latest',v:null}];twObsFeed=false;
  });
}
function twObsFetch(){
  if(!twObsOn||twObsBusy)return;
  twObsBusy=true;
  twObsLoadFeed().catch(function(){return false;}).then(function(ok){
    return ok?true:twObsLoadLatest();
  }).then(function(){twObsErr=false;},function(){twObsErr=true;}).then(function(){
    twObsBusy=false;twObsApply(true);
  });
}
function twObsSet(on){
  twObsOn=on;
  try{localStorage.setItem(TW_OBS_KEY,on?'1':'0');}catch(e){}
  document.getElementById('twObsBtn').className=on?'active':'';
  clearInterval(twObsPoll);twObsPoll=null;
  if(on){
    map.attributionControl.addAttribution(TWO_ATTR);
    twObsSetStatus('取得中…');
    twObsFetch();
    twObsPoll=setInterval(twObsFetch,TWO_POLL);
  }else{
    map.attributionControl.removeAttribution(TWO_ATTR);
    twObsClear();twObsData=[];twObsSnaps=[];twObsStations=[];twObsLatest=[];
    twObsFeed=false;twObsShownIdx=-9;twObsOut=false;twObsSetStatus('');
  }
}
window.toggleTwObs=function(){twObsSet(!twObsOn);};
map.on('moveend',function(){if(twObsOn)twObsSchedule(300);});

/* 画面に戻ったとき・回線復帰時に即再取得（バックグラウンド中は定期実行が間引かれ、スリープ復帰後は古いまま残るため） */
document.addEventListener('visibilitychange',function(){
  if(!document.hidden){twObsFetch();twLoad();}
});
window.addEventListener('online',function(){twObsFetch();twLoad();});

/* ── メイン: フレーム構築 ── */
/* レーダーのコマ間隔。全球は衛星が10分間隔で表示範囲がレーダーより長くなり、
   前半でレーダーが止まって見えるため、衛星と同じ間隔にそろえる */
function getRadarStepSec(satStepSec){
  if(currentArea==='fd')return satStepSec;
  return Math.max(1,Math.round(timeRangeHours*3600/(FIXED_FRAME_COUNT*RADAR_INT)))*RADAR_INT;
}

function buildFrames(preserveView){
  if(isLoading)return;
  isLoading=true;pause();cleanup();

  var params=AREA_PARAMS[currentArea];
  if(!preserveView)map.setView(params.center,params.zoom);

  elSlider.min='0';elSlider.max='0';elSlider.value='0';
  elLabel.textContent='0/0';

  var lead=isHistoricalMode()?0:LEAD_SEC;
  /* フレーム数固定・ステップ間隔を時間範囲に合わせて伸縮 → 総レイヤ数を12+12に保つ */
  var satFactor=Math.max(1,Math.round(timeRangeHours*3600/(FIXED_FRAME_COUNT*params.interval)));
  var satStepSec=satFactor*params.interval;
  var radarStepSec=getRadarStepSec(satStepSec);

  var bt=getHistoricalBaseTime(lead,radarStepSec);
  latestRadarTime=bt;
  var radarCands=[];
  for(var j=FIXED_FRAME_COUNT-1;j>=0;j--)
    radarCands.push({time:new Date(bt.getTime()-j*radarStepSec*1000)});

  var satBt=getHistoricalBaseTime(lead,satStepSec);
  latestSatTime=satBt;
  var satCands=[];
  for(var i=FIXED_FRAME_COUNT-1;i>=0;i--)
    satCands.push({time:new Date(satBt.getTime()-i*satStepSec*1000),
                area:currentArea,nativeZoom:params.nativeZoom});

  setLoadUI(0,satCands.length+radarCands.length,'確認中…');

  /* 衛星・レーダーを並行probeし、両方完了したらロード開始 */
  var satDone=false,radarDone=false,validSat=[],validRadar=[];
  function tryLoadAll(){
    if(!satDone||!radarDone)return;
    satFrames=validSat;
    radarFrames=validRadar;
    if(!satFrames.length){
      isLoading=false;elStatus.textContent='有効な衛星フレームなし';return;
    }
    elStatus.textContent='衛星'+satFrames.length+'/'+satCands.length+
      ' レーダー'+radarFrames.length+'/'+radarCands.length+'  読込中…';
    loadAll(currentBand,currentArea);
  }
  probe(currentArea,currentBand,satCands,function(valid){validSat=valid;satDone=true;tryLoadAll();});
  probeRadar(radarCands,function(valid){validRadar=valid;radarDone=true;tryLoadAll();});
}

/* ── 自動更新ループ ── */
function autoLoop(){
  if(isHistoricalMode()){scheduleAuto();return;}  /* 過去モード中は自動更新しない */
  updateAutoUI();
  if(pauseAt>0&&Date.now()-pauseAt<PAUSE_DURATION){scheduleAuto();return;}
  if(pauseAt>0){pauseAt=0;updateAutoUI();}
  if(isLoading||vid){scheduleAuto();return;}

  var params=AREA_PARAMS[currentArea];
  var satFactor=Math.max(1,Math.round(timeRangeHours*3600/(FIXED_FRAME_COUNT*params.interval)));
  var newSat=getBaseTime(LEAD_SEC,satFactor*params.interval);
  var satChanged=!latestSatTime||newSat.getTime()!==latestSatTime.getTime();
  var newR=getBaseTime(LEAD_SEC,getRadarStepSec(satFactor*params.interval));
  var radarChanged=!latestRadarTime||newR.getTime()!==latestRadarTime.getTime();
  if(satChanged||radarChanged)buildFrames(true);
  scheduleAuto();
}
function scheduleAuto(){clearTimeout(autoTimerId);autoTimerId=setTimeout(autoLoop,AUTO_INTERVAL);}

/* ── UI操作 ── */
window.setArea=function(a,noRebuild){
  currentArea=a;
  document.getElementById('aJP').className=a==='jp'?'active':'';
  document.getElementById('aFD').className=a==='fd'?'active':'';
  document.getElementById('mBoth').disabled=false;
  document.getElementById('mRadar').disabled=false;
  latestSatTime=null;latestRadarTime=null;
  if(!noRebuild){saveState();buildFrames(true);}  /* ビュー位置を維持したまま再構築 */
};

window.setBand=function(b){
  currentBand=b;
  ['ETC','B13','B03','B08'].forEach(function(x){
    document.getElementById('b'+x).className=x===b?'active':'';
  });
  latestSatTime=null;
  saveState();buildFrames(true);
};

window.setMode=function(m,noApply){
  displayMode=m;
  document.getElementById('mBoth').className=m==='both'?'active':'';
  document.getElementById('mRadar').className=m==='radar'?'active':'';
  document.getElementById('mSat').className=m==='sat'?'active':'';
  if(!noApply)applyMode();
};

window.toggleOsm=function(on){
  if(on){if(!map.hasLayer(osmLayer))osmLayer.addTo(map);}
  else{if(map.hasLayer(osmLayer))map.removeLayer(osmLayer);}
};

window.onBuild=function(){
  if(!isHistoricalMode()){
    pauseAt=0;latestSatTime=null;latestRadarTime=null;
    clearTimeout(autoTimerId);scheduleAuto();
  }
  buildFrames(false);updateAutoUI();
};

/* ── 時間範囲・過去モード UI更新 ── */
function updateHistoricalUI(){
  var btnNow=document.getElementById('btnNow');
  var btnFwd=document.getElementById('btnFwd');
  var histLabel=document.getElementById('histLabel');
  if(isHistoricalMode()){
    btnNow.style.display='';btnFwd.style.display='';
    var h=Math.floor(historicalOffsetMin/60),m=historicalOffsetMin%60;
    histLabel.textContent=(h>0?h+'時間':'')+(m>0?m+'分':'')+'前';
  }else{
    btnNow.style.display='none';btnFwd.style.display='none';
    histLabel.textContent='';
  }
  updateAutoUI();
}

window.setTimeRange=function(h){
  timeRangeHours=h;
  ['1','2','3'].forEach(function(x){
    document.getElementById('t'+x+'h').className=parseInt(x)===h?'active':'';
  });
  buildFrames(true);
};

window.stepBack=function(min){
  historicalOffsetMin+=min;
  updateHistoricalUI();
  buildFrames(true);
};

window.stepForward=function(min){
  historicalOffsetMin=Math.max(0,historicalOffsetMin-min);
  updateHistoricalUI();
  buildFrames(true);
};

window.goNow=function(){
  historicalOffsetMin=0;
  pauseAt=0;latestSatTime=null;latestRadarTime=null;
  updateHistoricalUI();
  clearTimeout(autoTimerId);
  buildFrames(true);  /* ビュー位置を維持したまま現在に戻る */
  scheduleAuto();updateAutoUI();
};

window.toggleLegend=function(){
  var panel=document.getElementById('legendPanel');
  var btn=document.getElementById('legendBtn');
  var shown=panel.style.display!=='none';
  panel.style.display=shown?'none':'block';
  btn.className=shown?'':'active';
};

/* ══════════════════════════════════════════════
   アメダス オーバーレイ
   ══════════════════════════════════════════════ */
var amedasOn=true;
var amedasKind='wind';
var amedasStations=null;
var amedasDataCache={};
var amedasCacheKeys=[];
var amedasMarkers=[];
var amedasPositions=[]; /* [{code,lat,lon,name}] — renderAmedas時に更新 */
var amedasTimer=null;
var lastAmedasJst='';
var AMEDAS_CACHE_MAX=30;

/* 風向コード(1-16)→矢印回転角（SVG上向き基準 + 270° = 吹先方向） */
var WIND_ROTATE=[0,202.5,225,247.5,270,292.5,315,337.5,0,22.5,45,67.5,90,112.5,135,157.5,180];

/* 青系カラー(暗い青)→白縁取り、それ以外→黒縁取り */
var BLUE_FILL={'rgb(0,32,128)':1,'rgb(0,65,255)':1,'rgb(0,150,255)':1,
  'rgb(33,140,255)':1,'rgb(0,114,154)':1,'rgb(0,75,150)':1,'rgb(1,31,125)':1};
function outlineColor(c){return BLUE_FILL[c]?'#fff':'#000';}

/* カラースケール定義（JMA配色準拠） */
var AMEDAS_SCALES={
  wind:{th:[0,5,10,15,20,25],
    cl:['rgb(242,242,255)','rgb(0,65,255)','rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']},
  temp:{th:[-50,-5,0,5,10,15,20,25,30,35],
    cl:['rgb(0,32,128)','rgb(0,65,255)','rgb(0,150,255)','rgb(185,235,255)','rgb(255,255,240)',
        'rgb(255,255,150)','rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']},
  precip_10m:{th:[0,1,3,5,10,15,20,30],
    cl:['rgb(242,242,255)','rgb(160,210,255)','rgb(33,140,255)','rgb(0,65,255)',
        'rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']},
  precip_1h:{th:[0,1,5,10,20,30,50,80],
    cl:['rgb(242,242,255)','rgb(160,210,255)','rgb(33,140,255)','rgb(0,65,255)',
        'rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']},
  precip_3h:{th:[0,20,40,60,80,100,120,150],
    cl:['rgb(242,242,255)','rgb(160,210,255)','rgb(33,140,255)','rgb(0,65,255)',
        'rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']},
  precip_24h:{th:[0,50,80,100,150,200,250,300],
    cl:['rgb(242,242,255)','rgb(160,210,255)','rgb(33,140,255)','rgb(0,65,255)',
        'rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']},
  humidity:{th:[0,10,20,30,40,50,60,70,80,90,100],
    cl:['rgb(84,6,0)','rgb(118,17,0)','rgb(171,74,1)','rgb(231,135,7)',
        'rgb(255,200,70)','rgb(255,255,240)','rgb(128,248,231)',
        'rgb(31,194,211)','rgb(0,114,154)','rgb(0,75,150)','rgb(1,31,125)']},
  pressure:{th:[800,988,992,996,1000,1004,1008,1012,1016,1020,1024],
    cl:['rgb(84,6,0)','rgb(118,17,0)','rgb(171,74,1)','rgb(231,135,7)',
        'rgb(255,200,70)','rgb(255,255,240)','rgb(128,248,231)',
        'rgb(31,194,211)','rgb(0,114,154)','rgb(0,75,150)','rgb(1,31,125)']},
  snow:{th:[0,1,5,10,15,20,30,50],
    cl:['rgb(242,242,255)','rgb(160,210,255)','rgb(33,140,255)','rgb(0,65,255)',
        'rgb(250,245,0)','rgb(255,153,0)','rgb(255,40,0)','rgb(180,0,104)']}
};
function amedasColor(scaleName,val){
  var s=AMEDAS_SCALES[scaleName]||AMEDAS_SCALES.precip_1h;
  var c=s.cl[0];
  for(var i=0;i<s.th.length;i++){if(val>=s.th[i])c=s.cl[i];}
  return c;
}

/* AMeDAS種別設定 */
var AMEDAS_TYPES={
  wind:{isArrow:true,scale:'wind',
    getDir:function(d){return d.windDirection?d.windDirection[0]:0;},
    getVal:function(d){return d.wind?d.wind[0]:null;},
    fmt:function(v){return v.toFixed(0);}},
  temp:{scale:'temp',
    getVal:function(d){return d.temp?d.temp[0]:null;},
    fmt:function(v){return v.toFixed(1);}},
  dewPoint:{scale:'temp',
    getVal:function(d){
      var t=d.temp?d.temp[0]:null,rh=d.humidity?d.humidity[0]:null;
      if(t==null||rh==null||rh<=0)return null;
      var g=Math.log(rh/100)+17.62*t/(243.12+t);
      return 243.12*g/(17.62-g);
    },
    fmt:function(v){return v.toFixed(1);}},
  humidity:{scale:'humidity',
    getVal:function(d){return d.humidity?d.humidity[0]:null;},
    fmt:function(v){return v.toFixed(0);}},
  normalPressure:{scale:'pressure',
    getVal:function(d){return d.normalPressure?d.normalPressure[0]:null;},
    fmt:function(v){return v.toFixed(0);}},
  precipitation10m:{scale:'precip_10m',
    getVal:function(d){return d.precipitation10m?d.precipitation10m[0]:null;},
    fmt:function(v){return v.toFixed(1);}},
  precipitation1h:{scale:'precip_1h',
    getVal:function(d){return d.precipitation1h?d.precipitation1h[0]:null;},
    fmt:function(v){return v.toFixed(1);}},
  precipitation3h:{scale:'precip_3h',
    getVal:function(d){return d.precipitation3h?d.precipitation3h[0]:null;},
    fmt:function(v){return v.toFixed(1);}},
  precipitation24h:{scale:'precip_24h',
    getVal:function(d){return d.precipitation24h?d.precipitation24h[0]:null;},
    fmt:function(v){return v.toFixed(1);}},
  snow1h:{scale:'snow',
    getVal:function(d){return d.snow1h?d.snow1h[0]:null;},
    fmt:function(v){return v.toFixed(0);}},
  snow6h:{scale:'snow',
    getVal:function(d){return d.snow6h?d.snow6h[0]:null;},
    fmt:function(v){return v.toFixed(0);}},
  snow24h:{scale:'snow',
    getVal:function(d){return d.snow24h?d.snow24h[0]:null;},
    fmt:function(v){return v.toFixed(0);}}
};

/* フレーム時刻(Date) → アメダスURL用JST文字列(10分丸め) */
function fmtJst(d){
  var t=d.getTime()+9*3600*1000;
  t=t-(t%(10*60*1000));
  var j=new Date(t);
  return ''+j.getUTCFullYear()+pad2(j.getUTCMonth()+1)+pad2(j.getUTCDate())+
    pad2(j.getUTCHours())+pad2(j.getUTCMinutes())+'00';
}

/* テキストラベルHTML（青系→白縁取り、それ以外→黒縁取り） */
function styledText(txt,color){
  var oc=outlineColor(color);
  var sh='-1px 0 '+oc+',0 1px '+oc+',1px 0 '+oc+',0 -1px '+oc+
         ',-1px -1px 0 '+oc+',1px -1px 0 '+oc+',-1px 1px 0 '+oc+',1px 1px 0 '+oc;
  return '<div style="font-size:13px;font-weight:bold;color:'+color+
    ';text-shadow:'+sh+';white-space:nowrap;line-height:1.1">'+txt+'</div>';
}

function clearAmedasMarkers(){
  for(var i=0;i<amedasMarkers.length;i++) map.removeLayer(amedasMarkers[i]);
  amedasMarkers=[];
  amedasPositions=[];
}

function renderAmedas(data){
  clearAmedasMarkers();
  if(!amedasStations||!data) return;
  var z=map.getZoom();
  if(z<6){document.getElementById('amedasStatus').textContent='ズーム6以上で表示';return;}
  document.getElementById('amedasStatus').textContent='';
  var b=map.getBounds(),sw=b.getSouthWest(),ne=b.getNorthEast();
  var cfg=AMEDAS_TYPES[amedasKind];
  if(!cfg) return;

  /* ズームアウト時の間引き: elemsの'1'の個数（観測要素数）が多い地点を優先してセルごとに1点
     優先1（スコア大）= 那覇・名護・久米島など多要素観測
     優先2（スコア小）= 糸数など日照のみ等の少要素観測 */
  var THIN={6:1.0,7:0.5,8:0.2};
  var gridDeg=THIN[z]||0;
  var selectedCodes=null;
  if(gridDeg>0){
    var cellBest={};
    for(var c0 in data){
      var s0=amedasStations[c0];
      if(!s0) continue;
      var la0=s0.lat[0]+s0.lat[1]/60,lo0=s0.lon[0]+s0.lon[1]/60;
      if(la0<sw.lat-0.1||la0>ne.lat+0.1||lo0<sw.lng-0.1||lo0>ne.lng+0.1) continue;
      var ck=Math.floor(la0/gridDeg)+'_'+Math.floor(lo0/gridDeg);
      var el0=s0.elems||'';
      var score0=0;
      for(var ei=0;ei<el0.length;ei++) if(el0[ei]==='1') score0++;
      if(!cellBest[ck]||score0>cellBest[ck].s) cellBest[ck]={code:c0,s:score0};
    }
    selectedCodes={};
    for(var ck2 in cellBest) selectedCodes[cellBest[ck2].code]=1;
  }

  for(var code in data){
    var st=amedasStations[code];
    if(!st) continue;
    var lat=st.lat[0]+st.lat[1]/60;
    var lon=st.lon[0]+st.lon[1]/60;
    if(lat<sw.lat-0.1||lat>ne.lat+0.1||lon<sw.lng-0.1||lon>ne.lng+0.1) continue;
    if(selectedCodes&&!selectedCodes[code]) continue;
    var d=data[code];
    var html='',ax=0,ay=0;
    var stName=st.kjName||'';

    if(cfg.isArrow){
      /* 矢羽（風向風速） */
      var spd=cfg.getVal(d);
      var dir=cfg.getDir(d);
      if(spd===null||spd===undefined) continue;
      var c=amedasColor(cfg.scale,spd);
      var arrowStroke=BLUE_FILL[c]?'rgba(255,255,255,0.9)':'rgba(0,0,0,0.85)';
      var textOc=outlineColor(c);
      var textSh='-1px 0 '+textOc+',0 1px '+textOc+',1px 0 '+textOc+',0 -1px '+textOc;
      if(dir>0&&dir<=16){
        var rot=WIND_ROTATE[dir];
        html='<div style="text-align:center;pointer-events:none">'+
          '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="28" viewBox="0 0 12 20"'+
          ' style="transform-origin:center;transform:rotate('+rot+'deg);display:block;margin:auto">'+
          '<polygon points="6,0 0,20 6,15 12,20" stroke="'+arrowStroke+'" stroke-width="1.5" fill="'+c+'"/></svg>'+
          '<div style="font-size:13px;font-weight:bold;color:'+c+';text-shadow:'+textSh+';line-height:1">'+spd.toFixed(0)+'</div>'+
          '</div>';
        ax=9;ay=14;
      }else{
        /* 静穏 */
        html='<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10">'+
          '<circle cx="5" cy="5" r="4" stroke="rgba(0,0,0,0.7)" stroke-width="1" fill="rgb(160,210,255)"/></svg>';
        ax=5;ay=5;
      }
    }else{
      /* 数値ラベル */
      var val=cfg.getVal(d);
      if(val===null||val===undefined) continue;
      var c=amedasColor(cfg.scale,val);
      html=styledText(cfg.fmt(val),c);
      ax=14;ay=7;
    }
    if(!html) continue;
    var icon=L.divIcon({html:html,className:'',iconSize:[0,0],iconAnchor:[ax,ay]});
    var mk=L.marker([lat,lon],{icon:icon,interactive:false,keyboard:false});
    mk.addTo(map);
    amedasMarkers.push(mk);
    amedasPositions.push({code:code,lat:lat,lon:lon,name:stName});
  }
}

/* ── アメダス地点インタラクション（interactive:false維持・マップレベルイベント）── */
/* ツールチップDOM（1つだけ生成して再利用、メモリ効率優先） */
var _amTooltip=(function(){
  var el=document.createElement('div');
  el.style.cssText='position:fixed;background:rgba(10,30,60,0.92);color:#e0e0e0;'+
    'border:1px solid #4a90e2;border-radius:4px;padding:3px 8px;font-size:12px;'+
    'pointer-events:none;z-index:2000;display:none;white-space:nowrap;max-width:180px;';
  document.body.appendChild(el);
  return el;
})();
function showAmLabel(name,cx,cy){
  var r=document.getElementById('map').getBoundingClientRect();
  _amTooltip.textContent=name;
  _amTooltip.style.left=(r.left+cx+14)+'px';
  _amTooltip.style.top=(r.top+cy-30)+'px';
  _amTooltip.style.display='block';
}
function hideAmLabel(){ _amTooltip.style.display='none'; }

/* 台湾観測地点の気象署ページ。ID=観測データの地点IDの末尾1文字を除いたもの（基隆466940→46694など。
   新北・高雄・台北・離島の地点でページが開くことを確認済み。存在しないIDではデータの表が空になる） */
function twObsUrl(p){
  return 'https://www.cwa.gov.tw/V8/C/W/OBS_Station.html?ID='+encodeURIComponent(String(p.id).slice(0,-1));
}
/* 日本のアメダス・台湾観測のうち、ピクセル距離で最も近い地点を {name,url} で返す（なければ null） */
function nearestStation(latlng,threshPx){
  var best=null,bestD=threshPx||22,i,p,sp,dx,dy,d;
  var cp=map.latLngToContainerPoint(latlng);
  if(amedasOn){
    for(i=0;i<amedasPositions.length;i++){
      p=amedasPositions[i];
      sp=map.latLngToContainerPoint([p.lat,p.lon]);
      dx=cp.x-sp.x;dy=cp.y-sp.y;d=Math.sqrt(dx*dx+dy*dy);
      if(d<bestD){bestD=d;best={name:p.name,url:'https://www.jma.go.jp/bosai/amedas/#area_type=offices&amdno='+p.code};}
    }
  }
  if(twObsOn){
    for(i=0;i<twObsPositions.length;i++){
      p=twObsPositions[i];
      sp=map.latLngToContainerPoint([p.lat,p.lon]);
      dx=cp.x-sp.x;dy=cp.y-sp.y;d=Math.sqrt(dx*dx+dy*dy);
      if(d<bestD){bestD=d;best={name:p.name+(p.county?'（'+p.county+'）':''),url:twObsUrl(p)};}
    }
  }
  return best;
}
function hasStations(){
  return (amedasOn&&amedasPositions.length>0)||(twObsOn&&twObsPositions.length>0);
}

/* PC: mousemove でホバー地点名表示（80ms throttle）。日本のアメダスと台湾観測の両方 */
var _mmThrottle=null;
map.on('mousemove',function(e){
  if(!hasStations()){hideAmLabel();return;}
  if(_mmThrottle) return;
  _mmThrottle=setTimeout(function(){
    _mmThrottle=null;
    if(!hasStations()){hideAmLabel();return;}
    var hit=nearestStation(e.latlng,22);
    if(hit){var cp=map.latLngToContainerPoint(e.latlng);showAmLabel(hit.name,cp.x,cp.y);}
    else hideAmLabel();
  },80);
});
map.on('mouseout',function(){hideAmLabel();});

/* PC: ダブルクリックで地点近くなら観測ページ（日本=気象庁／台湾=気象署）を開く */
map.on('dblclick',function(e){
  if(!hasStations()) return;
  var hit=nearestStation(e.latlng,25);
  if(!hit) return;
  L.DomEvent.stop(e); /* マップのダブルクリックズームを防止 */
  hideAmLabel();
  window.open(hit.url,'_blank');
});

/* スマホ: touchendでダブルタップを自前検知（tap:falseのためLeaflet dblclickが発火しない） */
var _lastTap=null;
var DTAP_MS=350,DTAP_PX=30;
document.getElementById('map').addEventListener('touchend',function(e){
  if(!hasStations()){_lastTap=null;return;}
  var t=e.changedTouches[0];
  var now=Date.now(),x=t.clientX,y=t.clientY;
  if(_lastTap){
    var dt=now-_lastTap.t,dx=x-_lastTap.x,dy=y-_lastTap.y;
    if(dt<DTAP_MS&&Math.sqrt(dx*dx+dy*dy)<DTAP_PX){
      var rect=document.getElementById('map').getBoundingClientRect();
      var ll=map.containerPointToLatLng([x-rect.left,y-rect.top]);
      var hit=nearestStation(ll,25);
      if(hit){
        e.preventDefault(); /* ダブルタップズームを防止 */
        hideAmLabel();
        var url=hit.url;
        if(typeof window.ReactNativeWebView!=='undefined'){
          window.ReactNativeWebView.postMessage(JSON.stringify({type:'openUrl',url:url}));
        }else{
          window.open(url,'_blank');
        }
      }
      _lastTap=null;return;
    }
  }
  _lastTap={t:now,x:x,y:y};
  setTimeout(function(){_lastTap=null;},DTAP_MS);
},{passive:false});

function scheduleAmedasUpdate(delay){
  clearTimeout(amedasTimer);
  amedasTimer=setTimeout(doUpdateAmedas,delay||500);
}

function doUpdateAmedas(){
  var idx=currentIdx>=0?currentIdx:satFrames.length-1;
  if(idx<0||!satFrames[idx]) return;
  var jst=fmtJst(satFrames[idx].time);
  lastAmedasJst=jst;
  var elS=document.getElementById('amedasStatus');
  elS.textContent='取得中…';

  function afterStations(){
    if(amedasDataCache[jst]){renderAmedas(amedasDataCache[jst]);amedasDoneJst=jst;return;}
    var xhr=new XMLHttpRequest();
    xhr.open('GET','https://www.jma.go.jp/bosai/amedas/data/map/'+jst+'.json');
    xhr.onload=function(){
      if(xhr.status===200){
        var data=JSON.parse(xhr.responseText);
        if(amedasCacheKeys.length>=AMEDAS_CACHE_MAX){
          delete amedasDataCache[amedasCacheKeys.shift()];
        }
        amedasDataCache[jst]=data;
        amedasCacheKeys.push(jst);
        renderAmedas(data);
        amedasDoneJst=jst;
      }else{elS.textContent='取得失敗';amedasDoneJst=jst;}
    };
    xhr.onerror=function(){elS.textContent='取得失敗';amedasDoneJst=jst;};
    xhr.send();
  }

  if(amedasStations){afterStations();return;}
  var xhr2=new XMLHttpRequest();
  xhr2.open('GET','https://www.jma.go.jp/bosai/amedas/const/amedastable.json');
  xhr2.onload=function(){
    if(xhr2.status===200){amedasStations=JSON.parse(xhr2.responseText);afterStations();}
    else{elS.textContent='局情報取得失敗';}
  };
  xhr2.onerror=function(){elS.textContent='局情報取得失敗';};
  xhr2.send();
}

window.toggleAmedas=function(){
  amedasOn=!amedasOn;
  document.getElementById('amedasBtn').className=amedasOn?'active':'';
  if(amedasOn){scheduleAmedasUpdate();}
  else{clearAmedasMarkers();document.getElementById('amedasStatus').textContent='';}
};

window.onAmedasKindChange=function(){
  amedasKind=document.getElementById('amedasKind').value;
  if(amedasOn) scheduleAmedasUpdate();
  if(twObsOn) twObsRender();  /* 台湾観測も同じ種別選択に連動 */
};

window.onPlay=play;
window.onPause=pause;

window.onSpeedChange=function(v){
  speedIdx=parseInt(v,10);
  if(playing){pause();play();}
};

window.onSlider=function(v){
  pause();pauseAt=Date.now();updateAutoUI();
  showFrame(parseInt(v,10));
};

/* ── 画像のコピー・保存 ── */
/* ブラウザには画面をそのまま撮る機能がないため、地図の各レイヤーを順に canvas へ描いて合成する */
var SHOT_PANES=['tilePane','satPane','radarPane','twPane','coastPane','markerPane'];
var toastTimer=null;
function toast(msg){
  var el=document.getElementById('toast');
  el.textContent=msg;el.style.display='block';
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){el.style.display='none';},2500);
}
/* 親要素までの不透明度を掛け合わせる */
function shotOpacity(el,stop){
  var o=1;
  while(el&&el!==stop){o*=parseFloat(getComputedStyle(el).opacity);el=el.parentNode;}
  return o;
}
function shotImages(ctx,pane,origin){
  var imgs=pane.querySelectorAll('img'),i;
  ctx.imageSmoothingEnabled=pane!==map.getPane('radarPane');
  for(i=0;i<imgs.length;i++){
    var im=imgs[i];
    if(!im.complete||!im.naturalWidth)continue;
    if(getComputedStyle(im).visibility==='hidden')continue;
    var o=shotOpacity(im,pane);
    if(o<=0)continue;
    var r=im.getBoundingClientRect();
    ctx.globalAlpha=o;
    ctx.drawImage(im,r.left-origin.left,r.top-origin.top,r.width,r.height);
  }
  ctx.globalAlpha=1;
  ctx.imageSmoothingEnabled=true;
}
/* 海岸線（SVG）: path の d をそのまま canvas に描く */
function shotPaths(ctx,pane,origin){
  var svgs=pane.querySelectorAll('svg'),i,j;
  for(i=0;i<svgs.length;i++){
    var vb=svgs[i].viewBox.baseVal,r=svgs[i].getBoundingClientRect();
    if(!vb||!vb.width)continue;
    ctx.save();
    ctx.translate(r.left-origin.left-vb.x,r.top-origin.top-vb.y);
    var paths=svgs[i].querySelectorAll('path');
    for(j=0;j<paths.length;j++){
      var d=paths[j].getAttribute('d');
      if(!d)continue;
      ctx.strokeStyle=paths[j].getAttribute('stroke')||'#00cc44';
      ctx.lineWidth=parseFloat(paths[j].getAttribute('stroke-width'))||1;
      ctx.globalAlpha=parseFloat(paths[j].getAttribute('stroke-opacity'))||1;
      ctx.lineJoin='round';ctx.lineCap='round';
      ctx.stroke(new Path2D(d));
    }
    ctx.restore();
  }
}
/* アメダス・台湾観測: 矢羽・静穏の丸・数値ラベル */
function shotMarkers(ctx,pane,origin){
  var svgs=pane.querySelectorAll('svg'),i;
  for(i=0;i<svgs.length;i++){
    var svg=svgs[i],r=svg.getBoundingClientRect();
    var shape=svg.querySelector('polygon,circle');
    if(!shape)continue;
    ctx.save();
    ctx.translate(r.left-origin.left+r.width/2,r.top-origin.top+r.height/2);
    ctx.fillStyle=shape.getAttribute('fill');
    ctx.strokeStyle=shape.getAttribute('stroke');
    ctx.lineWidth=parseFloat(shape.getAttribute('stroke-width'))||1;
    ctx.beginPath();
    if(shape.tagName.toLowerCase()==='circle'){
      ctx.arc(0,0,parseFloat(shape.getAttribute('r')),0,Math.PI*2);
    }else{
      var t=svg.style.transform||'',k=t.indexOf('rotate(');
      if(k>=0)ctx.rotate(parseFloat(t.slice(k+7))*Math.PI/180);
      ctx.scale(1.4,1.4);
      ctx.translate(-6,-10);
      ctx.moveTo(6,0);ctx.lineTo(0,20);ctx.lineTo(6,15);ctx.lineTo(12,20);ctx.closePath();
    }
    ctx.fill();ctx.stroke();
    ctx.restore();
  }
  var walker=document.createTreeWalker(pane,NodeFilter.SHOW_TEXT),node,range=document.createRange();
  while((node=walker.nextNode())){
    var text=node.nodeValue.trim();
    if(!text)continue;
    range.selectNodeContents(node);
    var b=range.getBoundingClientRect(),st=getComputedStyle(node.parentNode);
    ctx.font=st.fontWeight+' '+st.fontSize+' '+st.fontFamily;
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.lineWidth=2.5;
    ctx.strokeStyle=st.textShadow.indexOf('rgb(255, 255, 255)')>=0?'#fff':'#000';
    var x=b.left-origin.left,y=b.top-origin.top+b.height/2;
    ctx.strokeText(text,x,y);
    ctx.fillStyle=st.color;
    ctx.fillText(text,x,y);
  }
}
/* 凡例を表示中なら画像にも入れる */
function shotLegend(ctx,h){
  var panel=document.getElementById('legendPanel');
  if(getComputedStyle(panel).display==='none')return;
  var rows=panel.querySelectorAll('.leg-row'),i;
  var ph=rows.length*14+22,x=6,y=h-ph-6;
  ctx.fillStyle='rgba(10,30,60,0.93)';ctx.fillRect(x,y,64,ph);
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.font='11px sans-serif';ctx.fillStyle='#90caf9';ctx.fillText('mm/h',x+8,y+11);
  for(i=0;i<rows.length;i++){
    var ry=y+22+i*14;
    ctx.fillStyle=rows[i].querySelector('.leg-sw').style.backgroundColor;
    ctx.fillRect(x+8,ry,18,12);
    ctx.fillStyle='#e0e0e0';
    ctx.fillText(rows[i].querySelector('.leg-lb').textContent,x+31,ry+6);
  }
}
/* 幅に収まるように文字列を折り返す */
function shotWrap(ctx,text,maxW){
  var lines=[],line='',i;
  for(i=0;i<text.length;i++){
    if(line&&ctx.measureText(line+text[i]).width>maxW){lines.push(line);line='';}
    line+=text[i];
  }
  if(line)lines.push(line);
  return lines;
}
/* 観測時刻の見出し */
function shotTitle(){
  var parts=[];
  var f=satFrames[currentIdx];
  function hm(d){return pad2(d.getHours())+':'+pad2(d.getMinutes());}
  if(displayMode!=='radar')parts.push('衛星('+document.getElementById('b'+currentBand).textContent+') '+hm(f.time));
  if(displayMode!=='sat'&&prevRadarIdx>=0&&radarFrames[prevRadarIdx])parts.push('レーダー '+hm(radarFrames[prevRadarIdx].time));
  var d=f.time;
  return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+' '+parts.join(' / ')+' JST';
}
function makeShot(maxPixels){
  var mapEl=document.getElementById('map');
  var rect=mapEl.getBoundingClientRect();
  var origin={left:rect.left+mapEl.clientLeft,top:rect.top+mapEl.clientTop};
  var w=mapEl.clientWidth,h=mapEl.clientHeight;
  /* iPhoneのメモリと canvas の上限を考えて約800万画素までに抑える */
  var scale=Math.min(window.devicePixelRatio||1,2,Math.sqrt((maxPixels||8000000)/(w*(h+80))));
  var cv=document.createElement('canvas'),ctx=cv.getContext('2d');
  /* 出典（地図右下の表示と同じ内容。先頭の Leaflet 表記は除く） */
  var attr=map.attributionControl.getContainer().textContent;
  attr=attr.slice(attr.indexOf('|')+1).trim()+'（気象庁などのデータを加工して作成）';
  ctx.font='10px sans-serif';
  var lines=shotWrap(ctx,attr,w-12);
  var headH=22,footH=lines.length*13+6;
  cv.width=Math.round(w*scale);
  cv.height=Math.round((h+headH+footH)*scale);
  ctx.scale(scale,scale);
  ctx.fillStyle='#0f3460';ctx.fillRect(0,0,w,h+headH+footH);
  ctx.save();
  ctx.translate(0,headH);
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  SHOT_PANES.forEach(function(name){
    var pane=map.getPane(name);
    if(!pane)return;
    if(name==='coastPane')shotPaths(ctx,pane,origin);
    else if(name==='markerPane')shotMarkers(ctx,pane,origin);
    else shotImages(ctx,pane,origin);
  });
  shotLegend(ctx,h);
  ctx.restore();
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillStyle='#e0e0e0';ctx.font='bold 12px sans-serif';
  ctx.fillText(shotTitle(),6,headH/2);
  ctx.font='10px sans-serif';
  lines.forEach(function(t,i){ctx.fillText(t,6,headH+h+10+i*13);});
  return cv;
}
/* Safari はタップの直後でないとコピー・共有ができないため、同期的に PNG を作る */
function shotBlob(){
  var bin=atob(makeShot().toDataURL('image/png').split(',')[1]);
  var buf=new Uint8Array(bin.length),i;
  for(i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
  return new Blob([buf],{type:'image/png'});
}
function shotReady(){
  if(isLoading||currentIdx<0||!satFrames[currentIdx]){toast('読み込みが終わってから操作してください');return false;}
  return true;
}
function shotName(){
  var d=satFrames[currentIdx].time;
  return 'weather_'+d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate())+'_'+pad2(d.getHours())+pad2(d.getMinutes())+'.png';
}
window.copyShot=function(){
  if(!shotReady())return;
  if(!navigator.clipboard||!navigator.clipboard.write||!window.ClipboardItem){
    toast('このブラウザは画像のコピーに対応していません');return;
  }
  try{
    navigator.clipboard.write([new ClipboardItem({'image/png':shotBlob()})])
      .then(function(){toast('画像をコピーしました');},function(){toast('コピーできませんでした');});
  }catch(e){toast('画像を作れませんでした');}
};
function shotDownload(blob,name){
  var url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(url);},60000);
  toast('保存しました');
}
/* スマホは共有シート（写真に保存など）、PCはダウンロード。タップ直後に呼ぶこと */
function shotStore(blob,name){
  var file=window.File?new File([blob],name,{type:blob.type}):null;
  if(file&&window.matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
    navigator.share({files:[file]}).catch(function(e){
      if(e.name!=='AbortError')shotDownload(blob,name);
    });
    return;
  }
  shotDownload(blob,name);
}
window.saveShot=function(){
  if(!shotReady())return;
  var blob,name=shotName();
  try{blob=shotBlob();}catch(e){toast('画像を作れませんでした');return;}
  shotStore(blob,name);
};

/* ── 動画の保存 ── */
/* 1) 各コマを表示して画像にする → 2) その画像を再生速度どおりに描きながら録画する */
var VIDEO_PIXELS=1200000;  /* 1コマの上限画素数（iPhoneのメモリ対策） */
function videoType(){
  var list=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'],i;
  for(i=0;i<list.length;i++)if(MediaRecorder.isTypeSupported(list[i]))return list[i];
  return '';
}
function vidMsg(t){document.getElementById('vidMsg').textContent=t;}
/* 条件が整うまで待つ（最長8秒で打ち切り） */
function vidWait(v,cond,next){
  var t0=Date.now();
  setTimeout(function check(){
    if(vid!==v)return;
    if(cond()||Date.now()-t0>8000){next();return;}
    setTimeout(check,100);
  },150);
}
function vidFrameReady(){
  var sl=satLayers[currentIdx],rl=prevRadarIdx>=0?radarLayers[prevRadarIdx]:null;
  if(sl&&sl.isLoading())return false;
  if(rl&&rl.isLoading())return false;
  if(amedasOn&&map.getZoom()>=6&&amedasDoneJst!==fmtJst(satFrames[currentIdx].time))return false;
  return true;
}
function vidCapture(v,i){
  if(vid!==v)return;
  if(i>=satFrames.length){vidRecord(v);return;}
  vidMsg('コマを準備中 '+(i+1)+'/'+satFrames.length);
  showFrame(i);
  vidWait(v,vidFrameReady,function(){
    try{v.frames.push(makeShot(VIDEO_PIXELS));}
    catch(e){closeVideo();toast('画像を作れませんでした');return;}
    vidCapture(v,i+1);
  });
}
function vidRecord(v){
  var cv=document.createElement('canvas'),ctx=cv.getContext('2d');
  /* H.264 は縦横が偶数である必要がある */
  cv.width=v.frames[0].width-v.frames[0].width%2;
  cv.height=v.frames[0].height-v.frames[0].height%2;
  ctx.drawImage(v.frames[0],0,0);
  document.getElementById('vidView').appendChild(cv);
  var chunks=[],type=videoType();
  try{
    v.rec=new MediaRecorder(cv.captureStream(30),type?{mimeType:type,videoBitsPerSecond:6000000}:{});
  }catch(e){closeVideo();toast('録画を始められませんでした');return;}
  v.rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
  v.rec.onstop=function(){
    if(vid!==v)return;
    var mime=(v.rec.mimeType||type||'video/webm').split(';')[0];
    vidDone(v,new Blob(chunks,{type:mime}));
  };
  /* どのコマも画面の再生速度と同じ長さ（画面のように最後で1秒止めると、短い動画では約4分の1が静止画になる） */
  var ends=[],total=0,i;
  for(i=0;i<v.frames.length;i++){total+=SPEEDS[speedIdx];ends.push(total);}
  vidMsg('録画中（約'+Math.ceil(total/1000)+'秒）');
  v.rec.start();
  var t0=Date.now();
  v.timer=setInterval(function(){
    var t=Date.now()-t0,k=0;
    while(k<ends.length-1&&t>=ends[k])k++;
    ctx.drawImage(v.frames[k],0,0);  /* 同じ絵でも描き直さないと録画されない */
    if(t>=total){clearInterval(v.timer);v.rec.stop();}
  },33);
}
function vidDone(v,blob){
  vidFree(v);
  if(!blob.size){closeVideo();toast('動画を作れませんでした');return;}
  v.blob=blob;
  v.name=v.base+(blob.type.indexOf('mp4')>=0?'.mp4':'.webm');
  var view=document.getElementById('vidView');
  view.textContent='';
  var el=document.createElement('video');
  el.muted=true;el.loop=true;el.autoplay=true;el.controls=true;
  el.setAttribute('playsinline','');
  v.url=URL.createObjectURL(blob);el.src=v.url;
  view.appendChild(el);
  vidMsg('動画ができました。「保存」を押してください');
  document.getElementById('vidSave').style.display='';
  document.getElementById('vidClose').textContent='閉じる';
}
function vidFree(v){
  v.frames.forEach(function(c){c.width=0;c.height=0;});
  v.frames=[];
}
window.saveVideo=function(){
  if(vid||!shotReady())return;
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){
    toast('このブラウザは動画の作成に対応していません');return;
  }
  var v={frames:[],idx:currentIdx,playing:playing,base:shotName().replace('.png','')};
  vid=v;
  pause();
  document.getElementById('vidView').textContent='';
  document.getElementById('vidSave').style.display='none';
  document.getElementById('vidClose').textContent='中止';
  document.getElementById('vidBox').style.display='flex';
  vidCapture(v,0);
};
window.storeVideo=function(){if(vid&&vid.blob)shotStore(vid.blob,vid.name);};
window.closeVideo=function(){
  var v=vid;
  if(!v)return;
  vid=null;
  clearInterval(v.timer);
  if(v.rec&&v.rec.state!=='inactive')v.rec.stop();
  vidFree(v);
  document.getElementById('vidView').textContent='';
  document.getElementById('vidBox').style.display='none';
  if(v.url){var u=v.url;setTimeout(function(){URL.revokeObjectURL(u);},60000);}
  showFrame(v.idx);
  if(v.playing)play();
};
/* 作成中に画面が裏に回るとタイマーが間引かれて動画が崩れるため中止する */
document.addEventListener('visibilitychange',function(){
  if(document.hidden&&vid&&!vid.blob){closeVideo();toast('動画の作成を中止しました');}
});

/* ── 初期化: 前回の表示状態を復元 ── */
(function(){
  var s=loadState();
  if(s){
    /* area/band を UI に反映（rebuild なし） */
    if(s.area)setArea(s.area,true);
    if(s.band){
      currentBand=s.band;
      ['ETC','B13','B03','B08'].forEach(function(x){
        document.getElementById('b'+x).className=x===s.band?'active':'';
      });
    }
    /* 前回の位置・ズームを復元 */
    if(s.lat!=null&&s.zoom!=null)map.setView([s.lat,s.lng],s.zoom);
  }
  buildFrames(true);  /* 常に現在のビューを維持して構築 */
  /* 台湾レーダー: 既定OFF（前回ユーザーがONにした場合だけON）／台湾観測: 既定ON（前回OFFにした場合だけOFF） */
  if(twRadarSavedOn())twSet(true);
  if(twDefaultOn(TW_OBS_KEY))twObsSet(true);
  updateAutoUI();
  scheduleAuto();
  /* アメダスデフォルトON: ボタンをアクティブに */
  document.getElementById('amedasBtn').className='active';

  /* ── opacity安全網: 2秒ごとに現フレームのopacityが0になっていたら修正 ── */
  setInterval(function(){
    if(!isLoading && currentIdx>=0) reapplyOpacity();
  }, 2000);
})();

})();
</script>
</body>
</html>`;
