// Escenario sintético separado de los resultados oficiales.
export const names={a:'Nébula',b:'Arden',c:'Kiro',d:'Vesper',e:'Senda',f:'Lumen'};
export function sample(edition) {
  const offset=Number(edition.id.at(-1));
  const accounts=Object.keys(names).slice(0,offset===1?5:6).map(playerId=>({playerId,accountId:playerId+offset}));
  const games=[], ranks=new Map();
  accounts.forEach(({playerId:player},i)=>{
    const label=['PLATINUM II','PLATINUM IV','GOLD I','GOLD III','SILVER I','SILVER III'][i];
    ranks.set(player,{label:label+' · '+(88-i*11-offset)+' LP',level:6-i,div:1,lp:88-i*11-offset,edition:edition.id});
    for(let n=0;n<34-i*3+offset;n++) {
      games.push({player,edition:edition.id,id:edition.id+player+n,time:Date.UTC(2024+offset,0,7,Math.floor(n*12)),seconds:1400+n*16,
        win:(n*7+i+offset)%13<8-i*.5,kills:(n*3+i)%14,deaths:(n+i*2)%9+1,assists:(n+3*i)%16,
        damage:13000+(n*2941+i*1024)%16000,cs:115+(n*17+i)%98,vision:offset===1?null:12+n%24,
        champion:[103,51,875,145,99,238][i],role:['MID','ADC','TOP','ADC','SUP','MID'][i]});
    }
  });
  return {games,ranks,edition:{...edition,accounts},issues:[]};
}
