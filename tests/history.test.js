import test from 'node:test';
import assert from 'node:assert/strict';
import { phase, readHistory, totals, historyPicks, applyHistory } from '../js/history.js';
import { editions } from './editions.js';
import { awards } from '../js/seasons.js';
const sc3 = editions.find((e) => e.id === 'c3');
const start = Date.parse(sc3.start),
  end = Date.parse(sc3.endExclusive);
const csv = [
  '#,Champ - Player,Total Games,Wins,Losses,Time,CS,Dmg,Kills,Deaths,Assists,Gold,,,SOLOQChallenge',
  '1,Jhin-Dügün,2,1,1,"50,50",400,18.000,4,0,6,9.000,,,SQC 1',
  '2,Jhin-Dügün,1,1,0,20,110,8.000,2,2,3,7.000,,,SQC 2',
  '3,Jhin-Dügün,1,1,0,20,110,8.000,2,2,3,7.000,,,SQC 3',
  '4,Gwen-Julia,1,0,1,30,125,12.000,3,1,0,8.000,,,SQC 3',
  '5,#N/A,#N/A,42,33,,,,,,,,,,#N/A',
  ',,,0,0,,,,,,,,,,',
].join('\r\n');
test('SC3 respeta el inicio, el fin exclusivo y el cierre confirmado', () => {
  assert.equal(phase(sc3, start - 1), 'Pendiente de inicio');
  assert.equal(phase(sc3, start), 'En curso');
  assert.equal(phase(sc3, end), 'Pendiente de cierre');
  assert.equal(phase({ ...sc3, status: 'closed' }, end), 'Finalizado');
});
test('Las pruebas quedan fuera antes del inicio y se respetan coincidencias entre ediciones', () => {
  assert.equal(readHistory(csv, editions, start - 1).length, 2);
  const rows = readHistory(csv, editions, start);
  assert.equal(rows.length, 4);
  assert.equal(rows.at(-1).player, 'juliazilian');
  assert.equal(totals(rows).games, 5);
});
test('Acumula las participaciones por campeón, pondera tasas y respeta ausencias', () => {
  const [pick] = historyPicks(readHistory(csv, editions, start - 1));
  assert.equal(pick.games, 3);
  assert.equal(pick.wr, 200 / 3);
  assert.equal(pick.dpm, 26000 / 70.5);
  assert.equal(pick.kda, 7.5);
  assert.equal(pick.vision, null);
});
test('No inventa partidas para obtener premios ni añade un segundo total', () => {
  const p = { id: 'dugun', gamesList: [], records: [] };
  const rows = readHistory(csv, editions, start - 1);
  applyHistory([p], rows);
  applyHistory([p], rows);
  assert.equal(p.games, 3);
  assert.equal(p.gamesList.length, 0);
  assert.equal(awards([p]).find((a) => a.title === 'El Rey Midas').value, 16000 / 70.5);
});
test('Rechaza balances inconsistentes y hojas incompletas', () => {
  assert.throws(() => readHistory(csv.replace('2,1,1', '2,2,1'), editions, start));
  assert.throws(() => readHistory('<html>error</html>', editions, start));
});

test('El vaciado previo y la primera partida de SC3 no alteran las ediciones cerradas', () => {
  const empty = csv
    .split('\r\n')
    .filter((line) => !line.endsWith('SQC 3'))
    .join('\r\n');
  const live = empty + '\r\n' + csv.split('\r\n')[4];
  assert.equal(totals(readHistory(empty, editions, start)).games, 3);
  assert.equal(totals(readHistory(live, editions, start)).games, 4);
  assert.equal(totals(readHistory(live, editions, end)).games, 4);
});
test('Una fila repetida dentro de SC3 se cuenta una sola vez', () => {
  const repeated = csv + '\r\n' + csv.split('\r\n')[4];
  assert.equal(totals(readHistory(repeated, editions, start)).games, 5);
});
