// Exporta mapa-data.js + mapa-arbus-data.js a un JSON liviano para la vista
// previa /mapas-preview del frontend. Simplifica las trazas (Douglas-Peucker,
// ~30 m) para no mandar 120k puntos al navegador. Datos de investigación.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
globalThis.window = {};
require(join(aqui, 'mapa-data.js'));
require(join(aqui, 'mapa-arbus-data.js'));
const { MAPA_DATA: D, ARBUS_DATA: A } = globalThis.window;

const TOL = 0.0003;
function dp(pts) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distSeg(pts[i], a, b);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= TOL) return [a, b];
  return [...dp(pts.slice(0, idx + 1)).slice(0, -1), ...dp(pts.slice(idx))];
}
function distSeg([y, x], [y1, x1], [y2, x2]) {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0;
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

const anexos = D.lineas.map((l, i) => ({
  id: `anexo-${i}`,
  fuente: 'anexos',
  empresa: l.empresa,
  linea: l.linea,
  titulo: l.titulo,
  region: l.region,
  seccion: l.seccion,
  paradasTotal: l.paradas_total,
  paradas: l.puntos.map(p => ({ nombre: p.nombre, lat: p.lat, lng: p.lon })),
  descartadas: l.descartados,
  sinCoordenada: l.sin_coordenada,
  tramos: l.tramos.map(t => ({ recto: t.recto, puntos: dp(t.coords) })),
}));

const arbus = A.lineas.map(l => ({
  id: `arbus-${l.slug}`,
  fuente: 'arbus',
  empresa: 'arbus.ar',
  linea: '',
  titulo: l.nombre.replace(/^Línea\s+/, ''),
  region: 'valles',
  paradasTotal: l.paradas.length,
  paradas: l.paradas.map(nombre => ({ nombre })),
  descartadas: [],
  sinCoordenada: [],
  horarios: l.horarios,
  tramos: [{ recto: false, puntos: dp(l.traza) }],
}));

const salida = join(aqui, '../../../frontend/public/investigacion/lineas-preview.json');
mkdirSync(dirname(salida), { recursive: true });
const lineas = [...anexos, ...arbus];
writeFileSync(salida, JSON.stringify({ generado: D.generado, terminal: D.terminal, lineas }));
const pts = lineas.flatMap(l => l.tramos).reduce((n, t) => n + t.puntos.length, 0);
console.log(`${lineas.length} líneas, ${pts} puntos → ${salida}`);
