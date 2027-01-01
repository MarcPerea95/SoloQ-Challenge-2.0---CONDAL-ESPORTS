// Solo se descarga al pedir un PNG. Ningún dato sale del navegador salvo las peticiones de imagen.
import { imageSources } from './images.js';
import { backupIcon } from './config.js';
import { rankLabel } from './ui.js';
import { format, pct, signed } from './format.js';

async function imageFrom(urls) {
  for (const url of urls) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const loaded = await new Promise((resolve) => {
      const finish = (ok) => {
        clearTimeout(timer);
        img.onload = img.onerror = null;
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 3500);
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = url;
    });
    if (loaded) return img;
  }
  return null;
}

function portraits(p) {
  const backup = backupIcon(p.id);
  return Promise.all([
    imageFrom(imageSources('splash', p.pool[0])),
    imageFrom(imageSources('profileicon', Number(p.icon) || backup, backup)),
  ]);
}

// La resolución fija evita archivos gigantes en móviles con pantallas de alta densidad.
export async function makeCard(people, edition) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const c = canvas.getContext('2d');
  if (!c) throw Error('Canvas no disponible');
  const accent = getComputedStyle(document.body).getPropertyValue('--art-accent').trim() || '#edc677';
  const versus = people.length === 2;
  const images = await Promise.all(people.map(portraits));
  // Consultar los puntos de enfoque ya calibrados en el CSS en una única lectura por retrato.
  const probe = document.createElement('div');
  probe.hidden = true;
  probe.className = 'duelCard';
  for (const p of people) {
    const marker = document.createElement('img');
    marker.title = p.pool[0] ?? '';
    probe.append(marker);
  }
  document.body.append(probe);
  const centers = [...probe.children].map((node) => {
    const style = getComputedStyle(node);
    return [
      Number(style.getPropertyValue('--fx')) || 0.55,
      Number(style.getPropertyValue('--fy')) || 0.2,
    ];
  });
  probe.remove();
  await document.fonts.ready;
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function text(value, x, y, size, color = '#f7faff', max = 1080, headline = false) {
    c.fillStyle = color;
    c.font = headline
      ? 'italic 800 ' + size + 'px "Barlow Condensed",sans-serif'
      : '700 ' + size + 'px Inter,Arial';
    c.fillText(String(value), x, y, max);
  }
  rect(0, 0, 1200, 630, '#06101c');
  rect(0, 0, 1200, 6, accent);
  text('CONDAL  /  ESPORTS', 40, 50, 27, accent, 340, true);
  c.textAlign = 'right';
  const scope = edition ? 'SOLOQ ' + edition.name.toUpperCase() : 'HISTÓRICO GLOBAL';
  text(scope + (edition?.status === 'closed' ? '    ·    ARCHIVADO' : ''), 1160, 48, 20, '#d7e5ef', 720);
  c.textAlign = 'left';

  people.forEach((p, i) => {
    const [art, icon] = images[i];
    const x = 26 + i * 586,
      w = versus ? 562 : 1148,
      left = x + 24;
    c.save();
    c.beginPath();
    c.rect(x, 76, w, 493);
    c.clip();
    rect(x, 76, w, 493, '#12273e');
    if (art) {
      // Mantener la parte superior del splash y oscurecer solo el plano de lectura.
      const [fx, fy] = centers[i];
      const width = Math.max(w * 0.85, (460 * art.width) / art.height);
      const height = (width * art.height) / art.width;
      const offset = Math.max(w - width, w * 0.74 - width * fx);
      c.drawImage(art, x + offset, 76 + Math.min(0, 125 - height * fy), width, height);
      const blend = c.createLinearGradient(x + offset, 0, x + offset + width * 0.2, 0);
      blend.addColorStop(0, '#12273e');
      blend.addColorStop(1, '#12273e00');
      rect(x + offset, 76, width * 0.2, 320, blend);
    }
    const shade = c.createLinearGradient(x, 0, x + w, 0);
    shade.addColorStop(0, '#06121ffa');
    shade.addColorStop(0.52, '#06121f99');
    shade.addColorStop(1, '#06121f10');
    rect(x, 76, w, 320, shade);
    const fade = c.createLinearGradient(0, 195, 0, 397);
    fade.addColorStop(0, '#0a1a2a00');
    fade.addColorStop(1, '#0a1a2a');
    rect(x, 195, w, 374, fade);
    rect(x, 76, 5, 493, accent);
    const place = edition && Number(p.place) > 0 ? '#' + Number(p.place) + '   /   ' : '';
    text(place + (edition ? 'CLASIFICACIÓN' : 'TRAYECTORIA'), left, 120, 17, accent);
    if (icon) {
      c.save();
      c.beginPath();
      c.arc(left + 32, 177, 32, 0, Math.PI * 2);
      c.clip();
      c.drawImage(icon, left, 145, 64, 64);
      c.restore();
    }
    text(p.name.toUpperCase(), left + (icon ? 80 : 0), 201, versus ? 63 : 79, 'white', w - 138, true);
    const points = edition && p.diff != null && !p.didNotPlay ? signed(p.diff) + ' PTS   ·   ' : '';
    text(
      points + (edition ? rankLabel(p.rank) : 'Mejor cierre · ' + rankLabel(p.rank)),
      left,
      255,
      24,
      accent,
      w - 55
    );
    const main = p.picks[0];
    text(
      main
        ? main.name + '   /   ' + main.games + ' PJ   ·   ' + pct(main.wr) + ' V'
        : 'Sin campeón principal',
      left,
      350,
      21,
      '#ecf2f7',
      w - 55
    );
    rect(left, 378, w - 48, 1, '#385066');
    const stats = [
      ['PARTIDAS', p.games],
      ['VICTORIAS', pct(p.wr)],
      ['KDA', format(p.kda)],
    ];
    stats.forEach(([label, value], j) => {
      const col = left + (j * (w - 48)) / 3;
      text(label, col, 418, 16, '#aec3d6');
      text(value, col, 472, 47, 'white', (w - 65) / 3, true);
    });
    text(p.w + ' V  /  ' + p.l + ' D', left, 537, 21, accent, 160);
    c.textAlign = 'right';
    text(
      'DPM  ' + format(p.dpm) + '    ·    CS/MIN  ' + format(p.csm),
      x + w - 24,
      537,
      18,
      '#cfdeec',
      w - 215
    );
    c.restore();
  });
  if (versus) {
    c.save();
    c.translate(600, 280);
    c.rotate(Math.PI / 4);
    rect(-30, -30, 60, 60, accent);
    c.restore();
    c.textAlign = 'center';
    text('VS', 600, 291, 32, '#06101c', 50, true);
    c.textAlign = 'left';
  }
  text(versus ? 'CARA A CARA' : 'RESUMEN DE JUGADOR', 40, 609, 17, accent);
  if (!versus && people[0].recent.length) {
    text('ÚLTIMAS', 425, 609, 15, '#99aec1');
    people[0].recent.forEach((result, j) => {
      text(result, 535 + j * 32, 610, 20, result === 'V' ? '#54e6bd' : '#ff9388');
    });
  }
  c.textAlign = 'right';
  text('SOLOQ CHALLENGE     /     CONDAL', 1160, 609, 16, '#99aec1');
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error('PNG'))), 'image/png')
  );
}
