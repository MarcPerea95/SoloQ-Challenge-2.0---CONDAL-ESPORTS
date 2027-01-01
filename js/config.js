// Cada cuenta se registra en su edición. El playerId persiste aunque cambie el nick.
export const players = {
  dugun: 'Dügün',
  laion: 'Laion',
  marc: 'Marc',
  maki: 'Maki',
  sito: 'Sito',
  walid: 'Walid',
  iker: 'Iker',
  laia: 'Laia',
  juanjo: 'Juanjo',
  juliazilian: 'Julia',
};
// Las ediciones comparten propietarios, pero cada una selecciona sus inscritos.
const owners = {
  'Käsilllas#EUW': ['dugun', '1fc24dd49a3e8fd5808855cb47822a1cfdfa690761a4e642a3b0ae6aa7cf28a7'],
  'Laionsito#EUW': ['laion', 'a10e0d53eb848822bf11741848039cc6735166a9e084d835bf5a905e572abf6a'],
  'FableDot#EUW': ['marc', 'af0aac67d4f3634c006a6f756fec0a30475ec5f908cca7e9dd45fb9a93720754'],
  'Maki#14030': ['maki', 'cc41b5fe17717cf1460b900f9d252dc5324fa0784b3b6edbc8fa67f27ff5922b'],
  'Palasito#SPAIN': ['sito', '134923e76eb3f69a24028b42cdb8431e49963a1dbf1b837514c6c160cba85f2e'],
  'Dyvern#Xen': ['walid', 'e445233fb9d42e20dd5d854e0c9fa161048fca941830025e8a37bbdaa58f9d9f'],
  'XxComando#EUW': ['iker', 'f680f124622849f84a50a614256ee99fd54276482508a31c82b555bf77aa48ea'],
  'JustLαιαッ#queen': ['laia', '0a42ef6f131c3e117c77a775b292d06685b4c61714a5dedc3e735bab8acaf12b'],
  'juliazilian#2803': [
    'juliazilian',
    '6f0c0dd61ea1bec3ee8c6f516992b5f00a424b90c505419e4ff135046ca3547c',
  ],
  'BarbAhridaddy#SPAIN': ['laion', '2601a9f1fd35bbf07b79df45dbbb2b286e664d475185f1dba6b9a91847d4554d'],
  'Dugunsito#LGA': ['dugun', '35c6784bcfb927d6bf0d0625fb2753c4a642233be1b365e06c120fac8d891c85'],
  'JuanchoCasalobas#BRO': ['juanjo', '9ad02e12cbce36b0004e6836bb69391ca0da0e2fb4abcfe3f924f03cf0eb75e3'],
  'Perro Sanchez#GEY': ['sito', 'a3322ec2b5d5497f0e1985ffa7fe0444da840d95957f4a1629afdff25730d55f'],
  'FableD0t#EUW': ['marc', 'c0d0eb9f78d1dc8683f6f2638813c81b7a89ad32448a85c523c279a58a0d2ab0'],
  'Makinoide#SPAIN': ['iker', '353b564f58d8eceec2a6657e561381a942975b8b980aa1cfd7d6efae3a57a328'],
  'JustRakan#koala': ['laia', '1697fba4f73c71df609d07361e3750973ccf185b34fd0da4d1356aacf1c004e6'],
  'Raeijin#EUW': ['iker', 'b5955d74bf76256eac1656c3f486bb6596f880136b4fe5ccbaee3830a8bab4fc'],
  'MrMai#PRO': ['sito', '180d91a978a9bc6edf9bf0a090ec741d508bd249c79fb5f9241336e139a97d5c'],
};

// El icono sigue al jugador entre ediciones. El 2 se sorteó una vez para Juanjo.
const playerIcons = {
  dugun: 627,
  laion: 3545,
  marc: 3381,
  maki: 3535,
  sito: 6582,
  walid: 3366,
  iker: 1637,
  laia: 6090,
  juliazilian: 7249,
  juanjo: 2,
};

// Imágenes ya incluidas en assets. El mismo jugador conserva su suplente si falla el CDN.
const localIcons = [1, 2, 3, 4, 5, 6, 9, 12, 16, 20, 23, 28];
const reserves = {
  dugun: 12,
  laion: 4,
  marc: 6,
  maki: 23,
  sito: 20,
  walid: 16,
  iker: 5,
  laia: 9,
  juanjo: 2,
  juliazilian: 28,
};
export const hasLocalIcon = (id) => localIcons.includes(Number(id));
export function backupIcon(playerId) {
  if (Object.hasOwn(reserves, playerId)) return reserves[playerId];
  const key = String(playerId);
  let hash = 0;
  for (const char of key) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
  return localIcons[hash % localIcons.length];
}
function account(edition, riotId, includeGameName = false) {
  const [playerId, puuidHash] = owners[riotId];
  const aliases = [players[playerId], riotId];
  if (includeGameName) aliases.push(riotId.split('#')[0]);
  return {
    playerId,
    riotId,
    puuidHash,
    profileIconId: playerIcons[playerId] ?? backupIcon(playerId),
    accountId: edition + '-' + playerId,
    aliases: [...new Set(aliases)],
  };
}

// Las cuentas de una misma edición comparten la política de alias.
function liveAccounts(id, names) {
  return names.map((name) => account(id, name, true));
}
const sc3Accounts = liveAccounts('c3', [
  'Käsilllas#EUW',
  'Laionsito#EUW',
  'FableDot#EUW',
  'Maki#14030',
  'Palasito#SPAIN',
  'Dyvern#Xen',
  'XxComando#EUW',
  'JustLαιαッ#queen',
  'juliazilian#2803',
]);
// Las cuentas del archivo se identifican por edición aunque se repita el nick.
function closedEdition(
  n,
  rows,
  { events = false, matchups = false, excludeInactive = false, rankingFormat = 'tier' } = {}
) {
  const id = 'c' + n;
  // Las ediciones cerradas se sirven desde el propio sitio, sin peticiones a Sheets.
  const base = new URL('../data/archive/sc' + n + '-', import.meta.url).href;
  return {
    id,
    name: 'Challenge ' + n,
    numeral: n === 1 ? 'I' : n === 2 ? 'II' : String(n),
    status: 'closed',
    minSeconds: 180,
    matches: base + 'matches.csv',
    ranks: base + 'ranking.csv',
    events: events ? base + 'events.csv' : '',
    matchups: matchups ? base + 'matchups.csv' : '',
    rankingFormat,
    excludeInactive,
    accounts: rows.map((row) =>
      typeof row === 'string'
        ? account(id, row)
        : { ...row, profileIconId: playerIcons[row.playerId] ?? backupIcon(row.playerId) }
    ),
  };
}
// Los rangos iniciales se expresan como { level, div, lp } según score.js.
// Una fuente de capturas vacía deja la puntuación pendiente.
// Al archivar, conserva las fechas, cuentas y reglas. Cambia status y las fuentes por copias locales.
// Para otra edición, crea un objeto nuevo, usa otro id y añádelo al final de editions.
const sc3 = {
  id: 'c3',
  name: 'Challenge 3',
  numeral: 'III',
  status: 'active',
  start: '2027-01-07T00:00:00+01:00',
  endExclusive: '2027-02-01T00:00:00+01:00',
  singleAccount: true,
  minSeconds: 180,
  adjustment: 400,
  resetToIron: true,
  matchups:
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQthAsTy4V6huWj4VLZ5aB8GLtkw93e2GF9AUKn-f1SEbFKIVntT3nga4mHW_csHrmqOuFdY9oSm-KN/pub?gid=80368783&single=true&output=csv',
  weeklyGid: '1081980457',
  // Referencia de la temporada anterior por playerId. No se actualiza con las partidas.
  initialRanks: {
    dugun: null,
    laion: null,
    marc: null,
    maki: null,
    sito: null,
    walid: null,
    iker: null,
    laia: null,
    juliazilian: null,
  },
  accounts: sc3Accounts,
  matches:
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQthAsTy4V6huWj4VLZ5aB8GLtkw93e2GF9AUKn-f1SEbFKIVntT3nga4mHW_csHrmqOuFdY9oSm-KN/pub?gid=596174264&single=true&output=csv',
  ranks: '',
  events:
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQthAsTy4V6huWj4VLZ5aB8GLtkw93e2GF9AUKn-f1SEbFKIVntT3nga4mHW_csHrmqOuFdY9oSm-KN/pub?gid=1294569611&single=true&output=csv',
};
export const dragonVersion = '16.24.1';
export const refreshMs = 300000;

// Añade las ediciones al final en orden cronológico. El menú invierte este orden.
export const editions = [
  closedEdition(1, [
    'BarbAhridaddy#SPAIN',
    'Dugunsito#LGA',
    'JuanchoCasalobas#BRO',
    'Perro Sanchez#GEY',
    'FableD0t#EUW',
    'Makinoide#SPAIN',
    'JustRakan#koala',
  ]),
  closedEdition(
    2,
    [
      'Raeijin#EUW',
      'Laionsito#EUW',
      'Käsilllas#EUW',
      'Maki#14030',
      'MrMai#PRO',
      // Solo figura en Ranking con 0 partidas. No hay un PUUID confirmado para este nombre.
      {
        playerId: 'juanjo',
        accountId: 'c2-juanjo',
        riotId: 'Overhaul#BRO',
        aliases: [players.juanjo, 'Overhaul#BRO'],
        rankingOnly: true,
      },
      'FableDot#EUW',
    ],
    { events: true, matchups: true, excludeInactive: true, rankingFormat: 'points' }
  ),
  sc3,
];

// Al terminar una edición basta cambiar su estado y fijar las fuentes de cierre.
// Mientras no se registre la siguiente, la última cerrada permanece en portada.
export function selectHome(list) {
  return list.findLast((e) => e.status === 'active') ?? list.at(-1);
}
export const current = selectHome(editions);
export const historyURL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQw1_R5ZbaLQgsrmoASoDWDi4_mCdjVtMBZlTO28NN_614nb7N35Y-pL--Pl3MbHMGTse92aIYU0OxK/pub?gid=1381713155&single=true&output=csv';
