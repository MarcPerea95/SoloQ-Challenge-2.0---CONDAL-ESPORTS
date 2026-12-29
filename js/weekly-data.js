import {matrix} from './io.js?v=3.1.3';
import {current,players} from './config.js';

const url=new URL(current.matches);
url.searchParams.set('gid','1081980457');
export const rankingsURL=url.href;
export const names=current.accounts.map(a=>players[a.playerId]);
export const metrics=[
  ['Dmg/min','Daño por minuto','DPM',25],
  ['Games','Partidas','PJ',2],
  ['Kills','Asesinatos','Kills',10],
  ['CS/min','CS por minuto','CS/min',0.5],
  ['Gold/min','Oro por minuto','Oro/min',10],
  ['Vision score','Visión','Visión',50]
];
export const weeks=[0,1,2,3];
const normalize=s=>s.trim().normalize('NFC').toLowerCase();
const ids=new Map(names.map((name,i)=>[normalize(name),i]));
const empty=()=>metrics.map(()=>names.map(()=>weeks.map(()=>null)));
function numeric(s){
  if(!s||!/^\d+(?:\.\d{3})*(?:,\d+)?$/.test(s))return null;
  const n=Number(s.replaceAll('.','').replace(',','.'));
  return Number.isFinite(n)?n:null;
}

// Rankings repite cabeceras a ambos lados. Solo leemos bloques «# | Player»,
// nunca el total acumulado ni los bloques de campeón o campeón-jugador.
export function readWeekly(csv){
  const rows=matrix(csv),data=empty(),seen=new Set();
  for(const [r,row] of rows.entries()){
    for(const [col,field] of row.entries()){
      if(field!=='Player'||row[col-1]!=='#'||!weeks.every(w=>row[col+w+1]==='Week '+(w+1)))continue;
      const m=metrics.findIndex(([key])=>key===row[col+5]);
      if(m<0)continue;
      seen.add(m);
      for(const line of rows.slice(r+1)){
        if(line[col]==='Player'||line[col-1]==='#')break;
        const id=ids.get(normalize(line[col]||''));
        if(id===undefined)continue;
        data[m][id]=weeks.map(w=>numeric(line[col+w+1]));
      }
    }
  }
  if(!seen.has(1))throw Error('Falta el bloque semanal de partidas');
  // Un cero en asesinatos sí cuenta si se jugó. Una semana sin actividad no se clasifica.
  names.forEach((_,i)=>weeks.forEach(w=>{
    if(!(data[1][i][w]>0))for(const metric of data)metric[i][w]=null;
  }));
  return data;
}
export function place(values,index){
  const n=values[index];
  return n==null?null:1+values.filter(x=>x!=null&&x>n).length;
}

// Muestra de diseño independiente del CSV provisional.
export function sampleWeekly(){
  const damage=[[590,715,650,840],[815,745,780,735],[530,570,675,690],[695,620,740,720],
    [630,590,610,645],[550,650,700,682],[725,655,815,795],[435,505,545,585],[560,695,725,770]];
  return metrics.map((_,m)=>names.map((_,i)=>weeks.map(w=>{
    const d=damage[i%damage.length][w],g=8+(7*i+11*w)%19;
    return [d,g,Math.round(g*d/92),Math.round((d/110+i%3)*10)/10,Math.round(230+d*.26+i%4*11),g*(16+(i*4+w*3)%23)][m];
  })));
}
