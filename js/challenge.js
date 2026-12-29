import {series,championsOf,highlights} from './highlights.js';
import {installMotion,play,unfold} from './motion.js';
import {usesDifferential} from './score.js';
import {players,dragonVersion,refreshMs,backupIcon,hasLocalIcon} from './config.js';
import {stats} from './core.js';

import {champions} from './catalog.js';
import {countdown} from './timer.js';
import {matchOrder,sections,home,editions,short,demo,dataset,roster,byChampion,official,awards,eventsFor} from './seasons.js?v=3.1.2';
import {historyURL,phase,readHistory,totals,historyPicks,applyHistory} from './history.js?v=3.1.2a';

let aggregate=null,lastRead=0,lastSignature='';
const $=q=>document.querySelector(q);
const params=new URLSearchParams(location.search);
const globalPage=document.body.hasAttribute('data-global');
const current=globalPage?editions.find(e=>e.id==='c3')??home:editions.find(e=>e.id===params.get('sc'))??home;
const useDiff=!globalPage&&usesDifferential(current);
const sc2=!globalPage&&current.id==='c2';
const rankCaption=current.status==='closed'?'Rango final':'Rango actual';
let sets=[],games=[],revision=0,compact=false;
const content=$('#content');
const dialog=$('dialog');
const pct=n=>n==null?'N/D':format(n)+' %';
const code=e=>short(e.id);
const day=g=>new Date(g.time).toLocaleDateString('es-ES',{timeZone:'Europe/Madrid',day:'2-digit',month:'short',year:'numeric'});
const duration=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

const assets=window.condalAssets || {};
const cdn='https://ddragon.leagueoflegends.com/cdn/';

const format=n=>n==null?'N/D':typeof n==='number'?n.toLocaleString('es-ES',{maximumFractionDigits:2}):n;
let errorsLoading=false;
let standings=[], analytics=false;

function el(tag,text='',className=''){
  const node=document.createElement(tag);
  node.textContent=text;
  node.className=className;
  return node;
}
function tick(){
  if(document.hidden)return;
  const {label,parts}=countdown(current);
  const phase=$('#phase'),clock=$('#clock');
  if(phase.textContent!==label)phase.textContent=label;
  if(!parts){if(clock.firstChild)clock.replaceChildren();return;}
  // Conservamos los nodos y el ancho reservado. Solo cambia la cifra necesaria.
  const digits=clock.querySelectorAll('b');
  parts.forEach((value,i)=>{
    const text=String(value).padStart(2,'0');
    if(!digits[i]){
      if(i)clock.append(el('u',':'));
      clock.append(box('',el('b',text),el('span',['d','h','m','s'][i])));
    }else if(digits[i].textContent!==text){
      digits[i].textContent=text;
      if(intense()&&clockVisible&&!dialog.open)
        play(digits[i],[{opacity:.52,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],'shift');
    }
  });
}
let clockVisible=false;

function art(kind,id,caption,backup=null){
  if(id==null || id==='') return el('span',caption.slice(0,2),'fallback');
  const img=new Image();
  const isSplash=kind==='splash';
  img.decoding='async';
  if(!isSplash){img.loading='lazy';img.width=img.height=36;}
  const file=id+(isSplash?'.jpg':'.png');
  const remote=cdn+(isSplash?'img/champion/splash/'+id+'_0.jpg':dragonVersion+'/img/'+kind+'/'+file);
  img.alt=isSplash?'':caption;
  img.title=caption;
  const profileIcon=kind==='profileicon';
  // Los iconos del archivo más recientes se sirven directamente desde Data Dragon.
  const fromCDN=profileIcon&&!assets[file]&&!window.condalAssets&&!hasLocalIcon(id);
  let triedRemote=fromCDN;
  img.onerror=()=>{
    if(!triedRemote && !window.condalAssets){
      triedRemote=true;
      img.src=remote;
    } else if(backup!=null&&backup!==Number(id)){
      img.src=assets[backup+'.png']||'./assets/'+backup+'.png';
      backup=null;
    } else if(isSplash) img.replaceWith(art('champion',id,caption));
    else img.replaceWith(el('span',caption.slice(0,2),'fallback'));
  };
  img.src=fromCDN?remote:assets[file] || './assets/'+file;
  return img;
}
function identity(p,tag='button'){
  const id=el(tag,'','id');
  const fallback=backupIcon(p.id);
  const icon=/^\d+$/.test(String(p.icon))?p.icon:fallback;
  id.append(art('profileicon',icon,p.name,fallback),el('span',p.name));
  if(tag==='button') id.onclick=()=>profile(p);
  return id;
}
function picks(p){
  const group=el('div','','icons');
  for(const champion of p.pool) group.append(art('champion',champion,champion));
  if(!p.pool.length) group.textContent='N/D';
  return group;
}
function signed(value){
  return value==null?'—':(value>0?'+':'')+format(value);
}
function diffBadge(p){
  const tone=p.diff==null?'missing':p.diff>0?'gain':p.diff<0?'loss':'even';
  const badge=el('b',signed(p.diff),'eloDiff '+tone);
  badge.title=p.diff==null?'Puntuación pendiente':'Puntuación · '+signed(p.diff);
  return badge;
}
function podium(people){
  const podium=$('#podium');
  const top=people.filter(p=>p.place!=='—').slice(0,3);
  podium.className=['','one','two','three'][top.length];
  podium.replaceChildren();
  $('#compact').hidden=!top.length;
  for(const p of top){
    const hero=el('button','','hero');
    if(p.pool.length) hero.append(art('splash',p.pool[0],p.pool[0]));
    const copy=el('div','','copy');
    const position=el('div',p.place,'num');
    if(useDiff)position.append(diffBadge(p));
    copy.append(position,el('div',p.name,'nick'),rankLabel(p.rank).toUpperCase());
    hero.append(copy,el('span','','edgeLight'));
    if(current.status==='closed'&&!demo&&Number(p.place)===1)
      hero.append(el('span','✦ Primer puesto · '+code(current),'laurel'));
    hero.onclick=()=>profile(p);
    podium.append(hero);
  }
}
// Los datos de prueba empiezan en Plata. Tras normalizarlos, ambos orígenes comparten escala.
const leagueNames=['Hierro','Bronce','Plata','Oro','Platino','Esmeralda','Diamante','Maestro','Gran Maestro','Aspirante'];
function rankCell(rank){
  if(!rank || !leagueNames[rank.level]) return el('span','Sin rango confirmado','unranked');
  const group=el('span','','league');
  group.dataset.tier=rank.level;
  if(rank.starting)group.title='Rango de salida del torneo';
  const division=rank.level<7 ? ' '+['IV','III','II','I'][rank.div] : '';
  group.append(el('strong',leagueNames[rank.level]+division),el('span',' · '+rank.lp+' LP'));
  return group;
}
function rankLabel(rank){
  if(!rank)return 'Sin rango confirmado';
  return rankCell(rank).textContent;
}
// Cada grupo cabe en una tabla independiente. Las tasas usan sus propios denominadores.
const groups={
  'Resumen':{'Partidas':'games','KDA':'kda','Daño/min':'dpm','CS/min':'csm','Visión/partida':'avgVision'},
  'Combate':{'Asesinatos':'kills','Muertes':'deaths','Asistencias':'assists','Primera sangre':'firstBlood'},
  'Multikills':{'Dobles':'doubles','Triples':'triples','Cuádruples':'quadras','Pentas':'pentas'},
  'Daño':{'A campeones':'damage','Físico':'physical','Mágico':'magic','Verdadero':'trueDamage'},
  'Economía':{'Oro ganado':'gold','Oro gastado':'spent','CS de línea':'lane','CS neutrales':'jungle','CS totales':'cs'},
  'Visión':{'Puntuación':'vision','Wards colocados':'wards','Wards destruidos':'cleared'},
  'Objetivos':{'Torres':'towers','Primera torre':'firstTurret','Inhibidores':'inhibitors','Dragones':'dragons','Barones':'barons'},
  'Daño a objetivos':{'Estructuras':'structures','Monstruos épicos':'epic'},
  'Habilidades':{'Q':'q','W':'w','E':'e','R':'r','Hechizo 1':'summ1','Hechizo 2':'summ2'}
};
let category='Resumen',mode='total';
function metric(p,key,group,unit){
  if(group==='Resumen')return p[key];
  if(p.summary){
    if(Object.hasOwn(p.summary,key)){
      const n=p.summary[key];
      if(n==null)return null;
      return unit==='game'?n/p.games:unit==='minute'?(p.minutes?n/p.minutes:null):n;
    }
    if(p.games!==p.gamesList.length)return null;
  }
  if(!p.games||p.gamesList.some(g=>g[key]==null))return null;
  const sum=p.gamesList.reduce((n,g)=>n+g[key],0);
  if(unit==='game')return sum/p.games;
  if(unit==='minute')return sum*60/p.gamesList.reduce((n,g)=>n+g.seconds,0);
  return sum;
}
function statFilters(change){
  const choices=obj=>Object.entries(obj);
  const unit=selector('Mostrar',choices({total:'Totales',game:'Por partida',minute:'Por minuto'}),mode,v=>{mode=v;change();});
  const group=selector('Categoría',Object.keys(groups).map(k=>[k,k]),category,v=>{
    category=v;unit.hidden=v==='Resumen';change();
  });
  unit.hidden=category==='Resumen';
  return box('filters',group,unit);
}
// Un solo SVG por ficha. El cursor se mueve sin reconstruir el gráfico en cada gesto.
function progressChart(p){
  const games=p.gamesList;
  if(!games.length)return el('p','La evolución estará disponible tras la primera partida.','hint');
  const panel=box('progressPanel'),plot=box('plot'),value=el('b'),caption=el('span'),slider=el('input');
  const fields={win:'Winrate acumulado',damage:'Daño/min',cs:'CS/min',kills:'Asesinatos'};
  const select=selector('Métrica de evolución',Object.entries(fields),'win',drawGraph);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 640 122');svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const axis=box('chartAxis',el('span'),el('span'),el('span','0'));
  const dot=el('i','','chartDot'),line=el('i','','chartLine');
  plot.append(svg,line,dot);
  Object.assign(slider,{type:'range',min:1,max:games.length,step:1,value:games.length,disabled:games.length===1});
  slider.setAttribute('aria-label','Partida de la gráfica');
  let points=[],max=100;
  const x=i=>games.length===1?320:8+624*i/(games.length-1);
  const y=v=>112-v*102/max;
  function cursor(){
    const i=+slider.value-1,g=games[i],n=points[i];
    line.style.left=dot.style.left=x(i)/6.4+'%';
    dot.hidden=n==null;
    if(n!=null)dot.style.top=y(n)/1.22+'%';
    value.textContent=n==null?'N/D':format(n)+(select.value==='win'?' %':'');
    caption.textContent=[short(g.edition),day(g),champions[g.champion],g.win?'Victoria':'Derrota'].filter(Boolean).join(' · ');
    slider.setAttribute('aria-valuetext','Partida '+(i+1)+' de '+games.length+' · '+caption.textContent+' · '+value.textContent);
    index.textContent='Partida '+(i+1)+' / '+games.length;
  }
  function drawGraph(key){
    points=series(games,key);
    max=key==='win'?100:points.reduce((a,b)=>Math.max(a,b??0),1);
    const unit=key==='win'?'%':'';
    axis.children[0].textContent=format(max)+unit;
    axis.children[1].textContent=format(max/2)+unit;
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',points.map((n,i)=>n==null?'':(points[i-1]==null?'M':'L')+x(i)+' '+y(n)+'l0.01 0').join(' '));
    svg.replaceChildren(path);
    cursor();
  }
  const index=el('strong');
  slider.oninput=cursor;
  plot.onpointerdown=e=>{
    const rect=plot.getBoundingClientRect();
    slider.value=1+Math.round(((e.clientX-rect.left)*640/rect.width-8)/624*(games.length-1));
    cursor();
  };
  panel.append(box('statHead',el('h3','Evolución'),select),box('chartRead',index,value),box('chartBody',axis,plot),slider,caption);
  if(games.some(g=>g.legacy))panel.append(el('div','Orden aproximado para partidas del mismo día.','hint'));
  drawGraph('win');
  return panel;
}

let lastSnapshot=null,news=[];
function showMoments(items,preview=false){
  const rail=box('momentRail');
  rail.setAttribute('role','status');
  const titles={league:'Ascenso de liga',penta:'Pentakill',record:'Récord personal'};
  for(const {kind,player,value} of items){
    const text=kind==='league'?leagueNames[value]:kind==='record'?value+' asesinatos en una partida':'× '+value;
    const item=box('moment',el('small',(preview?'Demo · ':'')+titles[kind]),identity(player),el('b',text));
    item.dataset.kind=kind;
    rail.append(item);
  }
  if(items.length){
    const hide=action('Cerrar ×',()=>{rail.remove();if(!preview)news=[];},'action');
    rail.append(hide);
    content.querySelector('.momentRail')?.remove();
    content.prepend(rail);
    sparks(rail,18,55);
  }
}
function ceremony(preview=false){
  const winners=championsOf(standings,preview||(!demo&&current.status==='closed'&&!errorsLoading));
  if(!winners.length)return;
  content.querySelector('.finalStage')?.remove();
  const panel=box('finalStage');
  const seal=el('div','','finalSeal');
  seal.innerHTML='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 10H46V21Q46 36 32 41Q18 36 18 21Z M18 14H7Q7 31 21 31 M46 14H57Q57 31 43 31 M32 41V49M22 50H42L46 55H18Z"/><path fill="currentColor" stroke="none" d="M32 15L38 23L32 32L26 23Z"/></svg>';
  seal.setAttribute('aria-hidden','true');
  const names=box('finalNames');
  for(const p of winners)names.append(identity(p));
  const result=sc2?signed(winners[0].diff)+' LP · '+rankLabel(winners[0].rank):useDiff?signed(winners[0].diff)+' puntos':rankLabel(winners[0].rank);
  const copy=box('finalCopy',el('small',(preview?'Simulación · ':'')+code(current)+' · '+(winners.length>1?'Primer puesto compartido':'Campeón de la edición')),names,
    el('div',result+' · '+games.length+' participaciones'));
  const replay=action('↻ Repetir',()=>{
    unfold(copy);
    if(intense())play(seal,[{opacity:0,transform:'rotate(-45deg) scale(.5)'},{opacity:1,transform:'rotate(45deg)'}],'sweep');
    sparks(panel,19,48);
  },'action');
  panel.append(seal,copy,replay);
  if(preview)panel.append(action('Cerrar ×',()=>panel.remove(),'action'));
  content.prepend(panel);
  sparks(panel,19,48);
}
function showStage(){
  if(!demo){
    if(news.length)showMoments(news);
    ceremony();
    return;
  }
  const tools=box('demoCues');
  tools.append(action('Simular hitos',()=>showMoments([
    {kind:'league',player:standings[0],value:5},
    {kind:'penta',player:standings[1]??standings[0],value:1},
    {kind:'record',player:standings[2]??standings[0],value:19}
  ],true),'action'),action('Simular final',()=>ceremony(true),'action'));
  const move=content.querySelector('.raceDemo');
  if(move)tools.prepend(move);
  content.append(tools);
}

function profileStats(p){
  const block=box('statPanel'),values=box('statGrid');
  const paint=unit=>{
    values.replaceChildren();
    if(values.isConnected)play(values,[{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}]);
    for(const [group,fields] of Object.entries(groups).slice(1)){
      const list=box('statGroup',el('h3',group));
      for(const [label,key] of Object.entries(fields)){
        list.append(box('statPair',el('span',label),el('b',format(metric(p,key,group,unit)))));
      }
      values.append(list);
    }
  };
  block.append(progressChart(p),box('statHead',el('strong','Rendimiento'),selector('Mostrar estadísticas',
    [['total','Totales'],['game','Por partida'],['minute','Por minuto']],'total',paint)),values);
  paint('total');
  return block;
}
function recentForm(p){
  if(!p.recent.length)return el('span',p.games?'Sin detalle':'Sin partidas','hint');
  const row=box('form');
  const last=p.gamesList.slice(-5);
  p.recent.forEach((value,i)=>{
    const g=last[i],badge=el('b',value,value.toLowerCase());
    badge.title=[day(g),champions[g.champion],g.win?'Victoria':'Derrota'].filter(Boolean).join(' · ');
    badge.setAttribute('aria-label',badge.title);
    row.append(badge);
  });
  return row;
}
// Cada categoría conserva su propia elección. Ordenamos solo las filas visibles,
// para que el podio y los puestos oficiales sigan usando la clasificación original.
const statOrders=new Map();
const allowMotion=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Conservamos la posición visual previa al ordenar. Las filas ya están en el
// orden definitivo en el DOM mientras se desplazan a su nueva posición.
function reorderStats(rows){
  const body=$('#board tbody');
  if(!allowMotion()||!body.animate){
    body.replaceChildren(...rows);
    return;
  }
  const old=rows.map(row=>row.getBoundingClientRect().top);
  for(const row of rows)for(const effect of row.getAnimations())effect.cancel();
  body.replaceChildren(...rows);
  const shifts=rows.map((row,i)=>old[i]-row.getBoundingClientRect().top);
  const narrow=innerWidth<=760;
  rows.forEach((row,i)=>{
    if(Math.abs(shifts[i])<1)return;
    if(narrow){
      // La columna de nombres debe seguir fija incluso al ordenar con desplazamiento lateral.
      if(i<4)play(row,[{opacity:.4},{opacity:1}]);
      return;
    }
    const dy=Math.sign(shifts[i])*Math.min(48,Math.abs(shifts[i]));
    play(row,[{transform:'translateY('+dy+'px)',opacity:.35},{transform:'none',opacity:1}]);
  });
}
const byName=new Intl.Collator('es',{sensitivity:'base',numeric:true});
function sortableStats(header,rows){
  const keys=['place','name',...Object.values(groups[category])];
  const buttons=[...header.cells].map((th,i)=>{
    const label=th.textContent,button=action(label,()=>{
      const prev=statOrders.get(category);
      const ascending=prev?.index===i?!prev.ascending:i<2;
      statOrders.set(category,{index:i,ascending});
      applyOrder(true);
    },'sortColumn');
    th.scope='col';
    button.dataset.label=i===0?'Puesto oficial':label;
    th.replaceChildren(button);
    return button;
  });
  function applyOrder(animate=false){
    const {index,ascending}=statOrders.get(category)??{index:0,ascending:true};
    buttons.forEach((button,i)=>{
      const th=button.parentElement;
      if(i===index)th.setAttribute('aria-sort',ascending?'ascending':'descending');
      else th.removeAttribute('aria-sort');
      const next=i===index?!ascending:i<2;
      button.title=button.dataset.label+' · Ordenar '+(next?'de menor a mayor':'de mayor a menor');
      button.setAttribute('aria-label',button.title);
    });
    const key=keys[index];
    const value=r=>{
      if(key==='name')return r.p.name;
      if(key==='place')return r.p.place==='—'?null:Number(r.p.place);
      const v=r.values[index-2];
      return v==='Perfecto'?Infinity:v;
    };
    const sorted=rows.slice().sort((a,b)=>{
      const x=value(a),y=value(b);
      // N/D va al final en ambas direcciones. Los empates conservan el orden oficial.
      if(x==null||y==null)return Number(x==null)-Number(y==null);
      const result=key==='name'?byName.compare(x,y):x===y?0:x-y;
      return ascending?result:-result;
    });
    for(const {row} of sorted){
      for(const cell of row.cells)cell.classList.toggle('sortValue',cell.cellIndex===index);
    }
    const ordered=sorted.map(r=>r.row);
    if(animate)reorderStats(ordered);
    else $('#board tbody').replaceChildren(...ordered);
  }
  applyOrder();
}
function draw(){
  $('#board').classList.toggle('cardBoard',!analytics);
  const labels=analytics?['#','Jugador',...Object.keys(groups[category])]:
    ['#','Jugador','Rango','V / D','Winrate','Últimas 5','Campeones'];
  if(useDiff&&!analytics)labels.splice(2,1,'Puntuación',rankCaption);
  if(globalPage) labels[2]='Mejor cierre';
  const header=el('tr');
  labels.forEach(label=>header.append(el('th',label)));
  $('#board thead').replaceChildren(header);
  $('#board tbody').replaceChildren();
  const rows=[];
  for(const p of standings){
    const row=$('#board tbody').insertRow();
    row.style.setProperty('--order',Math.min(8,row.sectionRowIndex));
    const cell=(...items)=>row.insertCell().append(...items);
    row.dataset.player=p.id;
    cell(p.place);
    cell(identity(p));
    if(analytics){
      const values=Object.values(groups[category]).map(key=>metric(p,key,category,mode));
      for(const value of values)cell(format(value));
      rows.push({p,row,values});
      continue;
    }
    if(useDiff)cell(diffBadge(p));
    cell(rankCell(p.rank),globalPage&&p.rank?el('div',short(p.rank.edition),'hint'):'');
    const wins=el('b',p.w),losses=el('b',p.l);
    wins.style.color='var(--win)'; losses.style.color='var(--loss)';
    cell(wins,' / ',losses);
    const rate=el('div','','pct'),bar=el('i');
    bar.style.setProperty('--p',p.percent==='N/D'?'0%':p.percent);
    rate.append(bar,p.percent);cell(rate);
    cell(recentForm(p));cell(picks(p));
    // Mismas celdas en ambas vistas: no duplicamos ni el contenido ni los botones.
    const areas=['place','player',...(useDiff?['score']:[]),'rank','balance','rate','recent','pool'];
    [...row.cells].forEach((td,i)=>{td.dataset.area=areas[i];td.dataset.label=labels[i];});
  }
  if(analytics)sortableStats(header,rows);
}
function box(cls,...children){
  const node=el('div','',cls);
  node.append(...children);
  return node;
}
function action(label,fn,cls='action'){
  const button=el('button',label,cls);
  button.onclick=fn;
  return button;
}
function selector(label,options,initial,change){
  const select=el('select');
  select.setAttribute('aria-label',label);
  for(const [key,value] of options) select.add(new Option(value,key));
  select.value=String(initial);
  select.onchange=()=>change(select.value);
  return select;
}
function cards(pairs,cls='metrics'){
  return box(cls,...pairs.map(([label,value])=>box('metric',el('small',label),el('b',format(value)))));
}
function grid(headers,rows){
  if(!rows.length) return el('p','Sin datos para esta selección.','empty');
  const table=el('table'),h=table.createTHead().insertRow();
  for(const label of headers) h.append(el('th',label));
  const body=table.createTBody();
  for(const values of rows){
    const row=body.insertRow();
    for(const val of values) row.insertCell().append(val??'N/D');
  }
  return box('scroll',table);
}
function champ(key){
  return box('champ',art('champion',key,key),key);
}
function matches(rows,showPlayer=true){
  return grid(['Fecha',...(showPlayer?['Jugador']:[]),'Campeón','Resultado','K / D / A','Duración'],
    rows.map(g=>[day(g),...(showPlayer?[identity(standings.find(p=>p.id===g.player))]:[]),
      g.champion?champ(champions[g.champion]||'ID '+g.champion):'N/D',
      el('b',g.win?'Victoria':'Derrota',g.win?'positive':'negative'),
      [g.kills,g.deaths,g.assists].map(format).join(' / '),duration(g.seconds)]));
}
function champsView(picks){
  return grid(['Campeón','Partidas','V / D','Winrate','KDA','Daño/min'],
    picks.map(c=>[champ(c.name),c.games,c.wins+' / '+c.losses,pct(c.wr),format(c.kda),format(c.dpm)]));
}
function badges(p){
  const list=awards(standings).filter(a=>a.winners.includes(p));
  return box('badges',...list.map(a=>el('span',a.title)));
}
// Cada fila muestra el mismo contenido en móvil, con las métricas en una segunda línea.
function playerList(p,recent=false){
  const list=box('playerList');
  const rows=recent?p.gamesList.slice(-10).reverse():p.picks;
  if(!rows.length)return el('p',recent?'Aún no hay partidas.':'Aún no hay campeones registrados.','empty');
  for(const g of rows){
    const name=recent?(champions[g.champion]|| (g.champion?'ID '+g.champion:'N/D')):g.name;
    const pair=(label,value)=>box('listValue',el('small',label),el('b',value));
    const title=box('pickName',art('champion',name==='N/D'?null:name,name),
      box('',el('strong',name),el('small',recent?day(g)+(globalPage?' · '+short(g.edition):''):g.games+(g.games===1?' partida':' partidas'))));
    if(recent){
      list.append(box('playerLine',title,el('b',g.win?'Victoria':'Derrota',g.win?'positive':'negative'),
        pair('K / D / A',[g.kills,g.deaths,g.assists].map(format).join(' / ')),pair('Tiempo',duration(g.seconds))));
    }else{
      list.append(box('playerLine',title,pair('V / D',g.wins+' / '+g.losses),pair('Winrate',pct(g.wr)),
        pair('KDA',format(g.kda)),pair('Daño/min',format(g.dpm))));
    }
  }
  return list;
}
function profile(p,selected='Resumen',direction=0){
  const pos=standings.indexOf(p);
  const cover=box('cover');
  if(p.pool.length) cover.append(art('splash',p.pool[0],p.pool[0]));
  const scope=globalPage?'Histórico · '+[...p.editions].map(short).join(' / '):code(current)+(p.place==='—'?' · Sin clasificar':' · Puesto '+p.place);
  const heading=box('profileTitle',el('small',scope),identity(p,'div'),
    box('rankStrip',rankCell(p.rank),globalPage&&p.rank?el('span','Cierre '+short(p.rank.edition)):''));
  if(useDiff)heading.append(box('diffLine','Puntuación',diffBadge(p)));
  cover.append(heading);
  const body=el('section'),tabs=box('innerTabs'),details=box('details');
  const recent=p.gamesList.slice(-10);
  const record=p.records.map(r=>r.best+(globalPage?' · '+short(r.edition):'')).join(' / ')||(p.hasStreakData?'0':'N/D');
  const coverage=Object.entries(p.coverage).filter(([,n])=>n<p.games).map(([k,n])=>k+' '+n+'/'+p.games);
  const summary=()=>{
    const trend=box('trend');
    for(const g of recent){
      const name=champions[g.champion];
      const tile=action('',()=>{
        show('Últimas 10');
        // La tira avanza en orden cronológico. La lista empieza por la partida más reciente.
        const match=details.querySelector('.playerList').children[recent.length-1-recent.indexOf(g)];
        match.classList.add('selectedMatch');
        match.tabIndex=-1;
        match.focus({preventScroll:true});
        match.scrollIntoView({block:'nearest'});
      },'resultTile '+(g.win?'won':'lost'));
      tile.title=[name,day(g),g.win?'Victoria':'Derrota'].filter(Boolean).join(' · ');
      tile.setAttribute('aria-label',tile.title+' · Ver últimas partidas');
      tile.append(art('champion',name||null,name||'—'),el('b',g.win?'V':'D'));
      trend.append(tile);
    }
    const form=box('profileBox',box('statHead',el('h3','Forma reciente'),el('span',
      recent.length?recent.filter(g=>g.win).length+' V · '+recent.filter(g=>!g.win).length+' D':'')),
      recent.length?trend:el('p',p.games?'Sin detalle individual':'Sin partidas registradas','hint'),
      box('statPair',el('span','Mejor racha de victorias'),el('b',record)));
    const best=box('profileBox',el('h3','Más jugados'));
    for(const c of p.picks.slice(0,3)){
      const pick=action('',()=>show('Campeones'),'pickRow');
      pick.append(champ(c.name),el('span',c.games+' PJ'),el('b',pct(c.wr)));
      best.append(pick);
    }
    if(!p.picks.length)best.append(el('p','Sin campeones registrados','hint'));
    const block=box('overviewBody',box('profileSplit',form,best),
      cards([['Asesinatos',p.kills],['Muertes',p.deaths],['Asistencias',p.assists],['Daño/min',p.dpm],['CS/min',p.csm],['Visión/partida',p.avgVision]]));
    const prizes=badges(p);
    if(prizes.childElementCount)block.append(box('merits',el('h3','Trofeos · '+prizes.childElementCount),prizes));
    if(useDiff){
      const score=el('details','','scoreBreakdown');
      score.open=true;
      score.append(el('summary','Rango inicial y cálculo de puntos'),
        box('diffLine','Rango inicial',p.initial?rankCell(p.initial):'Pendiente'),
        box('diffLine',rankCaption,p.rank?rankCell(p.rank):'Pendiente'));
      if(sc2){
        const label=p.diff==null?'Diferencia pendiente':'Diferencia de LP · '+p.now+' − '+p.previous;
        score.append(box('diffLine',label,diffBadge(p)));
      }else if(p.base!=null){
        score.append(box('diffLine','Base ajustada',el('b',p.previous+' − '+current.adjustment+' = '+p.base)));
        if(p.diff!=null)score.append(box('diffLine',p.now+' − ('+p.base+')',diffBadge(p)));
        else score.append(box('diffLine','Salida desde Hierro IV · 0 LP',el('b',signed(-p.base))));
      }
      if(sc2)block.prepend(score);else block.append(score);
    }
    block.append(el('p','Cuentas · '+[...p.accounts].join(' · '),'hint'));
    if(coverage.length)block.append(el('p','Cobertura parcial · '+coverage.join(' · '),'hint'));
    return block;
  };
  const views={'Resumen':summary,'Estadísticas':()=>profileStats(p),'Campeones':()=>playerList(p),'Últimas 10':()=>playerList(p,true)};
  const buttons=new Map();
  function show(title){
    selected=title;
    for(const [label,b] of buttons)b.setAttribute('aria-pressed',String(label===title));
    details.replaceChildren(views[title]());
    details.scrollTop=0;
    if(dialog.open)buttons.get(title).focus({preventScroll:true});
  }
  for(const title of Object.keys(views)){
    const tab=action(title,()=>show(title),'tab');
    buttons.set(title,tab);tabs.append(tab);
  }
  const metrics=cards([['Partidas',p.games],['V / D',p.w+' / '+p.l],['Winrate',pct(p.wr)],['KDA',p.kda]],'profileKPIs');
  if(p.wr!=null){
    const meter=el('i','','winMeter');
    meter.style.setProperty('--wins',p.wr+'%');
    metrics.children[2].append(meter);
  }
  body.append(metrics,tabs,details);
  const foot=box('profileFoot');
  if(standings.length>1){
    const step=delta=>profile(standings[(pos+delta+standings.length)%standings.length],selected,delta);
    const arrow=delta=>{
      const btn=action(delta<0?'←':'→',()=>step(delta),'stepPlayer');
      btn.setAttribute('aria-label',delta<0?'Jugador anterior':'Jugador siguiente');
      return btn;
    };
    foot.append(arrow(-1),el('span',(pos+1)+' / '+standings.length),arrow(1),
      action('Comparar jugadores',()=>{
        dialog.close();leftId=p.id;rightId=standings.find(q=>q!==p).id;go('comparar');
      },'comparePlayer'));
  }
  $('article').replaceChildren(cover,body,foot);
  dialog.setAttribute('aria-label','Perfil de '+p.name);
  show(selected);
  if(!dialog.open)dialog.showModal();
  if(direction)foot.querySelectorAll('button')[direction<0?0:1].focus({preventScroll:true});
  dialog.scrollTop=0;
  sparks(cover,16,61);
}
// El cierre nativo conserva el foco de retorno. Escape sigue funcionando sin movimiento.
function dismiss(){
  if(!dialog.open)return;
  const effect=play(dialog,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(12px) scale(.99)'}],'tap');
  if(!effect){dialog.close();return;}
  const done=()=>{if(dialog.open)dialog.close();};
  effect.finished.then(done,done);
  dialog.addEventListener('close',()=>effect.cancel(),{once:true});
}
dialog.onclick=e=>{if(e.target===dialog)dismiss();};
dialog.querySelector('form').onsubmit=e=>{e.preventDefault();dismiss();};
dialog.oncancel=e=>{e.preventDefault();dismiss();};

function summaryStats(){
  const s=aggregate?totals(aggregate):stats(games);
  return cards([['Participaciones',s.games],['Victorias',s.wins],['Winrate',pct(s.wr)],
    ['Campeones',aggregate?historyPicks(aggregate).length:byChampion(games).length],['Asesinatos',s.kills],['Duración media',aggregate?(s.minutes?duration(Math.round(s.minutes*60/s.games)):null):s.games?duration(Math.round(games.reduce((a,g)=>a+g.seconds,0)/s.games)):null]]);
}
let leftId,rightId;
function versus(){
  if(standings.length<2) return content.append(el('p','Se necesitan dos participantes.'));
  let a=standings.find(p=>p.id===leftId)??standings[0];
  let b=standings.find(p=>p.id===rightId&&p!==a)??standings.find(p=>p!==a);
  const choose=(p,other,isLeft)=>selector(isLeft?'Primer jugador':'Segundo jugador',
    standings.filter(q=>q!==other).map(q=>[q.id,q.name]),p.id,id=>{
      leftId=isLeft?id:a.id;rightId=isLeft?b.id:id;render();
    });
  const matrix=box('versus',box('duelHead',choose(a,b,true),el('b','VS'),choose(b,a,false)),
    box('duelHead',identity(a),'',identity(b)));
  for(const [key,title] of [['games','Partidas'],['wr','Winrate (%)'],['kda','KDA'],['dpm','Daño/min'],['csm','CS/min'],['avgVision','Visión/partida'],['kills','Asesinatos'],['deaths','Muertes'],['assists','Asistencias']]){
    const max=Math.max(1,...[a[key],b[key]].filter(Number.isFinite));
    const bars=[a,b].map(p=>{
      const bar=el('i');
      bar.style.width=Number.isFinite(p[key])?p[key]/max*100+'%':'0';
      return box('track',bar);
    });
    matrix.append(box('duelRow',box('duelHead',el('b',format(a[key])),el('span',title),el('b',format(b[key]))),box('bars',...bars)));
  }
  content.append(matrix);
}
// Cada emblema usa el mismo marco. Las rutas son locales y no dependen de una fuente de iconos.
const insignia=[
  ['Constancia','M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4M9 7h6'],
  ['Constancia','M3 5l5 5 4-7 4 7 5-5-3 13H6zM7 21h10'],
  ['Combate','M3 3l5 1 11 12-3 3L4 8zM21 3l-5 1-3 4m-4 5-5 4 3 3 4-5M3 14l7 7m4 0 7-7'],
  ['Combate','M4 20L19 5l2-2-1 6L9 19M4 12l8 8M3 21l4-4'],
  ['Combate','M12 2L4 14h7l-1 8 10-13h-8z'],
  ['Combate','M12 2L4 5v6q0 6 8 11 8-5 8-11V5zM12 6v11'],
  ['Combate','M8 20v-4a8 8 0 1 1 8 0v4zM8 10l2 2m4 0 2-2M12 18v2'],
  ['Objetivos','M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['Maestría','M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'],
  ['Maestría','M12 2L2 8l10 6 10-6zM2 12l10 6 10-6M2 16l10 6 10-6'],
  ['Maestría','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6l4 6-4 6-4-6z'],
  ['Objetivos','M3 3l8 6-1-5 10 7-2 5-4-1-5 6 1-7zM14 11h1'],
  ['Objetivos','M5 3v5l3 3-2 10h12l-2-10 3-3V3h-3v3h-3V3h-2v3H8V3zM12 15v6'],
  ['Combate','M12 2l10 7-4 12H6L2 9zM2 9h20L6 21l6-19 6 19z'],
  ['Maestría','M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v7m0 8v7M1 12h7m8 0h7'],
  ['Constancia','M3 17l9-8 9 8M3 10l9-8 9 8M8 21l4-4 4 4']
];
function seal(path){
  const node=box('seal');
  node.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
  return node;
}
// Cada medalla usa la clasificación de su edición. La ficha, en cambio, es la del histórico.
// Las cifras se calculan sobre la misma edición que el podio.
function winningSeason(p,hero){
  const block=box('legacySeason');
  const metrics=[['Partidas',p.games],['V / D',p.w+' / '+p.l],['Winrate',pct(p.wr)],['KDA',format(p.kda)]];
  block.append(box('legacyStats',...metrics.map(([label,value])=>
    box('',el('small',label),el('b',value)))));
  const pick=p.picks[0];
  if(pick){
    const extra=el('details','','legacyFocus');
    extra.append(el('summary','Rendimiento con '+pick.name),
      box('legacyNumbers',el('b',pick.name),el('span',pick.wins+' V · '+pick.losses+' D'),
        el('span',pct(pick.wr)),el('span','KDA '+format(pick.kda))));
    const peek=extra.lastElementChild.cloneNode(true);
    peek.classList.add('legacyPeek');
    block.append(extra);
    hero.append(peek);
  }
  return block;
}
function hallPodiums(cup){
  const tribute=el('section','','legacyHall');
  const title=el('h2','Campeones y podios');
  title.id='legacyTitle';
  tribute.setAttribute('aria-labelledby',title.id);
  const grid=box('legacyGrid');
  tribute.append(box('legacyHead',cup,box('',el('small','Salón de la Fama'),title)),grid);
  const profiles=new Map(standings.map(p=>[p.id,p]));
  // Reservar sitio en el diseño no incorpora la edición a los totales históricos.
  const closed=new Map(official(sets).map(set=>[set.edition.id,set]));
  const ordered=[...editions].sort((a,b)=>a.id.localeCompare(b.id,'es',{numeric:true}));
  for(const edition of ordered){
    const set=closed.get(edition.id);
    const card=el('section','','legacyEdition');
    const link=el('a',edition.status==='closed'?'Clasificación ↗':'Ver edición ↗');
    link.href=editionURL(edition);
    link.setAttribute('aria-label','Ver SoloQ '+edition.name);
    card.append(box('legacyBar',el('h3','SoloQ '+edition.name),link));
    grid.append(card);
    const players=set&&!set.rankError?roster([set]):[];
    if(!championsOf(players,true).length){
      card.classList.add('legacyPending');
      const now=Date.now(),start=Date.parse(edition.start),end=Date.parse(edition.endExclusive);
      const state=edition.status==='closed'?'Resultados pendientes':phase(edition,now);
      const dates=new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeZone:'Europe/Madrid'});
      const period=start<end?dates.formatRange(start,end-1):'';
      const emblem=box('legacyEmblem');
      emblem.setAttribute('aria-hidden','true');
      emblem.innerHTML='<svg viewBox="0 0 160 160" fill="none" stroke="currentColor"><path d="M80 1 159 80 80 159 1 80Z M80 9 151 80 80 151 9 80Z" opacity=".5"/><circle cx="80" cy="80" r="52" stroke-dasharray="2 5"/><path stroke-width="4" d="M55 51H39Q39 82 66 83M105 51h16Q121 82 94 83M54 43h52q-1 48-26 52-25-4-26-52ZM80 95v17m-14 3h28m-36 7h44"/><path fill="currentColor" d="M80 54l9 13-9 13-9-13Z"/></svg>';
      card.append(box('legacyReserved',el('small',state),emblem,el('h4','Podio por decidir'),
        el('b',period),el('p','El ganador y los demás puestos del podio se mostrarán al confirmar los resultados finales.')));
      continue;
    }
    const diff=usesDifferential(edition);
    for(const p of players.filter(p=>Number(p.place)<=3)){
      const place=Number(p.place),winner=place===1;
      const result=diff?signed(p.diff)+(edition.id==='c2'?' LP':' puntos'):rankLabel(p.rank);
      const person=identity(profiles.get(p.id));
      person.setAttribute('aria-label','Ficha histórica de '+p.name);
      const row=box(winner?'legacyGold':'legacyRunner');
      row.dataset.place=place;
      if(winner){
        const crown=box('legacyCrown');
        crown.setAttribute('aria-hidden','true');
        crown.innerHTML='<svg viewBox="0 0 42 30" fill="currentColor"><path d="M3 7l10 7L21 2l8 12 10-7-5 16H8Zm6 18h24v3H9Z"/></svg>';
        const pick=p.picks[0];
        if(pick){
          row.append(art('splash',pick.name,pick.name));
          const label=el('span',pick.name+' · '+pick.games+' PJ','legacyPick');
          label.title='Campeón más jugado · '+pick.games+' partidas';
          row.append(label);
        }
        row.append(box('legacyCopy',box('legacyKicker',crown,el('span','Primer puesto')),person,
          el('b',result),el('span',[...p.accounts].join(' · '),'legacyAccount')));
      }else{
        const medal=el('span',place+'º','legacyMedal');
        medal.setAttribute('aria-label',place===2?'Segundo puesto':'Tercer puesto');
        row.append(medal,person,el('strong',result));
      }
      card.append(row);
      if(winner)card.append(winningSeason(p,row));
    }
  }
  if(!grid.childElementCount)grid.append(el('p','Sin podios confirmados.','hint'));
  return tribute;
}
function hallCup(){
  const cup=box('hallCup');
  cup.innerHTML='<svg aria-hidden="true" viewBox="0 0 140 140"><defs><linearGradient id="metal"><stop stop-color="#90622a"/><stop offset=".32" stop-color="#fff0b0"/><stop offset=".63" stop-color="#d89c46"/><stop offset="1" stop-color="#ffdf91"/></linearGradient></defs><g stroke="url(#metal)" fill="none"><path d="M70 1 139 70 70 139 1 70Z M70 9 131 70 70 131 9 70Z" opacity=".45"/><circle cx="70" cy="70" r="52"/><path stroke-width="5" d="M49 42H29Q32 69 57 73M91 42h20Q108 69 83 73"/></g><path fill="url(#metal)" d="M41 30h58l-7 32Q89 76 74 83v10l14 7H52l14-7V83Q51 76 48 62zM49 104h42v6H49z"/><path fill="#342819" d="M70 38l12 18-12 17-12-17z"/><path fill="#6fe5e3" d="M70 45l7 11-7 10-7-10z"/></svg>';
  return cup;
}
function trophies(selected=''){
  // Cada ámbito recalcula sus premios sin cambiar las fichas del histórico.
  const scopes=globalPage?sets:[];
  const edition=scopes.find(set=>set.edition.id===selected);
  const participants=edition?roster([edition]):standings;
  if(edition&&aggregate)applyHistory(participants,aggregate.filter(r=>r.edition===selected));
  const person=p=>identity(edition?standings.find(player=>player.id===p.id):p);
  const prizes=awards(participants);
  const assigned=prizes.filter(a=>a.winners.length).length;
  const counts=participants.map(p=>({p,n:prizes.filter(a=>a.winners.includes(p)).length}))
    .filter(r=>r.n).sort((a,b)=>b.n-a.n);
  // Los reconocimientos compartidos valen uno para cada ganador. No hay desempate.
  const leaders=counts.filter(r=>r.n===counts[0].n);
  const scope=edition?'SoloQ '+edition.edition.name:globalPage?'Histórico global':
    code(current)+(current.status==='closed'?' · Resultados finales':' · Provisional');
  const banner=box('hallBanner'),titles=box('hallTitle',el('small',scope),el('h2',globalPage?'Trofeos y logros':'Salón de la Fama'),
    el('div',assigned+' de '+prizes.length+' trofeos adjudicados'));
  banner.append(hallCup());
  banner.append(titles);
  if(assigned){
    const faces=box('hallFaces'),names=box('hallNames');
    for(const {p} of leaders){
      if(p.pool[0])faces.append(art('splash',p.pool[0],p.pool[0]));
      names.append(person(p));
    }
    banner.append(faces,box('hallHonors',el('small','Más trofeos · '+leaders[0].n),names));
  }
  const filters=box('hallFilters'),gallery=box('awards hallGallery');
  let group='Todos',who='';
  const chooser=selector('Trofeos por jugador',[['','Todos los jugadores'],...counts.map(({p,n})=>[p.id,p.name+' · '+n])],'',v=>{who=v;paint();});
  const tabs=box('hallTabs');
  for(const name of ['Todos',...new Set(insignia.map(([key])=>key))]){
    tabs.append(action(name,()=>{group=name;paint();},'tab'));
  }
  if(globalPage){
    const scopeSelect=selector('Ámbito de los trofeos',[['','Histórico global'],
      ...scopes.map(s=>[s.edition.id,'SoloQ '+s.edition.name])],selected,id=>{
        content.replaceChildren();
        trophies(id);
        content.querySelector('.hallFilters select').focus({preventScroll:true});
      });
    filters.append(scopeSelect);
  }
  filters.append(tabs);
  if(assigned) filters.append(chooser);
  function paint(){
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===group));
    gallery.replaceChildren();
    prizes.forEach((a,i)=>{
      const [category,path]=insignia[i];
      if(group!=='Todos'&&category!==group||who&&!a.winners.some(p=>p.id===who))return;
      const card=box('award honor');
      card.dataset.category=category;
      card.style.setProperty('--order',Math.min(8,gallery.childElementCount));
      const unit=a.title==='Built different'?' %':'';
      card.append(box('honorTop',seal(path),box('honorName',el('small',category),el('h3',a.title))),
        box('honorMetric',el('b',a.value==null?'Por adjudicar':format(a.value)+unit),el('span',a.desc.replace(' (%)',''))));
      if(!a.winners.length)card.append(el('p',a.title==='De 5 en 5'?'Pendiente de un pentakill':a.title==='Racha imparable'?'Pendiente de una victoria con fecha verificable':'Mínimo de partidas con datos · '+a.min,'hint'));
      if(a.winners.length>1)card.append(el('small','Empate · '+a.winners.length+' jugadores','shared'));
      const recipients=box(a.winners.length>1?'sharedWinners':'recipients');
      for(const p of a.winners){
        const suffix=a.title==='Racha imparable'?p.records.map(r=>short(r.edition)).join(' / '):
          a.title==='One Trick Pony'?p.picks.filter(c=>c.games===a.value).map(c=>c.name).join(' / '):'';
        recipients.append(box('winner',person(p),el('span',suffix,'hint')));
      }
      card.append(recipients);
      if(a.ranking.length){
        const more=el('details');
        more.append(el('summary','Clasificación'+(a.min>1?' · mín. '+a.min+' partidas':'')));
        for(const r of a.ranking){
          const pos=a.ranking.findIndex(t=>t.value===r.value)+1;
          more.append(box('honorRow',el('span',pos+'.'),person(r.player),el('b',format(r.value)+unit)));
        }
        more.ontoggle=()=>{
          if(more.open&&a.winners.length)sparks(card,14,30);
        };
        card.append(more);
      }
      gallery.append(card);
    });
    if(!gallery.children.length)gallery.append(el('p','Sin trofeos para esta selección.','hint'));
  }
  content.append(banner,filters,gallery);
  paint();
}
function historyCompare(){
  const max=Math.max(1,...sets.map(s=>aggregate?totals(aggregate.filter(r=>r.edition===s.edition.id)).games||0:s.games.length));
  const wrap=box('editionCards');
  for(const edition of editions){
    const set=sets.find(s=>s.edition===edition||s.edition.id===edition.id);
    const link=el('a',code(edition)+' ↗');
    link.href=editionURL(edition);
    const card=box('editionCard',link,el('small',phase(edition)));
    wrap.append(card);
    const rows=aggregate?.filter(r=>r.edition===edition.id);
    if(!(rows?rows.length:set?.games.length)){card.append(el('p','Sin partidas disponibles'));continue;}
    if(!demo&&edition.status==='closed'&&set&&!set.rankError){
      const champions=championsOf(roster([set]),true);
      if(champions.length)card.append(el('p','Primer puesto · '+champions.map(p=>p.name).join(' / ')+
        (edition.id==='c2'?' · '+signed(champions[0].diff)+' LP':'')));
    }
    const s=rows?totals(rows):stats(set.games),picks=rows?historyPicks(rows):byChampion(set.games);
    const bar=el('i');
    bar.style.width=s.games/max*100+'%';
    card.append(el('h3',s.games+(s.games===1?' partida':' partidas')),box('track',bar),
      cards([['Winrate',pct(s.wr)],['Jugadores',new Set((rows??set.games).map(g=>g.player)).size],
        ['Victorias',s.wins],['Derrotas',s.losses]]),el('small','Más jugado'));
    for(const c of picks.filter(c=>c.games===picks[0].games)) card.append(box('winner',champ(c.name),c.games+' partidas'));
  }
  content.append(wrap);
}
function historyList(){
  let who='',result='',page=0;
  const target=box('list');
  function update(){
    const rows=games.filter(g=>(!who||g.player===who)&&(!result||(g.win?'V':'D')===result)).sort((a,b)=>matchOrder(b,a));
    const prev=action('Anterior',()=>{page--;update();}),next=action('Siguiente',()=>{page++;update();});
    prev.disabled=!page;next.disabled=(page+1)*15>=rows.length;
    target.replaceChildren(matches(rows.slice(page*15,page*15+15)),box('pager',prev,rows.length?'Página '+(page+1)+' de '+Math.ceil(rows.length/15):'0 partidas',next));
  }
  content.append(box('filters',selector('Jugador',[['','Todos los jugadores'],...standings.map(p=>[p.id,p.name])],'',v=>{who=v;page=0;update();}),
    selector('Resultado',[['','Todos los resultados'],['V','Victorias'],['D','Derrotas']],'',v=>{result=v;page=0;update();})),target);
  update();
}
async function combatMap(){
  const target=box('mapLayout',el('p','Cargando eventos…'));
  content.append(target);
  let events;
  if(!demo&&!current.events){
    target.replaceChildren(el('p','Mapa pendiente · Aún no se han publicado los eventos de esta edición.','hint'));
    return;
  }
  try{events=await eventsFor(sets[0]);}
  catch{target.replaceChildren('Error al leer el CSV de eventos.');return;}
  if(!events.length){target.replaceChildren('Sin eventos disponibles para esta edición.');return;}
  const board=box('rift'),label=el('h3'),coverage=el('p','','hint'),detail=box('mapDetail');
  const names=new Map(standings.map(p=>[p.id,p.name]));
  const clamp=n=>Math.max(0,Math.min(.999999,n));
  // La imagen tiene el origen arriba. Las coordenadas de partida lo tienen abajo.
  // Un mismo MatchID puede incluir jugadores de ambos equipos.
  function teamOf(value){
    const key=String(value??'').trim().toLowerCase().replace(/^(lado|equipo|team) /,'');
    if(['blue','azul','100','blue side'].includes(key))return 'Azul';
    if(['red','rojo','200','red side'].includes(key))return 'Rojo';
    return 'N/D';
  }
  const key=g=>JSON.stringify([g.id,g.player]);
  const sides=new Map(games.map(g=>[key(g),teamOf(g.side)]));
  const points=events.map(e=>({...e,team:sides.get(key(e))??'N/D',
    u:clamp((e.x+120)/14990),v:clamp(1-(e.y+120)/15100)}));
  let player='',team='',type='',match='',zoom=1,x=0,y=0;
  const matchesFilter=g=>(!player||g.player===player)&&(!team||sides.get(key(g))===team);
  const matchPicker=selector('Partida',[],'',v=>{match=v;paint();});
  function options(){
    const seen=new Set();
    matchPicker.replaceChildren(new Option('Todas las partidas',''));
    for(const g of games.filter(matchesFilter).sort((a,b)=>matchOrder(b,a))){
      if(seen.has(g.id))continue;
      seen.add(g.id);
      matchPicker.add(new Option(day(g)+' · '+g.id,g.id));
    }
    if(!seen.has(match))match='';
    matchPicker.value=match;
    paint();
  }
  const time=el('input'),readout=el('strong'),ticks=box('mapTicks');
  Object.assign(time,{type:'range',min:5,max:60,step:5,value:5});
  time.setAttribute('aria-label','Minuto acumulado');
  for(let m=5;m<=60;m+=5)ticks.append(el('span',m));
  // El reloj solo avanza por iniciativa del usuario y conserva filtros y zoom.
  let timer=0;
  const play=action('▶ Reproducir',()=>{
    if(timer){pause();return;}
    if(+time.value===60){time.value=5;paint();}
    play.textContent='Ⅱ Pausar';
    timer=setInterval(()=>{
      if(!board.isConnected||document.hidden){pause();return;}
      time.stepUp();
      paint(true);
      if(+time.value===60)pause();
    },1200);
  },'action replay');
  function pause(){
    clearInterval(timer);timer=0;
    play.textContent=+time.value===60?'↻ Repetir':'▶ Reproducir';
  }
  time.oninput=()=>{pause();paint();};
  target.addEventListener('change',pause);
  target.addEventListener('pointerdown',e=>{if(!play.contains(e.target))pause();});
  board.addEventListener('click',pause);
  const timeline=box('mapTimeline',box('timeHead',play,readout),time,ticks);
  const field=(title,input)=>{const l=el('label',title);l.append(input);return l;};
  const teams=[['','Ambos lados'],['Azul','Equipo azul'],['Rojo','Equipo rojo']];
  if(points.some(p=>p.team==='N/D'))teams.push(['N/D','Sin lado registrado']);
  const filters=box('mapFilters',
    field('Jugador',selector('Jugador',[['','Todos los jugadores'],...standings.map(p=>[p.id,p.name])],'',v=>{player=v;options();})),
    field('Lado',selector('Lado',teams,'',v=>{team=v;options();})),
    field('Evento',selector('Evento',[['','Ambos eventos'],['KILL','Asesinatos'],['DEATH','Muertes']],'',v=>{type=v;paint();})),
    field('Partida',matchPicker));
  const minus=action('−',()=>focusAt(zoom/2)),plus=action('+',()=>focusAt(zoom*2));
  const scale=el('strong'),reset=action('Vista completa',()=>focusAt(1));
  minus.setAttribute('aria-label','Alejar');plus.setAttribute('aria-label','Acercar');
  const toolbar=box('mapZoom',minus,scale,plus,reset);
  const summary=el('div','','hint');
  const controls=box('mapControls',filters,coverage,el('p','Pulsa una zona para ampliarla. Arrastra para recorrer el mapa y pulsa un símbolo para consultar el evento.','hint'),detail);
  detail.setAttribute('aria-live','polite');
  function show(rows){
    detail.replaceChildren(...rows.sort((a,b)=>a.ms-b.ms).map(e=>el('div',names.get(e.player)+' · '+e.team+' · '+duration(Math.floor(e.ms/1000))+' · '+(e.type==='KILL'?'Asesinato':'Muerte')+' · '+e.id)));
    detail.scrollTop=0;
  }
  // La ventana de zoom es independiente del tiempo y de los filtros.
  function focusAt(level,u=x+.5/zoom,v=y+.5/zoom){
    zoom=Math.max(1,Math.min(8,level));
    const limit=n=>Math.max(0,Math.min(1-1/zoom,n));
    x=limit(u-.5/zoom);y=limit(v-.5/zoom);
    drawZone();
  }
  let drag=null;
  board.onpointerdown=e=>{
    if(zoom===1||!e.isPrimary||e.button!==0)return;
    drag={a:e.clientX,b:e.clientY,x,y,w:board.clientWidth,h:board.clientHeight};
  };
  let dragFrame=0;
  board.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    const dx=e.clientX-drag.a,dy=e.clientY-drag.b;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    board.setPointerCapture(e.pointerId);
    const start=drag;
    cancelAnimationFrame(dragFrame);
    dragFrame=requestAnimationFrame(()=>{
      if(board.isConnected)focusAt(zoom,start.x+(.5-dx/start.w)/zoom,start.y+(.5-dy/start.h)/zoom);
    });
  };
  board.onpointerup=board.onpointercancel=()=>{drag=null;};
  board.onpointerleave=()=>{if(!drag?.moved)drag=null;};
  board.onclick=e=>{
    if(e.target!==board||zoom!==1)return;
    const r=board.getBoundingClientRect();
    focusAt(2,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  };
  let filtered=[];
  function paint(advance=false){
    const minute=Number(time.value);
    readout.textContent='0:00 — '+minute+':00';
    time.setAttribute('aria-valuetext','Desde el inicio hasta el minuto '+minute);
    time.style.setProperty('--progress',100*(minute-5)/55+'%');
    const pool=points.filter(e=>(!player||e.player===player)&&(!team||team===e.team)&&(!match||e.id===match));
    filtered=pool.filter(e=>(!type||type===e.type)&&e.ms<=minute*60000);
    const total=new Set(games.filter(g=>matchesFilter(g)&&(!match||g.id===match)).map(g=>g.id)).size;
    coverage.textContent=new Set(pool.map(e=>e.id)).size+' de '+total+' partidas con eventos registrados';
    const kills=filtered.filter(e=>e.type==='KILL').length;
    label.replaceChildren(el('span','● '+kills+' asesinatos','mapKill'),el('span','✕ '+(filtered.length-kills)+' muertes','mapDeath'));
    drawZone(advance);
  }
  function drawZone(advance=false){
    const mobile=matchMedia('(max-width:760px),(pointer:coarse)').matches;
    const side=board.clientWidth<500?7:11;
    board.replaceChildren();detail.replaceChildren();
    board.style.backgroundSize=zoom*100+'%';
    board.style.backgroundPosition=zoom===1?'center':x*zoom*100/(zoom-1)+'% '+y*zoom*100/(zoom-1)+'%';
    board.style.touchAction=zoom===1?'pan-y':'none';
    board.style.cursor=zoom===1?'zoom-in':'grab';
    scale.textContent=zoom+'×';minus.disabled=reset.disabled=zoom===1;plus.disabled=zoom===8;
    const cells=new Map();
    let visible=0,pulses=0;
    for(const e of filtered){
      const u=(e.u-x)*zoom,v=(e.v-y)*zoom;
      if(u<0||u>=1||v<0||v>=1)continue;
      visible++;
      const col=Math.floor(u*side),row=Math.floor(v*side),key=row*side+col;
      if(!cells.has(key))cells.set(key,{col,row,u,v,events:[]});
      cells.get(key).events.push(e);
    }
    summary.textContent=visible+' de '+filtered.length+' eventos en vista';
    for(const cell of cells.values()){
      const {col,row,events:list}=cell;
      const n=list.length,k=list.filter(e=>e.type==='KILL').length;
      const marker=action(n>1?String(n):k?'●':'✕',()=>{
        if(n===1||zoom===8){show(list);return;}
        focusAt(zoom*2,x+(col+.5)/(zoom*side),y+(row+.5)/(zoom*side));
      },'pin '+(n>1?'cluster':k?'kill':'death'));
      marker.style.left=100*(n>1?(col+.5)/side:cell.u)+'%';
      marker.style.top=100*(n>1?(row+.5)/side:cell.v)+'%';
      marker.style.setProperty('--share',100*k/n+'%');
      if(advance&&intense()&&list.some(e=>e.ms>(+time.value-5)*60000)&&pulses++<(mobile?4:12))marker.classList.add('incoming');
      marker.dataset.count=n;
      marker.title=k+' asesinatos · '+(n-k)+' muertes';
      marker.setAttribute('aria-label',marker.title+' · '+(n>1&&zoom<8?'Ampliar':'Ver detalle'));
      board.append(marker);
    }
    if(!visible)board.append(el('span',filtered.length?'Sin eventos en esta zona':'Sin eventos hasta este minuto','mapEmpty'));
  }
  target.replaceChildren(box('mapViewport',timeline,box('mapHeader',label,toolbar),board,summary),controls);options();
}

const weeklyEnabled=!globalPage&&current.id==='c3';
const baseRoutes=sections(globalPage);
// El orden del menú y del teclado coincide con el de las rutas.
const routes=weeklyEnabled
  ? {clasificacion:baseRoutes.clasificacion,semanal:'Progresión Semanal',...baseRoutes}
  : baseRoutes;
async function weeklyView(){
  const target=box('weeklyTarget');
  content.append(target);
  try{
    // El resto de pestañas no descarga el gráfico ni solicita Rankings.
    const {mountWeekly}=await import('./weekly.js?v=3.1.3');
    if(target.isConnected)mountWeekly(target,demo);
  }catch{
    if(target.isConnected)target.append(el('p','No se pudo cargar la vista semanal. Recarga la página.','hint'));
  }
}
const defaultRoute=Object.keys(routes)[0];
const activeRoute=()=>Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):defaultRoute;
function go(route){
  if(route!==activeRoute()) location.hash=route;
  else render();
}
function editionURL(e){
  const u=new URL('index.html',location.href);
  u.searchParams.set('sc',e.id);
  if(params.has('demo'))u.searchParams.set('demo','1');
  if(!globalPage&&(activeRoute()!=='semanal'||e.id==='c3'))u.hash=activeRoute();
  return u.href;
}
let lastRoute;
function render(){
  const route=activeRoute();
  // Una actualización de datos en la misma sección no debe distraer al lector.
  if(route!==lastRoute&&intense()){
    requestAnimationFrame(()=>{if(activeRoute()===route)present();});
  }
  lastRoute=route;
  if(route==='semanal'&&content.querySelector('.weeklyTarget'))return;
  content.replaceChildren();
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+route)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  const main=route==='clasificacion';
  $('#compact').hidden=!main||!$('#podium').children.length;
  $('#podium').hidden=!main||compact||!$('#podium').children.length;
  $('#board').hidden=true;
  if(weeklyEnabled&&route==='semanal')return weeklyView();
  if(route==='ediciones')return historyCompare();
  if(globalPage&&route==='fama')return content.append(hallPodiums(hallCup()));
  if(route==='trofeos')return trophies();
  if(!standings.length){content.append(el('p','No hay participantes disponibles.','empty'));return;}
  if(main||route==='estadisticas'||route==='resumen'){
    analytics=route==='estadisticas';
    if(!main)content.append(summaryStats());
    if(analytics)content.append(statFilters(draw));
    if(main&&useDiff){
      const info=el('details','','scoreRule');
      info.append(el('summary','¿Cómo se calcula la puntuación?'),
        el('p',sc2?'Puntuación = LP finales − LP iniciales. Cada división equivale a 100 LP. Gana quien más LP gana durante el torneo. Los empates comparten puesto.':'Puntuación = LP actuales − (LP de la temporada anterior − '+current.adjustment+'). Gana quien tenga más puntos. Los empates comparten puesto.'),
        el('p','Abre la ficha de un jugador para ver su cálculo. El guion indica que falta algún rango.'));
      content.append(info);
      if(demo&&standings.some(p=>Number(p.place)>1))
        content.append(action('⇅ Simular adelantamiento',previewMove,'action raceDemo'));
    }
    if(main)showStage();
    if(main&&!games.length&&!errorsLoading)content.append(el('p',standings.length+' participantes confirmados · Sin partidas válidas de esta edición.','hint'));
    if(globalPage)content.append(el('p','Jugadores ordenados por su mejor rango de cierre.','hint'));
    if(!demo&&(globalPage||current.status==='closed')){
      const rule=globalPage||useDiff||analytics?'':'Orden por rango, división y LP de cierre. ';
      content.append(el('p',aggregate?totals(aggregate).games+' participaciones en la hoja histórica.':rule+games.length+' partidas válidas.','hint'));
      if(main&&sets[0]?.ranks.size){
        const diff=standings.filter(p=>p.rank?.officialGames!=null&&p.rank.officialGames!==p.games);
        if(diff.length){
          const note=el('details','','hint');
          note.append(el('summary','Diferencias con Ranking · '+diff.length+' jugadores'),
            el('p','Se conservan los puestos oficiales. Las estadísticas se calculan con las partidas válidas de DATA.'),
            grid(['Jugador','Partidas en Ranking','Partidas válidas'],diff.map(p=>[p.name,p.rank.officialGames,p.games])));
          content.append(note);
        }
      }
    }
    $('#board').hidden=false;draw();
    return;
  }
  if(route==='comparar')versus();
  if(route==='partidas')historyList();
  if(route==='mapa')combatMap();
  if(route==='campeones')content.append(champsView(aggregate?historyPicks(aggregate):byChampion(games)));

}
// Los efectos se ejecutan en el navegador. Una actualización de Sheets no repite la entrada.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let vivid=true;
try{vivid=localStorage.getItem('condal-motion')!=='soft';}catch{}
const intense=()=>vivid&&!reduced.matches;
function setupEffects(strip){
  const button=action('',()=>{
    vivid=!vivid;
    try{localStorage.setItem('condal-motion',vivid?'vivid':'soft');}catch{}
    sync();
    if(intense())present();
  });
  button.id='motionMode';
  strip.insertBefore(button,strip.lastChild);
  function sync(){
    document.body.classList.toggle('vivid',intense());
    button.textContent=reduced.matches?'Movimiento reducido':vivid?'✦ Efectos intensos':'✧ Efectos suaves';
    button.title=reduced.matches?'Preferencia del dispositivo':vivid?'Cambiar a efectos suaves':'Cambiar a efectos intensos';
    button.disabled=reduced.matches;
    button.setAttribute('aria-pressed',String(intense()));
    if(!intense()){
      document.querySelectorAll('.sparkField').forEach(n=>n.remove());
      document.querySelectorAll('.revealStage').forEach(n=>n.classList.remove('revealStage'));
    }
  }
  reduced.addEventListener('change',sync);
  sync();

  installMotion(countUp);
}

// Una ráfaga finita de pequeñas chispas. No hay un bucle activo en segundo plano.
function sparks(host,originX,originY){
  if(!host||!intense()||document.hidden)return;
  const width=host.clientWidth;
  if(!width)return;
  host.querySelector('.sparkField')?.remove();
  const field=box('sparkField');
  field.setAttribute('aria-hidden','true');
  field.style.setProperty('--origin-x',originX+'%');
  field.style.setProperty('--origin-y',originY+'%');
  const count=matchMedia('(max-width:760px),(pointer:coarse)').matches?6:16;
  for(let i=0;i<count;i++){
    const spark=el('i');
    const angle=Math.PI*2*i/count;
    const radius=(.25+Math.random()*.75)*Math.min(245,width*.44);
    spark.style.setProperty('--dx',Math.cos(angle)*radius+'px');
    spark.style.setProperty('--dy',Math.sin(angle)*radius*.66+'px');
    spark.style.animationDelay=Math.round(Math.random()*190)+'ms';
    field.append(spark);
  }
  host.append(field);
  setTimeout(()=>field.remove(),1300);
}
function present(){
  if(!intense())return;
  const panel=$('#podium');
  const targets=[panel,$('#board'),content].filter(n=>n&&!n.hidden);
  for(const node of targets)node.classList.add('revealStage');
  if(panel&&!panel.hidden){
    const first=panel.querySelector('.hero');
    sparks(first,27,first?.querySelector('.laurel')?40:63);
  }
  const hall=content.querySelector('.hallBanner');
  if(hall)sparks(hall,innerWidth<700?16:10,45);
  // Quitamos la clase para no repetir efectos al filtrar o actualizar datos.
  for(const node of targets){
    clearTimeout(node.revealTimer);
    node.revealTimer=setTimeout(()=>node.classList.remove('revealStage'),1400);
  }
}

function navigate(){
  // El modo viaja en el enlace. Una recarga reinicia también los filtros y cachés de datos.
  const switchMode=action(demo?'Salir de la demo':'Ver demo',()=>{
    const url=new URL(location.href);
    if(demo)url.searchParams.delete('demo');
    else url.searchParams.set('demo','1');
    location.assign(url.href);
  });
  switchMode.id='demoToggle';
  const strip=box('sourceStrip',el('span',demo?'DEMO · Jugadores y resultados ficticios':'Datos oficiales', 'sourceName'),switchMode);
  if(demo)strip.classList.add('simulated');
  $('.title').after(strip);
  setupEffects(strip);
  const button=$('#choose'),menu=$('#choices');
  button.textContent=(globalPage?'Ediciones':'SoloQ '+current.name)+' ▾';
  function toggle(open){
    menu.hidden=!open;button.setAttribute('aria-expanded',String(open));
  }
  button.onclick=()=>toggle(menu.hidden);
  for(const e of [...editions].reverse()){
    const a=el('a','SoloQ '+e.name);
    a.href=editionURL(e);
    a.append(el('small',e.status==='closed'?'Finalizado':countdown(e).parts?(Date.now()<Date.parse(e.start)?'Próximo':'En curso'):'En revisión'));
    if(!globalPage&&e===current)a.setAttribute('aria-current','page');
    menu.append(a);
  }
  document.addEventListener('click',e=>{if(!e.target.closest('.switch'))toggle(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){toggle(false);button.focus();}});
  if(params.has('demo'))$('#archive').search='?demo';
  for(const [key,title] of Object.entries(routes)){
    const a=el('a',title);a.href='#'+key;$('nav').append(a);
  }
  window.addEventListener('hashchange',()=>{
    dialog.close();
    if(!globalPage) [...menu.children].forEach((a,i)=>a.href=editionURL(editions.at(-1-i)));
    if(globalPage){
      if(sets.length){render();return;}
      refreshBoard();
      return;
    }
    render();
  });
  if(globalPage)return;
  const number=editions.indexOf(current)+1;
  $('h1').replaceChildren('SoloQ Challenge ',el('em',['I','II','III'][number-1]??number));
  document.title='Condal Esports · '+current.name;
  $('.date').textContent=current.start&&current.endExclusive?
    day({time:Date.parse(current.start)})+' — '+day({time:Date.parse(current.endExclusive)-1}):'Resultados finales';
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{clockVisible=entry.isIntersecting;}).observe($('#clock'));
  }
  document.addEventListener('visibilitychange',tick);
  tick();setInterval(tick,1000);
}
// Conservamos el texto final para lectores de pantalla y para cambios de modo a mitad de animación.
function countUp(nodes){
  const items=[];
  for(const node of nodes){
    node.finishCount?.();
    const text=node.textContent;
    if(!/^[+−-]?[0-9.]+$/.test(text))continue;
    const value=Number(text.replaceAll('.','').replace('−','-'));
    if(!Number.isSafeInteger(value)||!value)continue;
    const layer=el('span',text,'rollingValue');
    layer.setAttribute('aria-hidden','true');
    node.replaceChildren(el('span',text,'fixedValue'),layer);
    node.classList.add('counting');
    const finish=()=>{node.textContent=text;node.classList.remove('counting');delete node.finishCount;};
    node.finishCount=finish;
    items.push({node,value,layer,finish,plus:text.startsWith('+')});
  }
  const start=performance.now(),duration=matchMedia('(max-width:760px),(pointer:coarse)').matches?380:650;
  let previous=-Infinity;
  function frame(now){
    const t=intense()&&!document.hidden?Math.min(1,Math.max(0,(now-start)/duration)):1;
    // Un contador de texto no necesita una escritura por refresco de pantalla.
    if(t<1&&now-previous<40){requestAnimationFrame(frame);return;}
    previous=now;
    let active=false;
    for(const {node,value,layer,finish,plus} of items){
      if(node.finishCount!==finish||!node.isConnected)continue;
      if(t===1){finish();continue;}
      active=true;
      layer.textContent=(plus?'+':'')+format(Math.round(value*(1-(1-t)**3)));
    }
    if(active)requestAnimationFrame(frame);
  }
  if(items.length)requestAnimationFrame(frame);
}

// Solo comparamos dos lecturas completas de esta misma sesión del SC3.
let previousPlaces=null;
function positions(){
  return new Map(standings.filter(p=>p.place!=='—').map(p=>[p.id,Number(p.place)]));
}
function moves(before,oldY){
  const rows=[...document.querySelectorAll('#board tbody tr[data-player]')];
  const top=intense()?rows.map(row=>row.getBoundingClientRect().top):[];
  const now=positions();
  rows.forEach((row,i)=>{
    const id=row.dataset.player;
    const delta=before.get(id)-now.get(id);
    row.cells[0].querySelector('.changePlace')?.remove();
    if(!delta)return;
    const tag=el('span',(delta>0?'▲':'▼')+Math.abs(delta),'changePlace '+(delta>0?'up':'down'));
    tag.title='Puesto anterior · '+before.get(id);
    row.cells[0].append(tag);
    if(!intense()||!row.animate)return;
    const dy=oldY.get(id)-top[i]||0;
    if(innerWidth<=760){play(row,[{opacity:.3},{opacity:1}],'enter');return;}
    play(row,[{transform:'translateY('+dy+'px)',opacity:.55},
      {transform:'none',opacity:1}],'sweep');
  });
}
function previewMove(){
  const rows=[...document.querySelectorAll('#board tbody tr[data-player]')];
  const before=positions();
  const a=rows[0],b=rows.find(r=>before.get(r.dataset.player)>1);
  if(!a||!b)return;
  const left=a.dataset.player,right=b.dataset.player;
  const y=new Map([[left,b.getBoundingClientRect().top],[right,a.getBoundingClientRect().top]]);
  before.set(left,before.get(right));before.set(right,1);
  moves(before,y);
}

async function refreshBoard(){
  const version=++revision;
  // Una petición iniciada antes del torneo no debe aceptar filas de prueba
  // aunque la respuesta llegue después de medianoche.
  const requestedAt=Date.now();
  const scope=globalPage?editions.filter(e=>e.status==='closed'||(!demo&&phase(e,requestedAt)!=='Pendiente de inicio')):[current];
  const live=globalPage&&!demo;
  // Los CSV individuales solo aportan detalles y cierres. El resumen nunca se
  // concatena con esas partidas, pues las mismas participaciones contarían dos veces.
  const requests=scope.map(e=>{
    const archived=live&&e.status==='closed'&&sets.find(s=>s.edition.id===e.id&&!s.rankError&&s.games.length);
    return archived?Promise.resolve(archived):dataset(e);
  });
  const remote=live?fetch(historyURL,{cache:'no-store',signal:AbortSignal.timeout(15000)})
      .then(response=>{if(!response.ok)throw Error('HTTP '+response.status);return response.text();})
      .then(csv=>readHistory(csv,editions,requestedAt)).catch(()=>null):null;
  const details=Promise.allSettled(requests);
  // El archivo queda navegable aunque Sheets tarde en responder.
  if(live&&!sets.length){
    const local=await Promise.allSettled(requests.filter((_,i)=>scope[i].status==='closed'));
    if(version!==revision)return;
    sets=local.filter(r=>r.status==='fulfilled').map(r=>r.value);
    games=sets.flatMap(s=>s.games);
    standings=roster(sets,true);
    $('#status').textContent='Consultando Sheets…';
    $('#notice').textContent='Vista provisional del archivo local mientras se actualiza el histórico.';
    render();
  }
  const [loaded,history]=await Promise.all([details,remote]);
  if(version!==revision)return;
  const errors=[];
  const available=[];
  loaded.forEach((result,i)=>{
    const edition=scope[i];
    if(result.status==='fulfilled')available.push(result.value);
    else{
      const cached=sets.find(s=>s.edition.id===edition.id);
      if(cached)available.push(cached);
      else if(edition.accounts.length)available.push({edition,games:[],names:players,ranks:new Map(),issues:[]});
      const message=edition.status==='closed'&&!demo
        ?'No se pudo leer el archivo local. Comprueba data/archive/ · '+result.reason.message
        :result.reason.message;
      errors.push(code(edition)+' · '+message+(cached?' (datos anteriores)':''));
    }
  });
  if(live){
    if(history){
      lastRead=Date.now();
      aggregate=history;
    }else{
      // Conservar solo las filas ya validadas, nunca reinterpretar el CSV de pruebas.
      errors.push(aggregate?'Histórico sin conexión · Última lectura '+new Date(lastRead).toLocaleTimeString('es-ES'):
        'Histórico no disponible · Se muestran las partidas individuales disponibles.');
    }
  }
  errorsLoading=errors.length>0;
  sets=available;
  for(const s of sets){
    if(s.rankError)errors.push(code(s.edition)+' · rangos no disponibles');
  }
  $('#status').textContent=demo?'Modo demo':errors.length?'Revisar datos':aggregate?'Sheets · '+new Date(lastRead).toLocaleTimeString('es-ES'):scope.every(e=>e.status==='closed')?'Archivo local':'Actualizado '+new Date().toLocaleTimeString('es-ES');
  $('#notice').textContent=errors.join(' / ');
  if(live){
    // No reiniciar filtros, paginación ni comparativas si la hoja no ha cambiado.
    const signature=JSON.stringify([phase(current),aggregate,sets.map(s=>[s.edition.id,
      s.edition.status==='closed'?[s.games.length,s.rankError]:s.games])]);
    if(signature===lastSignature)return;
    lastSignature=signature;
  }
  // Solo un cierre oficial puede aparecer en «Mejor cierre» y en el podio.
  const source=globalPage?sets.map(s=>s.edition.status==='closed'?s:{...s,ranks:new Map()}):sets;
  games=source.flatMap(s=>s.games);
  standings=roster(source,globalPage);
  if(aggregate)applyHistory(standings,aggregate);
  if(!globalPage) podium(standings);
  $('#note').textContent=standings.some(p=>Object.values(p.coverage).some(n=>n<p.games))?'Cobertura parcial. Consulta cada ficha para ver el detalle.':'';
  if(aggregate)$('#note').textContent+=' Los totales proceden de Sheets. Las partidas, la evolución y las rachas usan registros individuales que excluyen partidas de menos de 3 minutos.';
  const track=useDiff&&!demo&&current.status!=='closed'&&!errors.length;
  if(track&&!sets[0].issues.length){
    if(lastSnapshot){
      const updates=highlights(lastSnapshot,standings);
      if(updates.length)news=updates;
    }
    lastSnapshot=standings;
  }
  const onBoard=activeRoute()==='clasificacion';
  const oldY=track&&onBoard&&previousPlaces&&intense()?new Map([...document.querySelectorAll('#board tbody tr[data-player]')].map(row=>[row.dataset.player,row.getBoundingClientRect().top])):new Map();
  if(globalPage&&dialog.open){
    dialog.addEventListener('close',()=>render(),{once:true});
    return;
  }
  if(dialog.open)dialog.close();
  render();
  if(track){
    const now=positions();
    if(onBoard&&previousPlaces&&now.size===previousPlaces.size&&[...now.keys()].every(id=>previousPlaces.has(id)))
      moves(previousPlaces,oldY);
    previousPlaces=now;
  }

}
$('#compact').onclick=()=>{
  const panel=$('#podium');
  compact=!compact;panel.hidden=compact;
  if(!panel.hidden)present();
  $('#compact').textContent=panel.hidden?'Mostrar podio ↓':'Ocultar podio ↑';
};
function setTheme(light){
  document.body.classList.toggle('light',light);
  $('#theme').textContent=light?'☾':'☀';
  try{localStorage.setItem('condal-theme',light?'light':'dark');}catch{}
}
try{setTheme(localStorage.getItem('condal-theme')==='light');}catch{}
$('#theme').onclick=()=>setTheme(!document.body.classList.contains('light'));
const atmosphere=box('atmosphere');
atmosphere.setAttribute('aria-hidden','true');
for(let i=0;i<12;i++){
  const mote=el('i');
  mote.style.cssText='left:'+((i*37+3)%100)+'%;top:'+((i*23+9)%93)+'%;animation-delay:'+i*85+'ms';
  atmosphere.append(mote);
}
document.body.prepend(atmosphere);
navigate();
$('#status').textContent='Cargando…';
if(weeklyEnabled&&activeRoute()==='semanal')render();
refreshBoard();
if(!demo&&globalPage){
  let state=phase(current),lastAttempt=Date.now(),pending=false;
  function checkHistory(){
    const now=Date.now(),next=phase(current,now);
    if(next!==state){
      state=next;
      pending=true;
    }
    const interval=state==='En curso'?60000:refreshMs;
    if(document.hidden||dialog.open)return;
    if(pending||now-lastAttempt>=interval){
      pending=false;
      lastAttempt=now;
      refreshBoard();
    }
  }
  // Vigilar el reloj no implica descargar la hoja en cada comprobación.
  setInterval(checkHistory,5000);
  document.addEventListener('visibilitychange',checkHistory);
  dialog.addEventListener('close',checkHistory);
}else if(!demo&&current.status!=='closed'){
  setInterval(()=>{
    if(!document.hidden&&!dialog.open&&['clasificacion','estadisticas'].includes(activeRoute()))refreshBoard();
  },refreshMs);
}
