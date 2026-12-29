import {differential,usesDifferential} from './score.js';
import {archive,current,players} from './config.js';
import {stats,compare,closed} from './core.js';
import {load,parse,linkAccounts} from './io.js';
import {champions} from './catalog.js';
import {examples} from './fixtures.js';

export const editions=[...archive,current];
export const home=editions.findLast(e=>e.status==='active') ?? editions.at(-1);
export const short=id=>id.replace(/^c/i,'SC');
export const demo=new URLSearchParams(globalThis.location?.search).has('demo');
export const official=sets=>sets.filter(s=>closed([s.edition]).length);
const icons=[1,6,9,12,16,20,23,28,2,3];
const ids=Object.fromEntries(Object.entries(champions).map(([id,name])=>[name,Number(id)]));

// En la demo generamos una sola vez las partidas. Tabla, perfiles y trofeos usan las mismas filas.
function simulate(edition){
  const n=editions.indexOf(edition)+1;
  const games=[],accounts=[],ranks=new Map(),names={},initialRanks={};
  const reference=[[5,2,85],[4,2,25],[3,1,45],[5,1,80],[4,3,20],
    [5,2,42],[4,0,60],[3,3,86],[4,3,90],[3,2,40]];
  examples.slice(0,Math.min(10,4+2*n)).forEach(([name,level,division,lp,w,l,recent,pool],i)=>{
    const player='p'+i,accountId=player+'-'+n;
    names[player]=name;
    const [startTier,startDiv,startLP]=reference[i];
    initialRanks[player]={level:startTier,div:startDiv,lp:startLP};
    accounts.push({accountId,playerId:player,profileIconId:icons[i]});
    const tier=n===3?level+2:1+(i+n)%4;
    ranks.set(player,{level:tier,div:4-division,lp:n===3?lp:(lp+n*9)%100,edition:edition.id});
    const total=n===3?w+l:16+n*6+i;
    let budget=n===3?w-[...recent].filter(x=>x==='V').length:Math.round(total*(.43+.03*((i+n)%7)));
    const picks=pool.split(' ');
    let seed=127+i*79+n*229;
    const random=max=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*max);};
    for(let k=0;k<total;k++){
      const left=total-k-(n===3?5:0);
      const win=left>0?random(left)<budget:recent[5-total+k]==='V';
      if(win) budget--;
      const champ=picks[k%10<6?0:k%10<9?1:2];
      games.push({player,accountId,edition:edition.id,id:accountId+'-'+k,win,
        time:Date.UTC(n===3?2027:2026,n===3?0:n===1?7:10,7,9+k*9),
        champion:ids[champ],seconds:1200+random(1300),role:['MID','TOP','ADC','MID','SUP','JUNGLE','TOP','ADC','JUNGLE','SUP'][i],
        kills:random(15),assists:random(20),deaths:random(12),damage:9000+random(27000),
        vision:random(53),cs:50+random(210),gold:7000+random(9500),pentas:random(150)===0?1:0,
        barons:random(2),dragons:random(4),towers:random(5),inhibitors:random(2),side:k%2?'Rojo':'Azul'});
      // Este generador independiente conserva los resultados al añadir nuevas métricas.
      const game=games.at(-1);
      let state=7919*n+379*i+37*k+1;
      const roll=max=>{state=state*48271%2147483647;return Math.floor(state*max/2147483647);};
      // Incluimos partidas largas para poder probar los últimos tramos del mapa.
      if(k%11===0) game.seconds=3500+roll(101);
      const minutes=game.seconds/60;
      const support=game.role==='SUP',jungler=game.role==='JUNGLE';
      game.physical=Math.floor(game.damage*(game.role==='ADC' ? .70 : .15)+roll(game.damage*.16));
      game.trueDamage=roll(Math.floor(game.damage*.1));
      game.magic=game.damage-game.physical-game.trueDamage;
      game.cs=Math.round(minutes*(support?1.1:5+roll(35)/10));
      game.jungle=Math.floor(game.cs*(jungler ? .82 : roll(10)/100));
      game.lane=game.cs-game.jungle;
      game.spent=game.gold-100-roll(1450);
      game.wards=4+roll(support?32:12);
      game.cleared=roll(support?15:7);
      game.vision=game.wards+2*game.cleared+roll(13);
      game.structures=game.towers*1200+roll(5000);
      game.epic=game.dragons*1600+game.barons*2500+roll(jungler?23000:9000);
      game.firstBlood=Number(game.kills>0&&roll(10)===0);
      game.firstTurret=Number(game.towers>0&&roll(9)===0);
      game.pentas=Number(game.kills>=5&&roll(90)===0);
      game.quadras=game.pentas+Number(game.kills>=4&&roll(40)===0);
      game.triples=game.quadras+Number(game.kills>=3&&roll(10)===0);
      game.doubles=game.triples+roll(1+Math.min(3,Math.floor((game.kills-3*game.triples)/2)));
      Object.assign(game,{q:35+roll(160),w:16+roll(90),e:18+roll(110),r:3+roll(14),
        summ1:1+roll(6),summ2:2+roll(jungler?22:6)});
    }
  });
  return {edition:{...edition,accounts,initialRanks},games,ranks,names,issues:[]};
}

export async function dataset(e){
  if(demo) return simulate(e);
  if(!e.matches) throw Error('CSV pendiente');
  return {...await load(e,players),names:players};
}
export function byChampion(games){
  const groups=new Map();
  for(const g of games){
    if(g.champion==null) continue;
    if(!groups.has(g.champion)) groups.set(g.champion,[]);
    groups.get(g.champion).push(g);
  }
  return [...groups].map(([id,rows])=>({name:champions[id]||'ID '+id,...stats(rows)}))
    .sort((a,b)=>b.games-a.games||b.wins-a.wins);
}
// Las hojas antiguas solo guardan el día. El orden de las filas cambia entre
// exportaciones, así que usamos el número de partida del servidor como aproximación.
// No usamos esta estimación para conceder trofeos de rachas.
export function matchOrder(a,b){
  const time=a.time-b.time;
  if(time||!a.legacy||!b.legacy)return time;
  const number=g=>Number(g.id?.match(/_(\d+)$/)?.[1]??0);
  return number(a)-number(b);
}

export function roster(sets,globalPage=false){
  const edition=!globalPage&&sets.length===1?sets[0].edition:null;
  const useDiff=usesDifferential(edition);
  const people=new Map();
  // El mismo playerId puede tener varias cuentas dentro del archivo.
  for(const set of sets){
    for(const a of set.edition.accounts){
      const id=a.playerId, rank=set.ranks.get(id);
      const entry=people.get(id)??{id,name:set.names[id],gamesList:[],editions:new Set(),accounts:new Set()};
      if(!entry.editions.has(set.edition.id)){
        entry.gamesList.push(...set.games.filter(g=>g.player===id));
        entry.editions.add(set.edition.id);
      }
      if(!globalPage||!a.rankingOnly)entry.accounts.add(a.riotId||a.gameName||a.accountId);
      entry.icon=rank?.profileIconId||a.profileIconId||entry.icon;
      if(rank && (!entry.rank||compare(rank,entry.rank)<0)) entry.rank=rank;
      people.set(id,entry);
    }
  }
  const list=[...people.values()];
  for(const p of list){
    p.gamesList.sort(matchOrder);
    const s=stats(p.gamesList), picks=byChampion(p.gamesList);
    Object.assign(p,s,{w:s.wins,l:s.losses,picks,pool:picks.slice(0,3).map(c=>c.name),
      recent:p.gamesList.slice(-5).map(g=>g.win?'V':'D'),
      percent:s.wr==null?'N/D':Math.round(s.wr)+'%'});
  }
  if(useDiff){
    for(const p of list){
      // En SC2 el punto de partida pertenece al propio registro de cierre.
      p.initial=p.rank?.initial??edition.initialRanks?.[p.id]??null;
      // Usar la salida acordada solo antes de jugar y con una carga válida.
      // Si ya hay partidas, una captura pendiente no equivale a Hierro IV.
      if(edition.id==='c3'&&p.initial&&!p.rank&&!p.games&&edition.status==='active'&&sets[0].rankError===false&&!sets[0].issues.length){
        p.rank={level:0,div:0,lp:0,starting:true};
      }
      Object.assign(p,differential(p.initial,p.rank,edition.id==='c3'?edition.adjustment:0));
    }
  }
  // Sin los dos rangos no hay puntuación. Un diferencial nulo no equivale a cero.
  const eligible=p=>useDiff?p.diff!=null:!!p.rank;
  const order=(a,b)=>useDiff?b.diff-a.diff:compare(a.rank,b.rank);
  list.sort((a,b)=>eligible(a)&&eligible(b)?order(a,b):Number(eligible(b))-Number(eligible(a)));
  let place=0;
  list.forEach((p,i)=>{
    if(eligible(p)&&(!i||order(list[i-1],p))) place=i+1;
    p.place=eligible(p)?String(place).padStart(2,'0'):'—';
  });
  return list;
}

function sum(p,...fields){
  if(!p.games||p.gamesList.some(g=>fields.some(key=>g[key]==null))) return null;
  return p.gamesList.reduce((n,g)=>n+fields.reduce((s,key)=>s+g[key],0),0);
}
const rules=[
  ['El grinder','Partidas jugadas',p=>p.games],
  ['Built different','Winrate (%)',p=>p.wr,3],
  ['KDA player','Mejor KDA',p=>p.coverage.kda===p.games?p.kda:null,3],
  ['El asesino','Kills por partida',p=>p.coverage.kills===p.games?p.kills/p.games:null,3],
  ['I am the danger','Daño a campeones por minuto',p=>p.coverage.damage===p.games?p.dpm:null,3],
  ['Immortal Demon King','Menos muertes por partida',p=>p.coverage.deaths===p.games?p.deaths/p.games:null,3,true],
  ['AFK','Más muertes por partida',p=>p.coverage.deaths===p.games?p.deaths/p.games:null,3],
  ['El ojo de dios','Visión media por partida',p=>p.coverage.vision===p.games?p.avgVision:null],
  ['One Trick Pony','Partidas con un mismo campeón',p=>p.picks[0]?.games],
  ['I main League of Legends','Campeones distintos',p=>p.picks.length||null],
  ['El Rey Midas','Oro por minuto',p=>sum(p,'gold')==null?null:sum(p,'gold')*60/p.gamesList.reduce((n,g)=>n+g.seconds,0),3],
  ['Matabestias','Dragones y barones',p=>sum(p,'dragons','barons')],
  ['911','Torres e inhibidores',p=>sum(p,'towers','inhibitors')],
  ['De 5 en 5','Pentakills',p=>sum(p,'pentas')||null],
  ['Precisión fatal','CS por minuto',p=>p.coverage.cs===p.games?p.csm:null,3],
  ['Racha imparable','Victorias consecutivas',p=>p.records[0]?.best]
];
export function awards(list){
  return rules.map(([title,desc,fn,min=1,low=false])=>{
    const candidates=list.filter(p=>p.games>=min && fn(p)!=null);
    const score=p=>fn(p)==='Perfecto'?Infinity:fn(p);
    const best=(low?Math.min:Math.max)(...candidates.map(score));
    const winners=candidates.filter(p=>score(p)===best);
    const ranking=candidates.sort((a,b)=>low?score(a)-score(b):score(b)-score(a))
      .map(player=>({player,value:fn(player)}));
    return {title,desc,min,winners,ranking,value:winners.length?fn(winners[0]):null};
  });
}

export async function eventsFor(set){
  if(demo){
    const points=[];
    for(const [i,g] of set.games.entries()){
      for(let j=0;j<g.kills+g.deaths;j++){
        const angle=i*17+j*1.23,r=400+(i*79+j*313)%2750;
        const center=[[2500,12000],[7200,7200],[12100,2900],[9800,4800],[5100,9600]][(i+j)%5];
        points.push({player:g.player,type:((j+i)%(g.kills+g.deaths))<g.kills?'KILL':'DEATH',id:g.id,
          x:center[0]+Math.cos(angle)*r,y:center[1]+Math.sin(angle)*r,ms:g.seconds*1000*(j+1)/(g.kills+g.deaths+1)});
      }
    }
    return points;
  }
  if(!set?.edition.events||!set.games.length) return [];
  const response=await fetch(set.edition.events,{signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw Error('No se pudo cargar KillEvents');
  const games=new Map(set.games.map(g=>[JSON.stringify([g.id,g.accountId]),g]));
  const seen=new Set(),points=[];
  // La fuente pública mide el tiempo en minutos decimales. El mapa utiliza ms.
  const input=await linkAccounts(parse(await response.text()),set.edition);
  for(const row of input){
    const r={...row,matchId:row.MatchID||row.matchId,eventId:row.eventID||row.eventId,
      timestampMs:row.timestampMs||(row.timestamp?String(Math.round(Number(row.timestamp.replace(',','.'))*60000)):'')};
    const game=games.get(JSON.stringify([r.matchId,r.accountId]));
    const key=JSON.stringify([r.matchId,r.accountId,r.eventId,r.type]);
    if(!game||!r.eventId||seen.has(key)||!['KILL','DEATH'].includes(r.type)) continue;
    const {x,y,timestampMs}=r;
    if(![x,y,timestampMs].every(v=>v && Number.isFinite(+v))||+timestampMs<0||+timestampMs>game.seconds*1000+1000)continue;
    seen.add(key);
    points.push({player:game.player,type:r.type,id:game.id,x:+x,y:+y,ms:+timestampMs});
  }
  return points;
}

export const sections=globalPage=>globalPage?
  {resumen:'Resumen',fama:'Salón de la Fama',trofeos:'Trofeos y logros',ediciones:'Comparar ediciones',comparar:'Comparar jugadores',campeones:'Campeones',partidas:'Partidas'}:
  {clasificacion:'Clasificación',estadisticas:'Estadísticas',campeones:'Campeones',comparar:'Comparar',mapa:'Mapa de combate',trofeos:'Trofeos',partidas:'Partidas'};
