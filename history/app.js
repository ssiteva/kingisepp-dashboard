'use strict';
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2});
const colors=['','#b65508','#517e60','#602c03'],km=[0,2.71,5.37,7.17],cost=[0,6.86,15.77,22.28],annual=[0,452,774,929];
const names=['Историко-краеведческий музей','Летний сад / крепость Ям','Екатерининский собор','Манеж','Библиотека · Карла Маркса, 4а','Городской дом культуры','Ратуша','Центральная библиотека','Водонапорная башня','Вид на Лугу · Летний сад','Парк Романовка','«Литературный дом»','Смотровая у башни'];
const types=['История города','История и прогулка','Внешний осмотр','Историческая остановка','Культурная программа','Фестиваль и мастерские','Внешний осмотр','Культурная программа','Внешний осмотр','Видовая остановка','Историческая прогулка','Культурная программа','Видовая остановка'];
const descriptions=[
'Действующий музей на проспекте Карла Маркса, 1 — отправная точка исторического маршрута. Краеведческая программа использует существующее учреждение.',
'Крепость Ям и Летний сад — историческая прогулка в музейном ядре. Новая фестивальная сцена на территории городища не предполагается.',
'Архитектурная остановка рядом с музеем. Маршрут предусматривает внешний осмотр; занятия внутри храма не заложены.',
'Исторический объект связывает музейное ядро с городскими улицами. Доступ внутрь здания отдельно не подтверждён.',
'Действующие библиотеки на проспекте Карла Маркса, 4а — площадка краеведческих занятий, мастерских и работы с локальными историями.',
'ДК на проспекте Карла Маркса, 40 — партнёр пилотного фестиваля «Кингисепп. Фосфорные огни». Основная программа — в зале, небольшая уличная часть — после согласования. Мастерские и молодёжные события требуют общего расписания.',
'Внешний осмотр Ратуши на связи исторического ядра с культурными учреждениями. Перепрофилирование занятых помещений не предлагается.',
'Развитие существующей библиотеки и Петровского центра: архивные истории, выставки и краеведческие занятия. Новый исторический центр с нуля не создаётся.',
'Башня включена как объект внешнего осмотра. Подъём и доступ внутрь не подтверждены; обзорная остановка рядом показана отдельно под № 13.',
'Существующая обзорная точка на севере Летнего сада. В старом сравнении четырёх мест ObjectNat здесь получено 6,39 га модельно видимой воды. Фактический вид и безопасность нужно проверить на месте.',
'Тихая историческая прогулка с переходом по существующему мосту через Лугу. Парк «ХимЛэнд» относится к семейному направлению и не включён в экономику этого маршрута.',
'Библиотека на Крикковском шоссе, 6а завершает районную ветвь. Регулярная программа зависит от согласованной загрузки и возможностей учреждения.',
'Наземная обзорная остановка рядом с водонапорной башней, добавленная в презентации. Не предполагает подъёма на башню. Место и подходы требуют проверки на местности.'
];
let stage=3,band=2,selected=null,hits=[],reach=[];
let layers={cover:true,buildings:true,green:true,furniture:false,visibility:false};
const labels={cover:'Пешая доступность',buildings:'Существующие здания',green:'Парки и озеленение',furniture:'Благоустройство · 68 знаков',visibility:'Видимость · радиус 200 м'};
const activeIndices=(s=stage)=>D.stages.map((v,i)=>v<=s?i:-1).filter(i=>i>=0);
function coverage(s,m=band){const ids=activeIndices(s);return D.homes.map((p,i)=>ids.some(j=>D.bands[j][i]<=m));}
function count(s,m=band){return coverage(s,m).filter(Boolean).length;}
function objectCount(i){return D.bands[i].filter(v=>v<=band).length;}
const ll=p=>[p[1],p[0]],map=L.map('map',{crs:L.CRS.Simple,minZoom:-4,maxZoom:2,zoomSnap:.05,zoomDelta:.45,zoomAnimation:false,fadeAnimation:false,attributionControl:false});
const canvas=L.DomUtil.create('canvas','',map.getPanes().overlayPane);canvas.style.pointerEvents='none';
function home(){map.fitBounds([[-1130,-780],[680,1230]],{padding:[35,35],animate:false});}
function nearest(p){let best=Infinity,index=0;D.routes.forEach((a,j)=>a.forEach(q=>{const d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<best){best=d;index=j;}}));return index;}
const furnitureStages=D.furniture.map(p=>1+Math.floor(nearest(p)/2));
function draw(){
 const size=map.getSize(),s=2**map.getZoom(),origin=map.latLngToContainerPoint([0,0]),ratio=Math.min(2,window.devicePixelRatio||1);hits=[];
 L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([0,0]));canvas.width=size.x*ratio;canvas.height=size.y*ratio;canvas.style.width=size.x+'px';canvas.style.height=size.y+'px';
 const c=canvas.getContext('2d');c.scale(ratio,ratio);const X=p=>origin.x+s*p[0],Y=p=>origin.y-s*p[1];
 function path(a,fill,stroke,width=1){if(!a.length)return;c.beginPath();a.forEach((p,i)=>i?c.lineTo(X(p),Y(p)):c.moveTo(X(p),Y(p)));if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke();}}
 function dot(x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();}}
 if(layers.green)D.green.forEach(a=>path(a,'#ecf0e9'));
 D.water.forEach(a=>path(a,'#9bafc2'));
 D.roads.forEach(a=>path(a,null,'#d7dcdf',Math.max(.6,s*2)));
 if(layers.buildings)D.buildings.forEach(a=>path(a,'#c0c7d0'));
 if(layers.visibility)D.visibility.forEach(p=>dot(X(p),Y(p),Math.min(4,1.5+s),p[2]<40?'#99452e80':p[2]<70?'#dfa96080':'#47886180'));
 if(layers.cover)D.homes.forEach((p,i)=>{if(!reach[i])return;const fill='#ca8752';if(D.polys[i])path(D.polys[i],fill,'#ffffff90',.4);if(!D.polys[i]||s<.28)dot(X(p),Y(p),Math.min(3,1.8+s),fill);});
 for(let pass=0;pass<2;pass++)D.routes.slice(0,stage*2).forEach((a,i)=>path(a,null,pass?colors[1+(i>>1)]:'#fff',pass?3:6));
 if(layers.furniture)D.furniture.forEach((p,i)=>{if(furnitureStages[i]<=stage)dot(X(p),Y(p),4.3,['#b65508','#1f2748','#7d7190','#517e60'][p[2]],'#fff');});
 D.sites.forEach((p,i)=>{
  if(D.stages[i]>stage)return;let x=X(p),y=Y(p);if(i===12)x-=10;if(i===8)x+=9;if(i===3)y-=8;if(i===0)x-=5;if(i===2)y+=6;
  if(selected===i)dot(x,y,17,'#ffffffd9',colors[D.stages[i]]);
  dot(x,y,11.5,colors[D.stages[i]],'#fff');c.fillStyle='#fff';c.font='600 11px Segoe UI';c.textAlign='center';c.fillText(i+1,x,y+4);hits.push([x,y,i]);
 });
 // Place labels support orientation without competing with the route markers.
 c.save();c.fillStyle='#677e92';c.font='italic 13px Segoe UI';c.textAlign='center';c.fillText('Луга',X([-900,-360]),Y([-900,-360]));c.restore();
 const metres=[20,50,100,200,500,1000,2000].find(v=>v*s>=45)||2000;$('scale').style.width=metres*s+'px';$('scale').textContent=metres+' м';
}
map.on('moveend zoomend resize',draw);
const hit=e=>hits.slice().reverse().find(([x,y])=>Math.hypot(e.containerPoint.x-x,e.containerPoint.y-y)<15);
map.on('click',e=>{const found=hit(e);if(found)select(found[2],false);});
map.on('mousemove',e=>{const found=hit(e);$('map').style.cursor=found?'pointer':'';$('map').title=found?names[found[2]]:'';});
function select(i,pan=true){selected=i;if(D.stages[i]>stage){stage=D.stages[i];update();}else{renderStops();renderDetail();draw();}if(pan)map.panTo(ll(D.sites[i]),{animate:false});}
function renderStops(){
 $('stops').innerHTML=names.map((name,i)=>'<button class="stop '+(i===selected?'active ':'')+(D.stages[i]>stage?'future':'')+'" style="--c:'+colors[D.stages[i]]+'" data-stop="'+i+'" aria-pressed="'+(i===selected)+'"><span class="number">'+(i+1)+'</span><span>'+name+'<span class="type">'+types[i]+(D.stages[i]>stage?' · этап '+D.stages[i]:'')+'</span></span></button>').join('');
 $('stops').querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>select(+b.dataset.stop));
}
function renderDetail(){
 const ids=activeIndices(),i=selected;
 if(i===null){$('detail').innerHTML='<div><div class="eyebrow">Выбранный горизонт · '+stage*5+' лет</div><h3>'+ids.length+' остановок, '+fmt(km[stage])+' км связей</h3><p>Выберите остановку, чтобы увидеть её роль и индивидуальную доступность. Маркеры соответствуют нумерации презентации.</p></div><div><div class="eyebrow">Доступ к любой остановке</div><div class="metric">'+fmt(reach.filter(Boolean).length)+' зданий</div><p>За '+(band+1)*5+' минут пешком. Здания учтены один раз.</p></div><div><div class="eyebrow">Добавлено на этапе</div><div class="metric">+'+fmt(count(stage)-count(stage-1))+'</div><p>Жилых зданий сверх предыдущей пятилетки в той же модели.</p></div>';return;}
 $('detail').innerHTML='<div><div class="eyebrow">Остановка '+(i+1)+' · '+((D.stages[i]-1)*5+1)+'–'+(D.stages[i]*5)+' годы</div><h3>'+names[i]+'</h3><p>'+descriptions[i]+'</p></div><div><div class="eyebrow">Индивидуальный охват</div><div class="metric">'+fmt(objectCount(i))+' зданий</div><p>За '+(band+1)*5+' минут до этой остановки. Не складывается с охватом соседних мест.</p></div><div><div class="eyebrow">Привязка к пешеходной сети</div><div class="metric">'+D.offsets[i]+' м</div><p>Прямой подход к узлу графа по модели коллеги.</p></div>';
}
function update(){
 reach=coverage(stage);$('timeline').innerHTML=[1,2,3].map(i=>'<button class="'+(i===stage?'on':'')+'" style="--c:'+colors[i]+'" data-stage="'+i+'" aria-pressed="'+(i===stage)+'"><b>'+i*5+' лет</b><small>'+((i-1)*5+1)+'–'+i*5+' годы</small></button>').join('');
 $('timeline').querySelectorAll('button').forEach(b=>b.onclick=()=>{stage=+b.dataset.stage;if(selected!==null&&D.stages[selected]>stage)selected=null;update();});
 $('minutes').innerHTML=[0,1,2].map(i=>'<button class="'+(i===band?'on':'')+'" data-band="'+i+'" aria-pressed="'+(i===band)+'">'+(i+1)*5+' мин</button>').join('');
 $('minutes').querySelectorAll('button').forEach(b=>b.onclick=()=>{band=+b.dataset.band;update();});
 $('kLength').textContent=fmt(km[stage]);$('kLengthNote').textContent='Накопительно · '+stage*5+' лет';$('kStops').textContent=activeIndices().length;$('kCost').textContent=fmt(cost[stage]);$('kReach').textContent=fmt(reach.filter(Boolean).length);$('kReachNote').textContent='Жилых зданий · '+(band+1)*5+' мин до остановки';
 $('stageLabel').textContent=(stage===3?'Полный маршрут':'Этап '+stage)+' · '+stage*5+' лет';$('stopCount').textContent=activeIndices().length+' из 13';$('annual').textContent=fmt(annual[stage]);
 const counts=[1,2,3].map(i=>count(i)),max=Math.max(...counts,1);$('coverageSubtitle').textContent='Уникальные жилые здания в пределах '+(band+1)*5+' минут пешком';
 $('coverageChart').innerHTML=counts.map((v,i)=>{let prev=i?counts[i-1]:0;return '<div class="bar-row" style="opacity:'+(i+1>stage?.35:1)+'"><span>'+(i+1)*5+' лет</span><div class="bar-track" title="Всего '+v+', добавлено '+(v-prev)+'"><span style="background:#c9d2cc;width:'+prev/max*100+'%"></span><span style="background:'+colors[i+1]+';width:'+(v-prev)/max*100+'%"></span></div><strong>'+fmt(v)+' <small>+'+fmt(v-prev)+'</small></strong></div>';}).join('');
 $('phases').innerHTML=[1,2,3].map(i=>'<div style="--c:'+colors[i]+'" class="'+(i>stage?'future':'')+'"><small>'+((i-1)*5+1)+'–'+i*5+' годы</small><b>+'+fmt([0,2.71,2.66,1.80][i])+' км</b><small>'+[0,'≈ 41 мин','≈ 40 мин','Две ветви'][i]+'</small></div>').join('');
 renderStops();renderDetail();draw();
}
for(const [k,v] of Object.entries(labels)){$('layers').insertAdjacentHTML('beforeend','<label><input id="layer-'+k+'" type="checkbox" '+(layers[k]?'checked':'')+'>'+v+'</label>');$('layer-'+k).onchange=e=>{layers[k]=e.target.checked;if(k==='visibility'&&layers[k]){layers.cover=false;$('layer-cover').checked=false;}if(k==='cover'&&layers[k]){layers.visibility=false;$('layer-visibility').checked=false;}draw();};}
$('home').onclick=home;
$('fullscreen').onclick=()=>{const el=document.querySelector('.map-field');if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});};if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
document.addEventListener('fullscreenchange',()=>{map.invalidateSize();home();});
$('export').onclick=()=>{
 const rows=[['Остановка','Название','Этап, годы','Охват жилых зданий за '+(band+1)*5+' мин','Подход к узлу, м']];
 activeIndices().forEach(i=>rows.push([i+1,names[i],((D.stages[i]-1)*5+1)+'–'+D.stages[i]*5,objectCount(i),D.offsets[i]]));
 rows.push([],['Горизонт, лет',stage*5],['Маршрут, км',fmt(km[stage])],['Расходы накопительно, млн рублей 2026',fmt(cost[stage])],['Уникальный охват жилых зданий',reach.filter(Boolean).length],['Метод','Объединение классов пешего времени из Kingisepp.html; индивидуальные охваты не суммировать']);
 const blob=new Blob(['\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Kingisepp_history_'+stage*5+'years_'+(band+1)*5+'min.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
home();update();new ResizeObserver(()=>{map.invalidateSize();}).observe($('map'));
