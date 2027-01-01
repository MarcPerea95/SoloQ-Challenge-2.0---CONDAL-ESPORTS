// La interfaz y las tarjetas PNG comparten la versión de Riot y el orden de respaldo.
import { dragonVersion, hasLocalIcon } from './config.js';

const cdn = 'https://ddragon.leagueoflegends.com/cdn/';
export function imageSources(kind, id, backup = null) {
  if (id == null || id === '') return [];
  const name = encodeURIComponent(id);
  const splash = kind === 'splash';
  const file = name + (splash ? '.jpg' : '.png');
  const remote = splash
    ? cdn + 'img/champion/splash/' + name + '_0.jpg'
    : cdn + dragonVersion + '/img/' + kind + '/' + file;
  const sources = [];
  if (kind !== 'profileicon' || hasLocalIcon(id)) sources.push('./assets/' + file);
  sources.push(remote);
  if (backup != null && Number(backup) !== Number(id))
    sources.push('./assets/' + encodeURIComponent(backup) + '.png');
  return sources;
}
