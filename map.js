(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('commonMap');
  if (!root || !window.L) return;
  const colors = {history:'#b65508',youth:'#1f2748',family:'#2f5b43'};
  const names = {history:'История',youth:'Молодёжь',family:'Семья'};
  const stages = {0:'До / сейчас',5:'Первые 5 лет',10:'6–10 лет',15:'После · 11–15 лет'};
  const phaseInfo = {
    0:'Исходные объекты трёх направлений, без проектных предложений.',
    5:'Первые пять лет: 7 остановок исторического маршрута, молодёжный центр и ХимЛэнд.',
    10:'Две пятилетки: 11 остановок маршрута, развитие молодёжного центра в Арт-Квартал.',
    15:'Полный сценарий: 13 остановок исторического маршрута и все проектные геоданные. Объекты без заданной пятилетки отмечены знаком «?».'
  };
  let stage=15, comparison=false, linking=false, data, primary, before;
  const toggles = [...root.querySelectorAll('[data-direction]')];
  const phaseButtons = [...root.querySelectorAll('[data-stage]')];
  const ll = p => [p[1],p[0]];
  const lines = a => a.map(x=>x.map(ll));
  const polys = a => a.map(x=>[x.map(ll)]);
  const bounds = L.latLngBounds([[-1900,-1330],[2110,1800]]);
  const label = (f,s) => {
    if(f.existing && !(f.phase>0 && f.phase<=s)) return 'Существующий объект';
    if(f.phase==null) return 'Проект · пятилетка не задана';
    return 'Проект · '+stages[f.phase];
  };
  const enabled = f => toggles.some(input=> input.checked && input.dataset.direction===f.direction);
  const visible = (f,s) => enabled(f) && (f.existing || (f.phase==null?s===15:f.phase<=s));
  const project = (f,s) => !(f.existing && !(f.phase>0 && f.phase<=s));
  const dash = (f,s) => !project(f,s)?null:({5:null,10:'7 5',15:'12 5 3 5'})[f.phase] || (f.phase==null?'3 7':null);
  function popup(f,s) {
    const box=document.createElement('div');box.className='map-popup';
    const title=document.createElement('strong');title.textContent=f.title;
    const sub=document.createElement('span');sub.textContent=names[f.direction]+' · '+label(f,s);
    const description=document.createElement('p');
    if(f.role==='stop' && !project(f,s)) description.textContent='Существующая историческая остановка; включение в проектный маршрут — '+stages[f.phase]+'.';
    else if(f.role==='dk') description.textContent=f.detail+' '+(s>=15?'Третья пятилетка: расширение программы межрегиональных событий.':s>=10?'Вторая пятилетка: Арт-Квартал с творческими резиденциями, галереей и мастерскими.':'Первая пятилетка: молодёжный центр в ДК.');
    else description.textContent=f.detail;
    box.append(title,sub,description);
    return box;
  }
  function showDetail(f,s) {
    $('mapDetails').replaceChildren(popup(f,s));
  }
  function resetDetail() {
    $('mapDetails').textContent='Нажмите на объект, линию или территорию на карте, чтобы увидеть его роль и этап. Для близко расположенных объектов используйте список.';
  }
  function marker(f,s,context) {
    const filled=project(f,s), text=filled?(f.phase==null?'?':String(f.phase/5)):'';
    const icon=L.divIcon({
      className:'map-pin-shell',
      html:'<span class="map-pin '+(filled?'is-project':'is-existing')+'" style="--pin:'+colors[f.direction]+'">'+text+'</span>',
      iconSize:filled?[27,27]:[22,22], iconAnchor:filled?[13.5,13.5]:[11,11]
    });
    return L.marker(ll(f.coordinates),{icon,title:f.title+' · '+label(f,s),alt:f.title,keyboard:true,zIndexOffset:filled?200:0});
  }
  const geom = (f,s,context) => {
    if(f.geometry==='Point') return marker(f,s,context);
    const options={color:colors[f.direction],opacity: f.role==='general'?.5:.95,weight:f.geometry==='Polygon'?2:f.role==='general'?3:4,fillColor:colors[f.direction],fillOpacity:.18,dashArray:dash(f,s),className:'interactive-vector',renderer:context.projectsRenderer};
    if(f.geometry==='LineString') return L.polyline(f.coordinates.map(ll),options);
    return L.polygon(f.coordinates.map(r=>r.map(ll)),options);
  };
  function render(context,s) {
    if(!context||!data) return;
    context.map.closePopup();context.layer.clearLayers();context.bindings=new Map();
    const features=data.features.filter(f=>visible(f,s));
    for (const f of features) {
      const o=geom(f,s,context);
      o.bindPopup(()=>popup(f,s),{maxWidth:290,autoPan:true});
      o.on('click',()=>showDetail(f,s));
      o.addTo(context.layer);
      context.bindings.set(f.index,o);
    }
    const selected=root.querySelectorAll('[data-direction]:checked').length;
    const count=features.filter(f=>f.geometry==='Point').length;
    const base=features.filter(f=>!project(f,s)&&f.geometry==='Point').length;
    context.count.textContent=selected?count+' точек · '+base+' существ. · '+(features.length-count)+' линий / зон':'Направления отключены';
  }
  function setup(el,count) {
    const map=L.map(el,{crs:L.CRS.Simple, minZoom:-4.5,maxZoom:2,zoomSnap:.25,zoomDelta:.5,scrollWheelZoom:false,attributionControl:false,preferCanvas:true,zoomControl:true,zoomAnimation:false,fadeAnimation:false});
    map.fitBounds(bounds,{padding:[22,22],animate:false});
    L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
    L.control.attribution({prefix:false,position:'bottomright'}).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>').addTo(map);
    const baseRenderer=L.canvas({padding:.15});
    const options={renderer:baseRenderer,interactive:false,stroke:false};
    L.polygon(polys(data.basemap.green),{...options,fillColor:'#e3ebdf',fillOpacity:1}).addTo(map);
    L.polygon(polys(data.basemap.water),{...options,fillColor:'#aabfd1',fillOpacity:1}).addTo(map);
    L.polyline(lines(data.basemap.roads),{renderer:baseRenderer,interactive:false,color:'#cdd2d3',weight:1.35,opacity:1,smoothFactor:1.2}).addTo(map);
    L.polygon(polys(data.basemap.buildings),{...options,fillColor:'#aeb9c4',fillOpacity:.85}).addTo(map);
    const labelIcon=L.divIcon({className:'map-water-label',html:'Луга',iconSize:[65,14],iconAnchor:[32,7]});
    L.marker([-360,-900],{icon:labelIcon,interactive:false,keyboard:false,zIndexOffset:-500}).addTo(map);
    const layer=L.layerGroup().addTo(map);
    const projectsRenderer=L.canvas({padding:.15});
    const ctx={map,layer,count,projectsRenderer,bindings:new Map()};
    map.on('moveend zoomend',()=>{
      if(!comparison||linking||!before||!primary)return;
      const other=ctx===primary?before:primary;
      if(other.map.getCenter().equals(map.getCenter(),.001)&&other.map.getZoom()===map.getZoom())return;
      linking=true;other.map.setView(map.getCenter(),map.getZoom(),{animate:false});linking=false;
    });
    return ctx;
  }
  function resetView() {
    if(!primary)return;
    primary.map.fitBounds(bounds,{padding:[22,22],animate:false});
    if(comparison&&before) before.map.setView(primary.map.getCenter(),primary.map.getZoom(),{animate:false});
  }
  function updateList() {
    const select=$('mapObjects');
    select.replaceChildren(new Option('Найти объект на карте…',''));
    const features=data.features.filter(f=>visible(f,stage));
    for(const dir of Object.keys(names)) {
      const group=document.createElement('optgroup');group.label=names[dir];
      features.filter(f=>f.direction===dir).forEach(f=>group.append(new Option(f.title+' · '+label(f,stage),f.index)));
      if(group.children.length)select.append(group);
    }
    select.disabled=!features.length;
  }
  function update() {
    phaseButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stage===stage)));
    $('stageTitle').textContent=stages[stage];$('stageText').textContent=phaseInfo[stage];
    if(!data||!primary)return;
    render(primary,stage);if(comparison&&before)render(before,0);
    resetDetail();updateList();
  }
  function compareMode(on) {
    if(!data||!primary)return;
    comparison=on;
    $('compare').setAttribute('aria-pressed',String(on));
    $('beforeCard').hidden=!on;
    $('mapPair').classList.toggle('is-comparison',on);
    $('compare').textContent=on?'Одна карта':'Сравнить до / после';
    $('compareNote').hidden=!on;
    requestAnimationFrame(()=>{
      if(on&&!before)before=setup($('beforeMap'),$('beforeCount'));
      primary.map.invalidateSize({pan:false});
      if(on){
        before.map.invalidateSize({pan:false});
        before.map.setView(primary.map.getCenter(),primary.map.getZoom(),{animate:false});
      }
      resetView();update();
    });
  }
  $('compare').disabled=true;$('resetMap').disabled=true;
  phaseButtons.forEach(b=>b.addEventListener('click',()=>{stage=+b.dataset.stage;update();}));
  toggles.forEach(i=>i.addEventListener('change',update));
  $('resetMap').onclick=resetView;
  $('compare').onclick=()=>{
    if(!comparison&&stage===0)stage=15;
    compareMode(!comparison);
  };
  $('mapObjects').onchange=e=>{
    if(e.target.value==='')return;
    const i=+e.target.value, f=data.features[i], o=primary.bindings.get(i);
    if(!f||!o)return;
    const center=o.getLatLng?o.getLatLng():o.getBounds().getCenter();
    primary.map.setView(center,Math.max(-.75,primary.map.getZoom()),{animate:false});
    showDetail(f,stage);o.openPopup();
  };
  fetch('assets/common-map-data.json').then(r=>{if(!r.ok)throw Error('map '+r.status);return r.json();}).then(d=>{
    data=d;data.features.forEach((f,i)=>f.index=i);
    primary=setup($('afterMap'),$('afterCount'));
    $('compare').disabled=false;$('resetMap').disabled=false;
    $('mapLoad').hidden=true;update();
    const resize=new ResizeObserver(()=>{primary?.map.invalidateSize({pan:false});if(comparison&&before)before.map.invalidateSize({pan:false});});
    resize.observe($('mapPair'));
  }).catch(e=>{console.error(e);$('mapLoad').textContent='Не удалось загрузить векторные данные. Обновите страницу.';});
})();
