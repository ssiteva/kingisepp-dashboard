const qs=(s)=>document.querySelector(s), qsa=(s)=>[...document.querySelectorAll(s)];
const menu=qs('.menu');menu.addEventListener('click',()=>{let on=menu.getAttribute('aria-expanded')!=='true'; menu.setAttribute('aria-expanded',on);qs('nav').classList.toggle('open',on)});qsa('nav a').forEach(a=>a.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');qs('nav').classList.remove('open')}));
let stage=15,zoom=1;
const state={
0:['overview-before.webp','До · сейчас','Исходная карта: существующие здания, улицы и река, без планируемых объектов.'],
5:['overview-5.webp','Первые 5 лет','Явно обозначенные цветом первого этапа проектные объекты. История — пилот и безопасные связи; молодёжь — ДК; семья — первоочередные объекты.'],
10:['overview-10.webp','6–10 лет','Явно обозначенные цветами первых двух пятилеток объекты: связи и арт-кластер, первая волна реновации.'],
15:['overview-after.webp','После · 11–15 лет','Полная сводная карта из проектной презентации, включая все направления и пятилетки.']};
function setZoom(v){zoom=Math.min(3,Math.max(1,v));qs('#overview').style.width=(zoom*100)+'%'}
function setStage(v){stage=v;qsa('[data-stage]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.stage===v)));const s=state[v];qs('#overview').src='assets/'+s[0];qs('#overview').alt=s[1];qs('#stageTitle').textContent=s[1];qs('#stageText').textContent=s[2];setZoom(1)}
qsa('[data-stage]').forEach(x=>x.addEventListener('click',()=>setStage(+x.dataset.stage)));qs('#plus').addEventListener('click',()=>setZoom(zoom+.5));qs('#minus').addEventListener('click',()=>setZoom(zoom-.5));qs('#reset').addEventListener('click',()=>setZoom(1));qs('#compare').addEventListener('click',()=>{const show=qs('#comparison').hidden;qs('#comparison').hidden=!show;qs('#compare').setAttribute('aria-pressed',show);if(show)qs('#comparison').scrollIntoView({behavior:'smooth',block:'nearest'})});
