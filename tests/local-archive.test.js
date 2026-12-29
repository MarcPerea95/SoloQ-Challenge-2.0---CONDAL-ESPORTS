import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {archive} from '../js/config.js';
import {dataset,eventsFor,roster} from '../js/seasons.js';

test('SC1 y SC2 funcionan con los CSV incluidos, sin Google Sheets',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    const local=new URL(url);
    assert.equal(local.protocol,'file:');
    return new Response(await readFile(local));
  });
  const sets=await Promise.all(archive.map(dataset));
  assert.deepEqual(sets.map(s=>s.games.length),[556,292]);
  assert.deepEqual(sets.map(s=>s.remakes),[15,5]);
  for(const s of sets){
    assert.equal(s.ranks.size,7);
    assert.equal(s.issues.length,0);
    assert.equal(roster([s])[0].name,'Laion');
  }
  // Secuencias de izquierda a derecha, con la última partida al final.
  const form=set=>Object.fromEntries(roster([set]).map(p=>[p.id,p.recent.join('')]));
  assert.deepEqual(form(sets[0]),{dugun:'DVDVV',laion:'VVDDV',juanjo:'VVVDD',marc:'DVDDD',sito:'DDDDD',laia:'VVDVD',iker:'DVDDD'});
  assert.deepEqual(form(sets[1]),{iker:'DDVDD',dugun:'VDDDV',marc:'DDVVV',maki:'VDVVV',laion:'DDDDV',sito:'VDDDD',juanjo:''});
  for(const set of sets)assert.deepEqual(form(set),form({...set,games:[...set.games].reverse()}));
  assert.equal(roster(sets,true).length,8);
  const events=await eventsFor(sets[1]);
  assert.equal(events.length,3228);
  assert.equal(events.filter(e=>e.type==='KILL').length,1508);
});
