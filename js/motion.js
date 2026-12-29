// La animación es opcional: todos los estados finales existen sin efectos.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width:760px), (pointer:coarse)');
const mouse=matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');
const strong=()=>!reduced.matches&&document.body.classList.contains('vivid');
const running=new Set();
let tokens;
function readTokens(){
  const css=getComputedStyle(document.documentElement);
  const ms=name=>parseFloat(css.getPropertyValue('--'+name));
  tokens={enter:ms('enter'),shift:ms('shift'),tap:ms('tap'),sweep:ms('sweep'),
    out:css.getPropertyValue('--ease-out').trim(),in:css.getPropertyValue('--ease-in').trim()};
}
compact.addEventListener('change',readTokens);
export function play(node,frames,time='shift',delay=0){
  if(!node?.animate||reduced.matches||document.hidden)return null;
  const effect=node.animate(frames,{duration:tokens[time],delay,easing:time==='tap'?tokens.in:tokens.out,fill:'backwards'});
  running.add(effect);
  effect.finished.then(()=>running.delete(effect),()=>running.delete(effect));
  return effect;
}

// Un segundo toque invierte el cierre pendiente en vez de dejar un panel bloqueado.
const closing=new WeakMap();
export function unfold(node){
  const old=closing.get(node);
  closing.delete(node);
  old?.cancel();
  play(node,[{opacity:0,transform:'translateY(-7px) scaleY(.95)'},{opacity:1,transform:'none'}]);
}
export function fold(node,commit){
  if(closing.has(node)){unfold(node);return;}
  const effect=play(node,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6px) scaleY(.97)'}],'tap');
  if(!effect){commit();return;}
  closing.set(node,effect);
  const end=()=>{
    if(closing.get(node)!==effect)return;
    closing.delete(node);
    commit();
  };
  effect.finished.then(end,end);
}
function disclosures(){
  document.addEventListener('click',e=>{
    const heading=e.target.closest('details > summary');
    if(!heading||e.defaultPrevented||e.target.closest('a,button,input,select'))return;
    const panel=heading.parentNode;
    if(!panel.matches('.scoreRule,.scoreBreakdown,.honor details'))return;
    e.preventDefault();
    let body=panel.querySelector(':scope > .disclosureBody');
    if(!body){
      body=document.createElement('div');
      body.className='disclosureBody';
      body.append(...[...panel.children].filter(n=>n!==heading));
      panel.append(body);
    }
    if(panel.open)fold(body,()=>{panel.open=false;});
    else{panel.open=true;unfold(body);}
  });
}

// El texto nunca está oculto a la espera de un observador. Solo se anima la primera entrada.
function entrances(count){
  if(!('IntersectionObserver' in window))return;
  const selector='.honor,.editionCard,.track i,.pct i,#content .metric,.hero .eloDiff,.statGroup,.playerLine,#board tbody tr[data-player]';
  const seen=new WeakSet();
  const io=new IntersectionObserver(entries=>{
    const counters=[];
    let cards=0,bars=0;
    for(const entry of entries){
      const n=entry.target;
      if(!entry.isIntersecting||!n.isConnected)continue;
      io.unobserve(n);seen.add(n);
      if(!strong()||document.hidden)continue;
      if(n.matches('.track i,.pct i')){
        if(bars++<(compact.matches?4:12))play(n,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],'sweep');
        continue;
      }
      if(n.matches('.eloDiff')){counters.push(n);continue;}
      if(cards++>=(compact.matches?3:8))continue;
      const row=n.matches('tr');
      // En la tabla móvil la segunda columna es sticky. No transformamos su fila.
      const first=row&&compact.matches?{opacity:.55}:{opacity:.42,transform:'translateY(12px)'};
      play(n,[first,{opacity:1,transform:'none'}],'enter',(cards-1)*(compact.matches?24:38));
      if(n.matches('.honor,.metric')){
        const value=n.querySelector('.honorMetric b,.metric b');
        if(value)counters.push(value);
      }
    }
    if(counters.length)count(counters.slice(0,compact.matches?3:8));
  },{threshold:0.08});
  function visit(root,add){
    if(root.nodeType!==1||root.matches('.pin,.sparkField,.counting,.fixedValue,.rollingValue'))return;
    const handle=n=>{if(!add)io.unobserve(n);else if(!seen.has(n))io.observe(n);};
    if(root.matches(selector))handle(root);
    root.querySelectorAll(selector).forEach(handle);
  }
  // Las pestañas reemplazan nodos completos. Liberamos los observados que desaparecen.
  const changes=new MutationObserver(records=>{
    for(const r of records){
      if(r.target.closest('.rift,.sparkField,.counting'))continue;
      r.removedNodes.forEach(n=>visit(n,false));
      r.addedNodes.forEach(n=>visit(n,true));
    }
  });
  for(const root of document.querySelectorAll('#board,#content,#podium,dialog article')){
    visit(root,true);
    changes.observe(root,{childList:true,subtree:true});
  }
}

function parallax(){
  let frame=0,active=null;
  function reset(){
    cancelAnimationFrame(frame);frame=0;
    active?.style.removeProperty('--pan-x');
    active?.style.removeProperty('--pan-y');
    active=null;
  }
  mouse.addEventListener('change',reset);
  reduced.addEventListener('change',reset);
  window.addEventListener('blur',reset);
  document.addEventListener('pointerout',e=>{
    if(active&&!active.contains(e.relatedTarget))reset();
  },{passive:true});
  document.addEventListener('pointermove',e=>{
    if(!mouse.matches||e.pointerType!=='mouse'||!strong()||e.buttons)return;
    const target=e.target.closest('.hero,.hallBanner');
    if(!target)return;
    if(active!==target){reset();active=target;}
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if(!strong()||!target.isConnected)return;
      const r=target.getBoundingClientRect();
      if(!r.width||!r.height)return;
      const offset=(v,max)=>Math.max(-max,Math.min(max,(v-.5)*2*max))+'px';
      target.style.setProperty('--pan-x',offset((e.clientX-r.left)/r.width,9));
      target.style.setProperty('--pan-y',offset((e.clientY-r.top)/r.height,5));
    });
  },{passive:true});
}
export function installMotion(count){
  readTokens();
  disclosures();
  entrances(count);
  parallax();
  const stop=()=>{for(const effect of running)effect.cancel();};
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  document.querySelector('#motionMode').addEventListener('click',()=>{if(!strong())stop();});
}
