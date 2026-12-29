import test from 'node:test';
import assert from 'node:assert/strict';
import {names,readWeekly,place,sampleWeekly,rankingsURL} from '../js/weekly-data.js';

const csv=[
  '#,Player,Week 1,Week 2,Week 3,Week 4,Games,,#,Player,Week 1,Week 2,Week 3,Week 4,Dmg/min',
  '1,Maki,6,0,3,0,9,,1,Laia,"1.023,50",522,0,0,910',
  '2,Laia,2,5,0,0,7,,2,Maki,510,0,620,0,560',
  '#,Player,Week 1,Week 2,Week 3,Week 4,Kills,,Champ,-,Player,Week 1,Week 2,Week 3,Week 4,Kills',
  '1,Laia,0,12,0,0,12,,Gwen,-,Laia,55,80,0,0,135',
  '2,Maki,5,0,#N/A,0,5'
].join('\r\n');
test('Rankings asocia cada bloque por jugador y conserva los decimales españoles',()=>{
 const d=readWeekly(csv);
 assert.deepEqual(d[0][names.indexOf('Laia')],[1023.5,522,null,null]);
 assert.deepEqual(d[0][names.indexOf('Maki')],[510,null,620,null]);
 assert.equal(new URL(rankingsURL).searchParams.get('gid'),'1081980457');
});
test('Cero real, ausencia y columnas de campeón se distinguen',()=>{
 const d=readWeekly(csv);
 assert.deepEqual(d[2][names.indexOf('Laia')],[0,12,null,null]);
 assert.deepEqual(d[2][names.indexOf('Maki')],[5,null,null,null]);
 assert.deepEqual(d[2][names.indexOf('Julia')],[null,null,null,null]);
});
test('No se usan cifras acumuladas cuando no hay semanas publicadas',()=>{
 const noWeeks=csv.replace('6,0,3,0','0,0,0,0').replace('2,5,0,0','0,0,0,0');
 assert.ok(readWeekly(noWeeks).flat(2).every(v=>v===null));
 assert.throws(()=>readWeekly('<html>error</html>'));
});
test('Los empates comparten posición y los ausentes no obtienen puesto',()=>{
 const values=[13,13,null,0,2];
 assert.deepEqual(values.map((_,i)=>place(values,i)),[1,1,null,4,3]);
});
test('La demo permite comparar a los nueve jugadores en seis métricas y cuatro semanas',()=>{
 const demo=sampleWeekly();
 assert.equal(demo.length,6);
 assert.ok(demo.every(m=>m.length===9&&m.every(r=>r.length===4&&r.every(Number.isFinite))));
});
