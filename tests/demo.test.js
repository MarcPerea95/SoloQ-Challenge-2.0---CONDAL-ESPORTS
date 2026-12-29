import test from 'node:test';
import assert from 'node:assert/strict';

test('La demo funciona sin Sheets y conserva totales coherentes',async()=>{
  globalThis.location={search:'?demo'};
  const {editions,dataset,eventsFor,roster,awards,official}=await import('../js/seasons.js');
  const sets=await Promise.all(editions.map(dataset));
  assert.equal(official(sets).length,2);
  const sc3=sets.at(-1);
  assert.ok(awards(roster([sc3])).every(a=>a.winners.length));
  for(const set of sets){
    for(const g of set.games){
      assert.equal(g.lane+g.jungle,g.cs);
      assert.equal(g.physical+g.magic+g.trueDamage,g.damage);
      assert.ok(g.spent<=g.gold && g.pentas<=g.quadras && g.quadras<=g.triples && g.triples<=g.doubles);
    }
    const points=await eventsFor(set);
    assert.equal(points.length,set.games.reduce((n,g)=>n+g.kills+g.deaths,0));
    assert.ok(points.some(p=>p.ms>55*60000));
  }
});
