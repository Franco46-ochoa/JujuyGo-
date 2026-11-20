// Conciliación seed ↔ dataset autorizado, fijada en el spec 039 (verificada
// 2026-11-15). Criterio de equivalencia exacta: misma cabecera, misma hora,
// misma empresa y misma ciudad de referencia final.
import { salidasIda, salidasVuelta } from '../seed.js';

// Entradas del seed con equivalente exacto en el dataset: no se duplican, las
// representa el registro hq-… correspondiente.
export const EQUIVALENTES = new Map([
  ['rn9-ida-0615', ['hq-0016']],
  ['rn9-ida-0705', ['hq-0025', 'hq-0026']],
  ['rn9-ida-0915', ['hq-0052']],
  ['rn9-ida-0930', ['hq-0057']],
  ['rn9-ida-1600', ['hq-0139']],
]);

// Las demás salidas del seed quedan pendientes de conciliación: se muestran
// solo con la salida en su cabecera (los deltas no son datos).
// Ida: 0530, 0700, 0745, 1100, 1230, 1400, 1730, 1900, 2030.
// Vuelta: las 9 entradas (ninguna tiene equivalente exacto).
export const SEED_SIN_CONCILIAR = [
  ...salidasIda
    .filter(servicio => !EQUIVALENTES.has(servicio.id))
    .map(servicio => ({
      id: servicio.id,
      empresa: servicio.empresa,
      hora: servicio.hora,
      cabecera: 'terminal-jjs',
      hasta: servicio.hasta,
    })),
  ...salidasVuelta.map(servicio => ({
    id: servicio.id,
    empresa: servicio.empresa,
    hora: servicio.horaOrigen,
    cabecera: servicio.desde,
    hasta: 'terminal-jjs',
  })),
];
