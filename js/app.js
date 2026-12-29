import {current,archive,players,dragonVersion,refreshMs} from './config.js';
import {stats,closed,compare,instant} from './core.js';
import {load} from './io.js';
import {paint} from './landscape.js';
import {names,sample} from './demo.js';

const $=selector=>document.querySelector(selector);
const historyPage=document.body.dataset.page==='archive';
const editions=closed([...archive,current]);
const demo=new URLSearchParams(location.search).has('demo');
let selected=historyPage?'global':current.id;
let data=[], generation=0;
const fmt=(n,d=0)=>n==null?'N/D':typeof n==='string'?n:n.toLocaleString('es-ES',{maximumFractionDigits:d});
function element(tag,text,cls='') {
  const node=document.createElement(tag);
  node.textContent=text;
  node.className=cls;
  return node;
}
function metric(label,value) {
  const node=element('div',label,'metric');
  node.append(element('strong',value));
  return node;
}
function theme(light) {
  document.documentElement.classList.toggle('light',light);
  $('#theme').textContent=light?'☾':'☀';
  try {localStorage.setItem('condal-theme',light?'light':'dark');} catch {}
}
let light=false;
try {light=localStorage.getItem('condal-theme')==='light';} catch {}
theme(light);
$('#theme').onclick=()=>theme(!document.documentElement.classList.contains('light'));
for(const a of document.links) {
  if(demo) a.search='?demo';
  if(a.href.includes(historyPage?'archive.html':'index.html')) a.setAttribute('aria-current','page');
}
paint($('canvas'));
$('h1').textContent=historyPage?'Histórico global':'SoloQ Challenge III';
$('#subtitle').textContent=historyPage?'Resultados y récords de ediciones cerradas':'7 – 31 de enero de 2027 · Hora peninsular española';
function clock() {
  const now=Date.now();
  $('#season').textContent=historyPage?'CONDAL ESPORTS  /  ARCHIVO':
    'TEMPORADA 2027  /  '+(current.status==='closed'?'FINALIZADO':now<instant(current.start)?'PRÓXIMAMENTE':
    now<instant(current.endExclusive)?'EN CURSO':'CIERRE EN REVISIÓN');
}
clock();
setInterval(clock,1000);
$('#demo').textContent=demo?'Salir de la demo':'Ver demostración';
$('#demo').onclick=()=>location.search=demo?'':'?demo';
function profile(p) {
  const s=p.stats;
  const coverage=k=>s.coverage[k]===s.games?'':' ('+s.coverage[k]+'/'+s.games+')';
  $('#name').textContent=p.name;
  $('#profile').replaceChildren(
    metric('Victorias / derrotas',s.wins+' / '+s.losses),
    metric('KDA'+coverage('kda'),fmt(s.kda,2)),
    metric('Daño/min'+coverage('damage'),fmt(s.dpm,1)),
    metric('CS/min'+coverage('cs'),fmt(s.csm,2)),
    metric('Visión/partida'+coverage('vision'),fmt(s.avgVision,1)),
    metric('Racha ganadora',s.records.length?s.records[0].best+' · '+s.records.map(r=>r.edition.toUpperCase()).join(', '):s.hasStreakData?'0':'N/D'));
  $('dialog').showModal();
}
const dragon=new Map([[103,'Ahri'],[51,'Caitlyn'],[875,'Sett'],[145,'Kaisa'],[99,'Lux'],[238,'Zed']]);
async function catalog() {
  try {
    const response=await fetch('https://ddragon.leagueoflegends.com/cdn/'+dragonVersion+'/data/es_ES/champion.json');
    for(const c of Object.values((await response.json()).data)) dragon.set(+c.key,c.id);
    if(data.length) draw();
  } catch { /* Las iniciales mantienen la tabla legible sin CDN. */ }
}
function avatar(p) {
  const icon=element('span',p.name[0],'avatar');
  icon.setAttribute('aria-hidden','true');
  const champion=dragon.get(p.main);
  if(champion) {
    const img=new Image();
    img.alt='';
    img.onload=()=>icon.replaceChildren(img);
    img.src='https://ddragon.leagueoflegends.com/cdn/'+dragonVersion+'/img/champion/'+champion+'.png';
  }
  return icon;
}
function draw() {
  const global=selected==='global';
  const games=data.flatMap(d=>d.games);
  const overall=stats(games);
  const ids=new Set(data.flatMap(d=>d.edition.accounts.map(a=>a.playerId)));
  const list=[...ids].map(id=>{
    const matches=games.filter(g=>g.player===id);
    const ranks=data.map(d=>d.ranks.get(id)).filter(Boolean).sort(compare);
    const counts=Object.groupBy(matches.filter(g=>g.champion),g=>g.champion);
    const main=Number(Object.keys(counts).sort((a,b)=>counts[b].length-counts[a].length)[0]);
    return {name:(demo?names:players)[id],rank:ranks[0],stats:stats(matches),main};
  });
  const sort=$('#sort').value;
  list.sort((a,b)=>sort!=='rank'?(b.stats[sort]??-1)-(a.stats[sort]??-1):
    a.rank&&b.rank?compare(a.rank,b.rank):Number(!!b.rank)-Number(!!a.rank));
  $('#heading').textContent=global?'Trayectoria':'Clasificación';
  $('#sort').disabled=!list.length;
  $('#summary').replaceChildren(metric('Jugadores',list.length||'—'),metric('Participaciones',data.length?fmt(games.length):'—'),
    metric('Victorias',games.length?fmt(overall.wins):'—'),metric('Winrate',games.length?fmt(overall.wr,1)+' %':'—'));
  const root=$('#results');
  root.replaceChildren();
  if(!list.length) {
    const empty=element('div','','empty');
    empty.append(element('h2',historyPage?'Resultados pendientes':'Participantes pendientes de confirmar'),
      element('p',historyPage?'Las ediciones se mostrarán al cargar sus archivos definitivos.':
      'Cada jugador compite con una sola cuenta. Cuentan las partidas iniciadas antes del 1 de febrero, aunque terminen después.'));
    root.append(empty);
    return;
  }
  const table=element('table',''),head=table.createTHead().insertRow();
  for(const label of [sort==='rank'?'#':'','Jugador',global?'Mejor cierre':'Rango','V / D','Winrate','KDA','Daño/min'])
    head.append(element('th',label));
  const body=table.createTBody();
  let place=0;
  list.forEach((p,i)=>{
    const row=body.insertRow(),s=p.stats;
    if(p.rank && (!i||compare(list[i-1].rank,p.rank))) place=i+1;
    row.insertCell().textContent=sort==='rank'&&p.rank?place:'—';
    const button=element('button',p.name,'person');
    button.prepend(avatar(p));
    button.onclick=()=>profile(p);
    row.insertCell().append(button);
    row.insertCell().textContent=p.rank?p.rank.label+(global?' · '+p.rank.edition.toUpperCase():''):'N/D';
    row.insertCell().textContent=s.wins+' / '+s.losses;
    const wr=row.insertCell();
    wr.textContent=s.games?fmt(s.wr,1)+' %':'N/D';
    if(s.games) wr.className=s.wr>=50?'up':'down';
    row.insertCell().textContent=fmt(s.kda,2)+(s.coverage.kda<s.games?' *':'');
    row.insertCell().textContent=fmt(s.dpm)+(s.coverage.damage<s.games?' *':'');
  });
  root.append(table);
  if(list.some(p=>p.stats.coverage.kda<p.stats.games || p.stats.coverage.damage<p.stats.games))
    root.append(element('p','* Cobertura parcial. Consulta la ficha de jugador.'));
}

async function refresh(reset=false) {
  const token=++generation;
  if(reset) {data=[];draw();}
  const scope=historyPage?editions.filter(e=>selected==='global'||selected===e.id):[current];
  const status=$('#status');
  status.textContent='Consultando datos…';
  const results=await Promise.allSettled(scope.map(e=>demo?sample(e):e.matches?load(e,players):null));
  if(token!==generation) return;
  const missing=scope.filter((e,i)=>!results[i].value);
  const next=results.flatMap(r=>r.value?[r.value]:[]);
  if(next.length===scope.length || !data.length) data=next;
  const issues=data.reduce((n,d)=>n+d.issues.length,0);
  status.className=demo||missing.length||issues?'warn':'';
  status.textContent=demo?'Demostración · Datos ficticios, sin efecto en la competición':
    [missing.length?'Sin datos actualizados de '+missing.map(e=>e.name).join(', ')+(data.length?' · Cobertura parcial o datos anteriores':''):
      'Última descarga '+new Date().toLocaleTimeString('es-ES'),
      issues?issues+' filas excluidas':'',data.some(d=>d.rankError)?'Rangos no disponibles':''].filter(Boolean).join(' · ');
  draw();
}
if(historyPage) {
  for(const e of [{id:'global',name:'Global'},...editions]) {
    const btn=element('button',e.name);
    btn.setAttribute('aria-pressed',String(selected===e.id));
    btn.onclick=()=>{
      selected=e.id;
      for(const b of $('#tabs').children) b.setAttribute('aria-pressed',String(b===btn));
      refresh(true);
    };
    $('#tabs').append(btn);
  }
} else {
  const btn=element('button','↻ Actualizar');
  btn.onclick=()=>refresh();
  $('#tabs').append(btn);
  if(!demo) setInterval(()=>{if(!document.hidden) refresh();},refreshMs);
}
$('#sort').onchange=draw;
refresh(true);
if(demo||current.matches||editions.some(e=>e.matches)) catalog();
