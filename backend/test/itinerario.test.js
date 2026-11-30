import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { resolverParadaLugar, validarItinerario } from '../src/itinerario/validar.js';

const lugares = [
  { slug: 'tilcara', nombre: 'Tilcara', datos_json: { localidad: 'Tilcara' } },
  { slug: 'serrania-del-hornocal', nombre: 'Serranía del Hornocal', datos_json: { localidad: 'Humahuaca' } },
  { slug: 'purmamarca', nombre: 'Cerro de los Siete Colores', datos_json: { localidad: 'Purmamarca' } },
];

const semilla = { confianza: 'publicado', fuente: 'seed' };

const horariosPurmamarca = (llegadaPueblo, conRegreso = true) => {
  const servicios = [{
    servicio_id: 'ida-purma',
    direccion: 'ida',
    paradas: [
      { slug: 'terminal-jjs', orden_en_linea: 1, hora: '07:00', ...semilla },
      { slug: 'purmamarca-pueblo', orden_en_linea: 3.5, hora: llegadaPueblo, ...semilla },
    ],
  }];
  if (conRegreso) {
    servicios.push({
      servicio_id: 'vuelta-purma',
      direccion: 'vuelta',
      paradas: [
        { slug: 'purmamarca-pueblo', orden_en_linea: 3.5, hora: '13:30', ...semilla },
        { slug: 'terminal-jjs', orden_en_linea: 1, hora: '14:10', ...semilla },
      ],
    });
  }
  return servicios;
};

const horariosTilcara = llegadaTilcara => [
  {
    servicio_id: 'ida-tilc',
    direccion: 'ida',
    paradas: [
      { slug: 'terminal-jjs', orden_en_linea: 1, hora: '07:30', ...semilla },
      { slug: 'tilcara', orden_en_linea: 5, hora: llegadaTilcara, ...semilla },
    ],
  },
  {
    servicio_id: 'vuelta-tilc',
    direccion: 'vuelta',
    paradas: [
      { slug: 'tilcara', orden_en_linea: 5, hora: '12:30', ...semilla },
      { slug: 'terminal-jjs', orden_en_linea: 1, hora: '14:00', ...semilla },
    ],
  },
];

const horarios = [
  {
    servicio_id: 'ida-temprano',
    direccion: 'ida',
    paradas: [
      { slug: 'terminal-jjs', orden_en_linea: 1, hora: '05:30', confianza: 'publicado', fuente: 'seed' },
      { slug: 'tilcara', orden_en_linea: 5, hora: '07:05', confianza: 'publicado', fuente: 'seed' },
      { slug: 'humahuaca', orden_en_linea: 8, hora: '07:50', confianza: 'publicado', fuente: 'seed' },
    ],
  },
  {
    servicio_id: 'vuelta-manana',
    direccion: 'vuelta',
    paradas: [
      { slug: 'humahuaca', orden_en_linea: 8, hora: '11:30', confianza: 'publicado', fuente: 'seed' },
      { slug: 'tilcara', orden_en_linea: 5, hora: '12:15', confianza: 'publicado', fuente: 'seed' },
      { slug: 'terminal-jjs', orden_en_linea: 1, hora: '13:50', confianza: 'publicado', fuente: 'seed' },
    ],
  },
  {
    servicio_id: 'vuelta-tarde',
    direccion: 'vuelta',
    paradas: [
      { slug: 'humahuaca', orden_en_linea: 8, hora: '19:00', confianza: 'publicado', fuente: 'seed' },
      { slug: 'tilcara', orden_en_linea: 5, hora: '19:45', confianza: 'publicado', fuente: 'seed' },
      { slug: 'terminal-jjs', orden_en_linea: 1, hora: '21:20', confianza: 'publicado', fuente: 'seed' },
    ],
  },
];

// Adaptador del contrato nuevo (spec 039): serviciosEntre(origen, destino,
// fecha) → {servicios, pendientes} con salida/llegada estructuradas. Replica
// el matching del motor anterior sobre los fixtures con forma {paradas:[…]}:
// un servicio cubre A→B si aparecen ambas paradas en orden de ruta.
function serviciosDesdeHorarios(horariosLista) {
  return (origen, destino) => {
    const servicios = [];
    for (const servicio of horariosLista) {
      const pOrigen = servicio.paradas.find(p => p.slug === origen);
      const pDestino = servicio.paradas.find(p => p.slug === destino);
      if (!pOrigen || !pDestino) continue;
      const vaAlNorte = pOrigen.orden_en_linea < pDestino.orden_en_linea;
      if (vaAlNorte !== (servicio.direccion === 'ida')) continue;
      servicios.push({
        id: servicio.servicio_id,
        servicio_id: servicio.servicio_id,
        salida: { hora: pOrigen.hora, estado: 'publicado' },
        llegada: { hora: pDestino.hora, estado: 'estimada' },
        confianza: 'publicado',
        fuente: 'seed',
        procedencia: 'dataset',
      });
    }
    return { servicios, pendientes: [] };
  };
}

describe('motor de validación de travesía', () => {
  test('valida un día que llega a Tilcara y toma el regreso dentro del horario', () => {
    const resultado = validarItinerario({
      dias: [{
        fecha: '2026-11-07',
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.validado, true);
    assert.deepEqual(resultado.conflictos, []);
    assert.deepEqual(resultado.tramos.map(tramo => tramo.servicio_id), ['ida-temprano', 'vuelta-tarde']);
    assert.equal(resultado.tramos[0].evento_indice, 0);
    assert.equal(resultado.tramos[1].evento_indice, undefined);
  });

  test('detecta que el regreso de Humahuaca no llega antes del cierre y sugiere una alternativa', () => {
    const resultado = validarItinerario({
      dias: [{
        fecha: '2026-11-07',
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'serrania-del-hornocal', hora: '18:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.validado, false);
    assert.equal(resultado.conflictos[0].tipo, 'regreso-no-llega-a-tiempo');
    assert.match(resultado.conflictos[0].propuesta, /pasá la noche/i);
  });

  test('mapea Purmamarca al pueblo (parada real), nunca afirma cruce≠pueblo', () => {
    const parada = resolverParadaLugar(lugares.find(lugar => lugar.slug === 'purmamarca'));

    assert.equal(parada.slug, 'purmamarca-pueblo');
    // La parada Pueblo queda dentro del pueblo: sin margen de traslado local.
    assert.equal(parada.accesoLocal, null);
  });

  test('advierte el traslado local desde Humahuaca hasta Hornocal', () => {
    const parada = resolverParadaLugar(lugares.find(lugar => lugar.slug === 'serrania-del-hornocal'));

    assert.equal(parada.slug, 'humahuaca');
    assert.match(parada.accesoLocal, /traslado local/i);
  });

  test('detecta eventos superpuestos aun cuando ocurren en la misma parada', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [
          { lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 },
          { lugar: 'tilcara', hora: '09:00', duracion_minutos: 30 },
        ],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.validado, false);
    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'eventos-superpuestos'));
  });

  test('no permite que una visita se prolongue al día siguiente', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'tilcara', hora: '23:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.validado, false);
    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'visita-excede-dia'));
  });

  test('marca como conflicto un tramo para el que no hay servicio cargado', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'serrania-del-hornocal', hora: '08:00' }],
      }],
    }, { lugares, serviciosEntre: () => ({ servicios: [], pendientes: [] }) });

    assert.equal(resultado.validado, false);
    assert.equal(resultado.conflictos[0].tipo, 'tramo-sin-transporte');
    assert.ok(resultado.conflictos[0].propuesta);
  });

  test('un tramo solo con pendientes produce cobertura-pendiente, nunca cierra', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'tilcara',
        cierre: 'tilcara',
        eventos: [{ lugar: 'purmamarca', hora: '10:00', duracion_minutos: 120 }],
      }],
    }, {
      lugares,
      serviciosEntre: () => ({
        servicios: [],
        pendientes: [{
          id: 'hq-0595',
          salida: { hora: '08:40', estado: 'publicado' },
          llegada: { hora: null, estado: null },
          cobertura: 'pendiente',
          pendiente: { motivo: 'parada-intermedia', pregunta: 'Q3' },
        }],
      }),
    });

    assert.equal(resultado.validado, false);
    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'cobertura-pendiente'));
  });
});

describe('cierre del plan', () => {
  test('el último día exige regreso al origen si no se declara dónde termina el viaje', () => {
    const plan = {
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'tilcara',
        eventos: [{ lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 }],
      }],
    };
    const serviciosEntre = (origen, destino, fecha) => destino === 'terminal-jjs'
      ? { servicios: [], pendientes: [] }
      : serviciosDesdeHorarios(horarios)(origen, destino, fecha);
    const sinRegreso = validarItinerario(plan, { lugares, serviciosEntre });

    assert.equal(sinRegreso.validado, false);
    assert.ok(sinRegreso.conflictos.some(conflicto => conflicto.tipo === 'sin-regreso'));

    const terminaEnDestino = validarItinerario(
      { ...plan, termina_en: 'tilcara' },
      { lugares, serviciosEntre },
    );
    assert.equal(terminaEnDestino.validado, true);
    assert.ok(!terminaEnDestino.conflictos.some(conflicto => conflicto.tipo === 'sin-regreso'));
  });

  test('un día vacío no valida el plan', () => {
    const resultado = validarItinerario({
      dias: [{ origen: 'terminal-jjs', cierre: 'terminal-jjs', eventos: [] }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.validado, false);
    assert.equal(resultado.plan.dias[0].estado, 'sin-plan');
    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'dia-vacio'));
  });

  test('un acceso local sin horario deja el día condicional', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'serrania-del-hornocal', hora: '08:45', duracion_minutos: 60 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.plan.dias[0].condicional, true);
    assert.equal(resultado.plan.dias[0].validado, false);
    assert.equal(resultado.validado, false);
  });

  test('un evento superpuesto no altera la parada de salida del siguiente tramo', () => {
    const consultas = [];
    const serviciosEntre = serviciosDesdeHorarios(horarios);
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [
          { lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 },
          { lugar: 'purmamarca', hora: '09:00', duracion_minutos: 30 },
          { lugar: 'tilcara', hora: '11:15', duracion_minutos: 60 },
        ],
      }],
    }, {
      lugares,
      serviciosEntre: (origen, destino, fecha) => {
        consultas.push([origen, destino]);
        return serviciosEntre(origen, destino, fecha);
      },
    });

    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'eventos-superpuestos'));
    assert.ok(!consultas.some(([origen, destino]) => origen === 'purmamarca-pueblo' && destino === 'tilcara'));
  });

  test('si la fuente falla, no confunde ausencia de datos con ausencia de transporte', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: () => ({ servicios: [], pendientes: [], fuente: { ok: false } }) });

    assert.equal(resultado.validado, false);
    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'fuente-no-disponible'));
  });

  test('un servicio manual sigue resolviendo el tramo aunque la fuente publicada falle', () => {
    const resultado = validarItinerario({
      termina_en: 'tilcara',
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'tilcara',
        eventos: [{ lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 }],
      }],
    }, {
      lugares,
      serviciosEntre: () => ({
        servicios: [{
          id: 'man-ida',
          procedencia: 'manual-verificado',
          salida: { hora: '05:30', estado: 'manual-verificado' },
          llegada: { hora: '07:05', estado: 'estimada' },
          confianza: 'manual-verificado',
          fuente: 'Registro manual',
        }],
        pendientes: [],
        fuente: { ok: false },
      }),
    });

    assert.equal(resultado.validado, true);
    assert.equal(resultado.tramos[0].procedencia, 'manual-verificado');
  });
});

describe('margen de traslado entre colectivo y visita', () => {
  test('exige 15 minutos base antes de una visita en Purmamarca Pueblo', () => {
    const tarde = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'purmamarca', hora: '09:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horariosPurmamarca('08:50', false)) });

    assert.ok(tarde.conflictos.some(conflicto => conflicto.tipo === 'no-llega-a-tiempo'));

    const justo = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'purmamarca', hora: '09:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horariosPurmamarca('08:45')) });

    assert.equal(justo.validado, true);
    assert.equal(justo.tramos[0].servicio_id, 'ida-purma');
    assert.equal(justo.tramos[0].hora_llegada, '08:45');
  });

  test('exige 15 minutos base antes de una visita sin acceso local (Tilcara)', () => {
    const tarde = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'tilcara', hora: '09:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horariosTilcara('08:50')) });

    assert.ok(tarde.conflictos.some(conflicto => conflicto.tipo === 'no-llega-a-tiempo'));

    const justo = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'tilcara', hora: '09:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horariosTilcara('08:45')) });

    assert.equal(justo.validado, true);
    assert.equal(justo.tramos[0].servicio_id, 'ida-tilc');
    assert.equal(justo.tramos[0].hora_llegada, '08:45');
  });

  test('el regreso sale desde el fin de la visita más el margen de vuelta a la parada', () => {
    const horariosRegreso = [
      ...horariosPurmamarca('08:30', false),
      {
        servicio_id: 'vuelta-1610',
        direccion: 'vuelta',
        paradas: [
          { slug: 'purmamarca-pueblo', orden_en_linea: 3.5, hora: '16:10', ...semilla },
          { slug: 'terminal-jjs', orden_en_linea: 1, hora: '16:50', ...semilla },
        ],
      },
      {
        servicio_id: 'vuelta-1645',
        direccion: 'vuelta',
        paradas: [
          { slug: 'purmamarca-pueblo', orden_en_linea: 3.5, hora: '16:45', ...semilla },
          { slug: 'terminal-jjs', orden_en_linea: 1, hora: '17:25', ...semilla },
        ],
      },
    ];

    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'purmamarca', hora: '14:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horariosRegreso) });

    assert.equal(resultado.validado, true);
    assert.equal(resultado.tramos.at(-1).etiqueta, 'regreso');
    assert.equal(resultado.tramos.at(-1).servicio_id, 'vuelta-1645');

    const sinAlternativa = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [{ lugar: 'purmamarca', hora: '14:00', duracion_minutos: 120 }],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horariosRegreso.filter(servicio => servicio.servicio_id !== 'vuelta-1645')) });

    // Sin el 16:45 solo queda el 16:10, que sale antes del fin de visita
    // (16:00) + 15 min de margen base → no sirve para volver a tiempo.
    assert.ok(sinAlternativa.conflictos.some(conflicto => conflicto.tipo === 'regreso-no-llega-a-tiempo'));
  });

  test('dos visitas seguidas en la misma parada dejan 15 minutos de margen', () => {
    const resultado = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [
          { lugar: 'tilcara', hora: '10:00', duracion_minutos: 60 },
          { lugar: 'tilcara', hora: '11:00', duracion_minutos: 60 },
        ],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(resultado.validado, false);
    assert.ok(resultado.conflictos.some(conflicto => conflicto.tipo === 'eventos-superpuestos'));

    const justo = validarItinerario({
      dias: [{
        origen: 'terminal-jjs',
        cierre: 'terminal-jjs',
        eventos: [
          { lugar: 'tilcara', hora: '10:00', duracion_minutos: 60 },
          { lugar: 'tilcara', hora: '11:15', duracion_minutos: 60 },
        ],
      }],
    }, { lugares, serviciosEntre: serviciosDesdeHorarios(horarios) });

    assert.equal(justo.validado, true);
  });
});
