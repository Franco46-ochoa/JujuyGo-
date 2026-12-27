import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFuenteTerminal, fuenteTerminal, TOPES_TRAMO_MINUTOS } from '../src/transporte/terminal.js';
import { createFuente } from '../src/transporte/fuente.js';

const LUNES = '2026-12-07';
const DOMINGO = '2026-12-06';
const terminalDataset = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'terminal-horarios.json'), 'utf8'),
);

describe('fuente terminal (spec 056)', () => {
  test('estado: documento íntegro, 738 servicios, 151 paradas', () => {
    const e = fuenteTerminal.estado();
    assert.equal(e.ok, true);
    assert.equal(e.servicios, 738);
    assert.equal(e.paradas, 151);
    assert.equal(e.con_coordenadas, 114);
    assert.equal(e.version, 1);
  });

  test('resolver: slug term-, sin prefijo, nombre y alias RN9', () => {
    assert.equal(fuenteTerminal.resolver('term-caimancito')?.slug, 'term-caimancito');
    assert.equal(fuenteTerminal.resolver('caimancito')?.slug, 'term-caimancito');
    assert.equal(fuenteTerminal.resolver('Caimancito')?.slug, 'term-caimancito');
    assert.equal(fuenteTerminal.resolver('tilcara')?.slug, 'term-tilcara');
    assert.equal(fuenteTerminal.resolver('terminal-jjs')?.slug, 'term-san-salvador-de-jujuy');
    assert.equal(fuenteTerminal.resolver('no-existe'), null);
    assert.equal(fuenteTerminal.resolver(''), null);
  });

  test('servicios interiores: Caimancito -> SSJ devuelve El Quiaqueño', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-caimancito', destino: 'term-san-salvador-de-jujuy', limite: null,
    });
    assert.equal(r.error, undefined);
    assert.ok(r.servicios.length >= 1);
    const s = r.servicios.find(x => x.id === 'term-el-quiaqueno-srl-0-1');
    assert.ok(s);
    assert.equal(s.procedencia, 'terminal');
    assert.equal(s.cobertura, 'confirmada');
    assert.equal(s.empresa, 'EL QUIAQUEÑO SRL.');
    assert.equal(s.hora_salida, '09:55');
    assert.equal(s.hora_llegada, '12:30');
    assert.equal(s.duracion_minutos, 155);
    assert.equal(s.salida.estado, 'estimada'); // calidad_tiempos desconocida => estimada
  });

  test('Yungas: Volcán -> La Ciénaga con salida publicada y estimada', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-volcan', destino: 'term-la-cienaga', fecha: LUNES, limite: null,
    });
    assert.ok(r.servicios.length >= 1);
    assert.ok(r.servicios.every(s => s.procedencia === 'terminal'));
    assert.ok(r.servicios.some(s => s.salida.estado === 'publicado'));
    assert.ok(r.servicios.some(s => s.salida.estado === 'estimada'));
  });

  test('orden por hora de salida y límite', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-volcan', destino: 'term-la-cienaga', fecha: LUNES, limite: 2,
    });
    assert.equal(r.servicios.length, 2);
    assert.ok(r.servicios[0].hora_salida <= r.servicios[1].hora_salida);
  });

  test('par sin servicio: resultado vacío sin error', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-caimancito', destino: 'term-abra-pampa', fecha: LUNES,
    });
    assert.equal(r.error, undefined);
    assert.deepEqual(r.servicios, []);
  });

  test('errores: parada inexistente y mismo origen/destino', () => {
    const r1 = fuenteTerminal.servicios({ origen: 'no-existe', destino: 'term-volcan' });
    assert.match(r1.error, /origen no encontrado/);
    const r2 = fuenteTerminal.servicios({ origen: 'term-volcan', destino: 'term-volcan' });
    assert.match(r2.error, /misma parada/);
  });

  test('servicios sin regla de días van a pendientes con motivo', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-barrancas', destino: 'term-casabindo', fecha: LUNES, limite: null,
    });
    assert.ok(r.pendientes.length >= 1);
    assert.ok(r.pendientes.every(p => p.cobertura === 'pendiente'));
    assert.ok(r.pendientes.every(p => p.pendiente.motivo === 'dias-no-verificados'));
  });

  test('parada sin hora publicada va a pendiente horario-no-disponible y hora rota a horario-a-confirmar', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-tilcara', destino: 'term-humahuaca', fecha: DOMINGO, limite: null,
    });
    const sinHora = r.pendientes.filter(p => p.pendiente.motivo === 'horario-no-disponible');
    assert.deepEqual(sinHora.map(p => p.id).sort(), ['term-evelia-0-6', 'term-santa-ana-srl-1-1']);
    for (const p of sinHora) {
      assert.equal(p.hora_salida, null);
      assert.equal(p.hora_llegada, null);
    }
    const aConfirmar = r.pendientes.find(p => p.id === 'term-evelia-0-12');
    assert.ok(aConfirmar);
    assert.equal(aConfirmar.pendiente.motivo, 'horario-a-confirmar');
    assert.equal(aConfirmar.hora_salida, null);
    assert.equal(aConfirmar.hora_llegada, null);
  });

  test('Balut LINEA N°1: L.G.S.M. → SSJ 11:00→12:00 publicado, solo lun–vie', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-libertador-general-san-martin',
      destino: 'term-san-salvador-de-jujuy',
      fecha: '2026-12-07', // lunes
      limite: null,
    });
    const balut = r.servicios.find(s => s.id === 'term-balut-0-1');
    assert.ok(balut);
    assert.equal(balut.empresa, 'BALUT HNOS S.R.L.');
    assert.equal(balut.hora_salida, '11:00');
    assert.equal(balut.hora_llegada, '12:00');
    assert.equal(balut.salida.estado, 'publicado');
    assert.equal(balut.cobertura, 'confirmada');

    // sábado: la regla lun–vie lo excluye (por_dia), nunca se asume todos los días
    const sab = fuenteTerminal.servicios({
      origen: 'term-libertador-general-san-martin',
      destino: 'term-san-salvador-de-jujuy',
      fecha: '2026-12-05',
      limite: null,
    });
    assert.ok(!sab.servicios.some(s => s.id === 'term-balut-0-1'));
    assert.ok(sab.excluidos.por_dia >= 1);
  });

  test('sentido inverso no aparece sin su propio servicio', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-san-salvador-de-jujuy',
      destino: 'term-libertador-general-san-martin',
      fecha: '2026-12-07',
      limite: null,
    });
    assert.ok(!r.servicios.some(s => s.id === 'term-balut-0-1'),
      'el recorrido no se invierte: hace falta el servicio del sentido contrario');
  });

  test('documento corrupto: sha256 distinto o estructura inválida => ok:false', () => {
    const malo = JSON.parse(JSON.stringify({
      meta: { sha256: 'a'.repeat(64) }, paradas: [], servicios: [],
    }));
    const f = createFuenteTerminal({ dataset: malo, rawSinHash: null });
    assert.equal(f.ok, false);
    assert.match(f.error, /sha256/);

    const incompleto = createFuenteTerminal({ dataset: { paradas: 'x' }, rawSinHash: null });
    assert.equal(incompleto.ok, false);
    assert.match(incompleto.error, /estructura/);
  });

  test('term-pal-bus-1-48 (SSJ → Palpalá): la llegada 10:48 no aparece y no figura como publicado', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-san-salvador-de-jujuy',
      destino: 'term-palpala',
      fecha: '2026-12-29',
      limite: null,
    });
    const svc = r.servicios.find(s => s.id === 'term-pal-bus-1-48');
    assert.ok(svc, 'term-pal-bus-1-48 sigue en servicios con salida confiable 00:05');
    assert.equal(svc.hora_salida, '00:05');
    assert.equal(svc.hora_llegada, null);
    assert.equal(svc.hora_estimada_llegada, null);
    assert.equal(svc.llegada.hora, null);
    assert.equal(svc.llegada.estado, null);
    assert.equal(svc.duracion_minutos, null);
    assert.equal(svc.duracion_estimada, null);
    assert.notEqual(svc.salida.estado, 'publicado');
    assert.equal(svc.salida.estado, 'estimada');
    assert.equal(svc.confianza, 'estimado');
  });

  test('term-evelia-0-10 (SSJ → Humahuaca): conserva 15:15 → 17:40 (145 min) y queda estimada pese a intermedias rotas', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-san-salvador-de-jujuy',
      destino: 'term-humahuaca',
      fecha: DOMINGO,
      limite: null,
    });
    const svc = r.servicios.find(s => s.id === 'term-evelia-0-10');
    assert.ok(svc);
    assert.equal(svc.hora_salida, '15:15');
    assert.equal(svc.hora_llegada, '17:40');
    assert.equal(svc.duracion_minutos, 145);
    assert.equal(svc.salida.estado, 'estimada');
    assert.equal(svc.llegada.estado, 'estimada');
    assert.equal(svc.confianza, 'estimado');
  });

  test('salida rota va a pendientes con horario-a-confirmar, horas null, y desde no la esconde ni la deja pasar en servicios', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-san-salvador-de-jujuy',
      destino: 'term-palpala',
      fecha: '2026-12-29',
      desde: '12:00',
      limite: null,
    });
    const rotos = r.pendientes.filter(p => p.pendiente.motivo === 'horario-a-confirmar');
    assert.ok(rotos.length >= 1);
    for (const p of rotos) {
      assert.equal(p.hora_salida, null);
      assert.equal(p.hora_llegada, null);
      assert.equal(p.salida.hora, null);
      assert.equal(p.llegada.hora, null);
      assert.equal(p.duracion_minutos, null);
      assert.ok(!r.servicios.some(s => s.id === p.id));
    }
    // term-pal-bus-1-58 (04:48 en SSJ) y term-pal-bus-0-46 (05:31 tras 17:43):
    // aun con desde='12:00', siguen incluidos en pendientes con horario-a-confirmar.
    assert.ok(rotos.some(p => p.id === 'term-pal-bus-1-58'));
    assert.ok(rotos.some(p => p.id === 'term-pal-bus-0-46'));
  });

  test('reloj en 2026-12-26T01:30:00Z (22:30 del 25 en Jujuy) usa fecha 2026-12-25', () => {
    const f = createFuenteTerminal({ reloj: () => new Date('2026-12-26T01:30:00Z') });
    const r = f.servicios({
      origen: 'term-san-salvador-de-jujuy',
      destino: 'term-palpala',
    });
    assert.equal(r.fecha, '2026-12-25');
    assert.equal(r.dia.fecha, '2026-12-25');
  });

  test('invariante sobre todos los servicios y todos los pares A→B: sin duraciones <= 0 ni sobre el tope, ni horas de grilla 72m', () => {
    const mins = h => {
      const [hh, mm] = h.split(':').map(Number);
      return hh * 60 + mm;
    };
    const esGrilla72 = h => {
      const m = mins(h);
      return m % 72 === 0 && m % 360 !== 0;
    };

    const pares = new Set();
    const maxPasosPorServicioYPar = new Map();
    for (const svc of terminalDataset.servicios) {
      for (let i = 0; i < svc.recorrido.length; i++) {
        if (svc.recorrido[i].rol === 'llega') continue;
        const pA = svc.recorrido[i].parada;
        const vistosB = new Set();
        for (let j = i + 1; j < svc.recorrido.length; j++) {
          const pB = svc.recorrido[j].parada;
          if (pB === pA || vistosB.has(pB)) continue;
          vistosB.add(pB);
          const parKey = `${pA}|${pB}`;
          pares.add(parKey);
          const svcParKey = `${svc.id}|${parKey}`;
          const prev = maxPasosPorServicioYPar.get(svcParKey) ?? 0;
          if (j - i > prev) maxPasosPorServicioYPar.set(svcParKey, j - i);
        }
      }
    }

    // Cubrimos todos los días de la semana y fuera de período lectivo para alcanzar los 738 servicios.
    const fechas = [
      '2026-12-01', // martes
      '2026-12-02', // miércoles
      '2026-12-04', // viernes
      '2026-12-05', // sábado
      '2026-12-06', // domingo
      '2026-12-07', // lunes
      '2026-01-15', // jueves (fuera de período lectivo)
    ];
    const serviciosVistos = new Set();
    for (const parKey of pares) {
      const [origen, destino] = parKey.split('|');
      for (const fecha of fechas) {
        const r = fuenteTerminal.servicios({ origen, destino, fecha, limite: null });
        for (const item of [...r.servicios, ...r.pendientes]) {
          serviciosVistos.add(item.id);
          for (const h of [item.hora_salida, item.hora_llegada, item.salida?.hora, item.llegada?.hora]) {
            if (h !== null && h !== undefined) {
              assert.equal(esGrilla72(h), false, `${item.id} (${parKey}) mostró hora de grilla 72m: ${h}`);
            }
          }
          if (item.duracion_minutos !== null) {
            const pasos = maxPasosPorServicioYPar.get(`${item.id}|${parKey}`) ?? 2;
            const tope = TOPES_TRAMO_MINUTOS.get(parKey) ?? Math.min(480, 240 * pasos);
            assert.ok(
              item.duracion_minutos > 0 && item.duracion_minutos <= tope,
              `${item.id} (${parKey}) duración fuera de rango: ${item.duracion_minutos} (tope ${tope})`,
            );
          }
        }
      }
    }
    for (const svc of terminalDataset.servicios) {
      assert.ok(serviciosVistos.has(svc.id), `El servicio ${svc.id} no apareció en ninguna consulta del test`);
    }
    assert.equal(serviciosVistos.size, terminalDataset.servicios.length);
  });

  test('tope en tramo A→B y diferencia 0 entre paradas distintas: no muestra ninguna de las dos horas', () => {
    const f = createFuenteTerminal({
      rawSinHash: null,
      dataset: {
        meta: { version: 1 },
        paradas: [
          { id: '1', slug: 'term-san-salvador-de-jujuy', nombre: 'San Salvador de Jujuy' },
          { id: '2', slug: 'term-intermedia', nombre: 'Intermedia' },
          { id: '3', slug: 'term-el-carmen', nombre: 'El Carmen' },
        ],
        servicios: [
          {
            id: 'svc-excede-tope-propio-ab',
            empresa: 'TEST',
            calidad_tiempos: 0,
            dias_regla: { todos: true, dias_semana: [], feriados: false, periodo_lectivo: false, texto: 'Diario' },
            recorrido: [
              // Cada paso individual cumple <=240m, pero SSJ -> El Carmen suma 150m > 120m (tope propio)
              { parada: 'term-san-salvador-de-jujuy', rol: 'sale', hora: '06:00', minutos: 360 },
              { parada: 'term-intermedia', rol: 'pasa', hora: '07:15', minutos: 435 },
              { parada: 'term-el-carmen', rol: 'llega', hora: '08:30', minutos: 510 },
            ],
          },
          {
            id: 'svc-diff-cero-distintas',
            empresa: 'TEST',
            calidad_tiempos: 0,
            dias_regla: { todos: true, dias_semana: [], feriados: false, periodo_lectivo: false, texto: 'Diario' },
            recorrido: [
              { parada: 'term-san-salvador-de-jujuy', rol: 'sale', hora: '09:00', minutos: 540 },
              { parada: 'term-el-carmen', rol: 'llega', hora: '09:00', minutos: 540 },
            ],
          },
        ],
      },
    });
    const r = f.servicios({
      origen: 'term-san-salvador-de-jujuy',
      destino: 'term-el-carmen',
      fecha: '2026-12-29',
      limite: null,
    });
    const s1 = r.pendientes.find(p => p.id === 'svc-excede-tope-propio-ab');
    assert.ok(s1, 'svc-excede-tope-propio-ab va a pendientes cuando A→B supera el tope');
    assert.equal(s1.pendiente.motivo, 'horario-a-confirmar');
    assert.equal(s1.hora_salida, null);
    assert.equal(s1.hora_llegada, null);

    // En svc-diff-cero-distintas, 09:00 en SSJ es confiable y 09:00 en El Carmen se descarta en paso 1 (diff 0 entre distintas)
    const s2 = r.servicios.find(s => s.id === 'svc-diff-cero-distintas');
    assert.ok(s2);
    assert.equal(s2.hora_salida, '09:00');
    assert.equal(s2.hora_llegada, null);
    assert.equal(s2.duracion_minutos, null);
    assert.equal(s2.salida.estado, 'estimada');
  });
});

describe('integración con fuente.js (spec 056 §T4)', () => {
  test('ambos extremos terminal-only resuelven por la fuente terminal', () => {
    const r = createFuente().servicios({
      origen: 'caimancito', destino: 'san salvador de jujuy', limite: null,
    });
    assert.ok(!r.error);
    assert.equal(r.fuente.terminal, true);
    assert.ok(r.servicios.length >= 1);
    assert.equal(r.servicios[0].procedencia, 'terminal');
  });

  test('ambos extremos RN9 siguen por el dataset (sin regresión)', () => {
    const r = createFuente().servicios({
      origen: 'terminal-jjs', destino: 'tilcara', fecha: '2026-11-17', limite: null,
    });
    assert.ok(!r.error);
    assert.notEqual(r.fuente.terminal, true);
    assert.ok(r.servicios.length > 0);
  });

  test('extremo que no existe en ningún espacio => error', () => {
    const r = createFuente().servicios({ origen: 'no-existe', destino: 'term-volcan' });
    assert.match(r.error, /origen no encontrado/);
  });

  test('mezcla RN9-only ↔ terminal-only => sin-servicio-directo', () => {
    // 'yala' es ciudad del dataset sin parada del terminal; 'san-pedro' solo
    // existe en el espacio terminal.
    const r = createFuente().servicios({ origen: 'yala', destino: 'san-pedro', limite: null });
    assert.equal(r.error, undefined);
    assert.equal(r.nota, 'sin-servicio-directo');
    assert.deepEqual(r.servicios, []);
  });

  test('slug de ciudad del dataset resuelve al terminal (purmamarcapueblo)', () => {
    const r = createFuente().servicios({
      origen: 'sansalvadordejujuy', destino: 'san-pedro', fecha: '2026-12-07', limite: null,
    });
    assert.ok(!r.error);
    assert.equal(r.fuente.terminal, true);
    assert.ok(r.servicios.length > 0);
  });
});
