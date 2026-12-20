import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createFuenteTerminal, fuenteTerminal } from '../src/transporte/terminal.js';
import { createFuente } from '../src/transporte/fuente.js';

const LUNES = '2026-12-07';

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

  test('parada sin hora publicada va a pendiente horario-no-disponible', () => {
    const r = fuenteTerminal.servicios({
      origen: 'term-tilcara', destino: 'term-humahuaca', fecha: '2026-12-06', limite: null,
    });
    assert.ok(r.pendientes.length >= 1);
    assert.ok(r.pendientes.every(p => p.pendiente.motivo === 'horario-no-disponible'));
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
