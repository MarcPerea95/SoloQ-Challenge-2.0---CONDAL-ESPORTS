import test from 'node:test';
import assert from 'node:assert/strict';

// Prueba sin red de los controladores. No evalúa la composición gráfica.
class Node {
  children=[];
  dataset={};
  classList={toggle() {},contains(){return false;}};
  append(...items){this.children.push(...items);}
  prepend(item){this.children.unshift(item);}
  replaceChildren(...items){this.children=items;}
  setAttribute(key,value){this[key]=value;}
  add(){const node=new Node();this.append(node);return node;}
  createTHead(){return this.add();}
  createTBody(){return this.add();}
  insertRow(){return this.add();}
  insertCell(){return this.add();}
  showModal(){this.open=true;}
  getContext(){return new Proxy({},{get:()=>()=>({addColorStop(){}})});}
}
test('Demo actual y archivo aislado con ficha de jugador',async()=>{
 globalThis.location={search:'?demo'};
 globalThis.Image=class {};
 globalThis.fetch=async()=>{throw Error('offline');};
 globalThis.setInterval=()=>{};
 for(const page of ['current','archive']){
   const nodes={};
   const get=k=>nodes[k]??=new Node();
   globalThis.document={body:{dataset:{page}},links:[],documentElement:new Node(),querySelector:get,createElement:()=>new Node()};
   get('#sort').value='rank';
   await import('../js/app.js?'+page);
   await new Promise(resolve=>setImmediate(resolve));
   const rows=()=>get('#results').children[0].children[1].children;
   assert.equal(rows().length,6);
   rows()[0].children[1].children[0].onclick();
   assert.ok(get('dialog').open);
   if(page==='archive'){
     assert.equal(get('#tabs').children.length,3);
     get('#tabs').children[1].onclick();
     await new Promise(resolve=>setImmediate(resolve));
     assert.equal(rows().length,5);
   }
 }
});
