// Paisaje propio con semilla fija para que no cambie al girar el móvil.
export function paint(canvas) {
  const ctx=canvas.getContext('2d');
  canvas.width=1800;canvas.height=420;
  let seed=5;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const sky=ctx.createRadialGradient(1310,186,20,1310,186,770);
  sky.addColorStop(0,'#83d8c6');sky.addColorStop(.4,'#23617a');sky.addColorStop(1,'#0c182b');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1800,420);
  ctx.fillStyle='#ffedbd';
  for(let n=0;n<130;n++) ctx.fillRect(random()*1800,random()*250,2,2);
  for(const radius of [82,104,142,148]) {
    ctx.beginPath();ctx.arc(1310,185,radius,0,Math.PI*2);
    ctx.strokeStyle='#ffdf9888';ctx.lineWidth=2;ctx.stroke();
    if(radius===82) ctx.fill();
  }
  for(const [index,color] of ['#327087','#20506a','#0d324b','#081d30'].entries()) {
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,420);
    for(let x=0;x<=1800;x+=5) {
      const y=235+index*59-Math.abs(x-1310)*.24+39*Math.sin(x/58+index*3)+15*Math.sin(x/17)+random()*12;
      ctx.lineTo(x,y);
      if(index>=2 && random()>.5) {
        const h=random()*65;
        ctx.lineTo(x+5,y-h);ctx.lineTo(x+11,y+4);
      }
    }
    ctx.lineTo(1800,420);ctx.fill();
  }
}
