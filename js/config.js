// Cada cuenta se registra en su edición. El playerId persiste aunque cambie el nick.
export const players = {
  dugun:'Dügün', laion:'Laion', marc:'Marc', maki:'Maki',
  sito:'Sito', walid:'Walid', iker:'Iker', laia:'Laia', juanjo:'Juanjo',
  juliazilian:'Julia'
};
// El identificador de cuenta pertenece al torneo. El PUUID puede quedarse en la hoja privada.
const sc3Accounts = [
  ['dugun','Käsilllas#EUW','1fc24dd49a3e8fd5808855cb47822a1cfdfa690761a4e642a3b0ae6aa7cf28a7',627],
  ['laion','Laionsito#EUW','a10e0d53eb848822bf11741848039cc6735166a9e084d835bf5a905e572abf6a',3545],
  ['marc','FableDot#EUW','af0aac67d4f3634c006a6f756fec0a30475ec5f908cca7e9dd45fb9a93720754',3381],
  ['maki','Maki#14030','cc41b5fe17717cf1460b900f9d252dc5324fa0784b3b6edbc8fa67f27ff5922b',3535],
  ['sito','Palasito#SPAIN','134923e76eb3f69a24028b42cdb8431e49963a1dbf1b837514c6c160cba85f2e',6582],
  ['walid','Dyvern#Xen','e445233fb9d42e20dd5d854e0c9fa161048fca941830025e8a37bbdaa58f9d9f',3366],
  ['iker','XxComando#EUW','f680f124622849f84a50a614256ee99fd54276482508a31c82b555bf77aa48ea',1637],
  ['laia','JustLαιαッ#queen','0a42ef6f131c3e117c77a775b292d06685b4c61714a5dedc3e735bab8acaf12b',6090],
  ['juliazilian','juliazilian#2803','6f0c0dd61ea1bec3ee8c6f516992b5f00a424b90c505419e4ff135046ca3547c',7249]
].map(([playerId,riotId,puuidHash,profileIconId])=>({
  playerId, riotId, puuidHash, profileIconId, accountId:'c3-'+playerId,
  aliases:[...new Set([players[playerId],riotId,riotId.split('#')[0]])]
}));
// Las cuentas del archivo se identifican por edición aunque se repita el nick.
function closedEdition(n,rows,events=''){
  const id='c'+n;
  // Las ediciones cerradas se sirven desde el propio sitio, sin peticiones a Sheets.
  const base=new URL('../data/archive/sc'+n+'-',import.meta.url).href;
  return {id,name:'Challenge '+n,status:'closed',minSeconds:180,
    matches:base+'matches.csv',ranks:base+'ranking.csv',events:events?base+'events.csv':'',
    rankingFormat:n===2?'points':'tier',
    accounts:rows.map(([playerId,riotId,puuidHash])=>({
      playerId,riotId,puuidHash,accountId:id+'-'+playerId,aliases:[players[playerId],riotId]
    }))};
}
export const archive = [
  closedEdition(1,[
    ['laion','BarbAhridaddy#SPAIN','2601a9f1fd35bbf07b79df45dbbb2b286e664d475185f1dba6b9a91847d4554d'],
    ['dugun','Dugunsito#LGA','35c6784bcfb927d6bf0d0625fb2753c4a642233be1b365e06c120fac8d891c85'],
    ['juanjo','JuanchoCasalobas#BRO','9ad02e12cbce36b0004e6836bb69391ca0da0e2fb4abcfe3f924f03cf0eb75e3'],
    ['sito','Perro Sanchez#GEY','a3322ec2b5d5497f0e1985ffa7fe0444da840d95957f4a1629afdff25730d55f'],
    ['marc','FableD0t#EUW','c0d0eb9f78d1dc8683f6f2638813c81b7a89ad32448a85c523c279a58a0d2ab0'],
    ['iker','Makinoide#SPAIN','353b564f58d8eceec2a6657e561381a942975b8b980aa1cfd7d6efae3a57a328'],
    ['laia','JustRakan#koala','1697fba4f73c71df609d07361e3750973ccf185b34fd0da4d1356aacf1c004e6'],
  ]),
  closedEdition(2,[
    ['iker','Raeijin#EUW','b5955d74bf76256eac1656c3f486bb6596f880136b4fe5ccbaee3830a8bab4fc'],
    ['laion','Laionsito#EUW','a10e0d53eb848822bf11741848039cc6735166a9e084d835bf5a905e572abf6a'],
    ['dugun','Käsilllas#EUW','1fc24dd49a3e8fd5808855cb47822a1cfdfa690761a4e642a3b0ae6aa7cf28a7'],
    ['maki','Maki#14030','cc41b5fe17717cf1460b900f9d252dc5324fa0784b3b6edbc8fa67f27ff5922b'],
    ['sito','MrMai#PRO','180d91a978a9bc6edf9bf0a090ec741d508bd249c79fb5f9241336e139a97d5c'],
    ['juanjo','Overhaul#BRO'],
    ['marc','FableDot#EUW','af0aac67d4f3634c006a6f756fec0a30475ec5f908cca7e9dd45fb9a93720754'],
  ],true),
];
export const current = {
  id: 'c3', name: 'Challenge 3', status: 'active',
  start: '2027-01-07T00:00:00+01:00',
  endExclusive: '2027-02-01T00:00:00+01:00',
  singleAccount: true, minSeconds: 180,
  adjustment:400,
  // Referencia de la temporada anterior por playerId. No se actualiza con las partidas.
  initialRanks:{dugun:null,laion:null,marc:null,maki:null,sito:null,walid:null,iker:null,laia:null,juliazilian:null},
  accounts: sc3Accounts,
  matches: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQthAsTy4V6huWj4VLZ5aB8GLtkw93e2GF9AUKn-f1SEbFKIVntT3nga4mHW_csHrmqOuFdY9oSm-KN/pub?gid=596174264&single=true&output=csv', ranks: '',
  events: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQthAsTy4V6huWj4VLZ5aB8GLtkw93e2GF9AUKn-f1SEbFKIVntT3nga4mHW_csHrmqOuFdY9oSm-KN/pub?gid=1294569611&single=true&output=csv'
};
export const dragonVersion = '16.24.1';
export const refreshMs = 300000;
