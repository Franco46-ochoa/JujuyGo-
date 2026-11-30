import { ACCESOS_LOCALES, margenDeLugar } from './margenes.js';

const PARADAS_POR_LOCALIDAD = new Map([
  ['abra pampa', 'abra-pampa'],
  ['humahuaca', 'humahuaca'],
  ['la quiaca', 'la-quiaca'],
  ['maimará', 'maimara'],
  ['maimara', 'maimara'],
  ['purmamarca', 'purmamarca-pueblo'],
  ['san salvador de jujuy', 'terminal-jjs'],
  ['tilcara', 'tilcara'],
  ['uquía', 'uquia'],
  ['uquia', 'uquia'],
  ['volcán', 'volcan'],
  ['volcan', 'volcan'],
]);

export function resolverParadaLugar(lugar) {
  const localidad = lugar?.datos_json?.localidad?.trim().toLocaleLowerCase('es');
  const paradaSlug = localidad ? PARADAS_POR_LOCALIDAD.get(localidad) : null;

  if (!paradaSlug) return null;

  return {
    slug: paradaSlug,
    accesoLocal: ACCESOS_LOCALES.get(lugar.slug) ?? ACCESOS_LOCALES.get(paradaSlug) ?? null,
  };
}

export function horaAMinutos(hora) {
  if (typeof hora !== 'string' || !/^\d{2}:\d{2}$/.test(hora)) return null;
  const [horas, minutos] = hora.split(':').map(Number);
  if (horas > 23 || minutos > 59) return null;
  return horas * 60 + minutos;
}

function horaDesdeMinutos(total) {
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return `${String(horas).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

// serviciosEntre(origenSlug, destinoSlug, fecha) → { servicios, pendientes }
// de la fuente de horarios (spec 039). Solo los servicios con cobertura
// confirmada resuelven un tramo; los pendientes nunca lo cierran.
function buscarServicio(serviciosEntre, origenSlug, destinoSlug, fecha, desde, hasta) {
  const salidaMinima = horaAMinutos(desde);
  const llegadaMaxima = horaAMinutos(hasta);
  if (salidaMinima === null || llegadaMaxima === null) return { estado: 'sin-horario' };

  const resultado = serviciosEntre(origenSlug, destinoSlug, fecha) || {};
  const confirmados = resultado.fuente?.ok === false
    ? (resultado.servicios ?? []).filter(servicio => servicio.procedencia === 'manual-verificado')
    : resultado.servicios ?? [];
  const pendientes = resultado.pendientes ?? [];

  const disponibles = confirmados
    .filter(servicio => {
      const salida = horaAMinutos(servicio.salida.hora);
      if (salida === null || salida < salidaMinima) return false;
      const llegada = servicio.llegada.hora === null || servicio.llegada.hora === undefined
        ? null
        : horaAMinutos(servicio.llegada.hora);
      if (llegada === null) return false;
      return (llegada < salida ? llegada + 24 * 60 : llegada) <= llegadaMaxima;
    })
    .sort((a, b) => horaAMinutos(b.salida.hora) - horaAMinutos(a.salida.hora));

  if (disponibles.length) {
    const elegido = disponibles[0];
    return {
      estado: 'encontrado',
      servicio: {
        servicio_id: elegido.servicio_id ?? elegido.id,
        hora_salida: elegido.salida.hora,
        hora_llegada: elegido.llegada.hora,
        confianza: elegido.confianza,
        fuente: elegido.fuente,
        procedencia: elegido.procedencia,
      },
    };
  }

  if (confirmados.length) return { estado: 'no-llega-a-tiempo' };
  if (pendientes.length) return { estado: 'cobertura-pendiente', pendientes: pendientes.length };
  if (resultado.fuente?.ok === false) return { estado: 'fuente-no-disponible' };
  return { estado: 'sin-transporte' };
}

function crearConflicto({ dia, tipo, mensaje, propuesta, tramo }) {
  return { dia, tipo, mensaje, propuesta, ...(tramo ? { tramo } : {}) };
}

function validarTramo({
  dia,
  fecha,
  origen,
  destino,
  desde,
  hasta,
  serviciosEntre,
  conflictos,
  tramos,
  etiqueta,
  eventoIndice,
}) {
  if (origen === destino) return true;

  const resultado = buscarServicio(serviciosEntre, origen, destino, fecha, desde, hasta);
  if (resultado.estado === 'encontrado') {
    tramos.push({
      dia,
      origen,
      destino,
      etiqueta,
      ...(eventoIndice === undefined ? {} : { evento_indice: eventoIndice }),
      ...resultado.servicio,
    });
    return true;
  }

  const esRegreso = etiqueta === 'regreso';
  let tipo;
  let mensaje;
  let propuesta;
  if (resultado.estado === 'cobertura-pendiente') {
    tipo = 'cobertura-pendiente';
    mensaje = `No hay un servicio confirmado de ${origen} a ${destino}; hay ${resultado.pendientes} pendientes de verificación.`;
    propuesta = 'Esos servicios están pendientes de verificación; consultá alternativas confirmadas o coordiná un traslado local.';
  } else if (resultado.estado === 'sin-transporte') {
    tipo = 'tramo-sin-transporte';
    mensaje = `No hay un servicio RN9 cargado entre ${origen} y ${destino}.`;
    propuesta = 'Elegí un destino sobre la RN9 o coordiná un traslado local por fuera del colectivo.';
  } else if (resultado.estado === 'fuente-no-disponible') {
    tipo = 'fuente-no-disponible';
    mensaje = 'La fuente de horarios no está disponible para comprobar este tramo.';
    propuesta = 'Consultá una salida manual verificada o volvé a intentar cuando responda la fuente.';
  } else {
    tipo = esRegreso ? 'regreso-no-llega-a-tiempo' : 'no-llega-a-tiempo';
    mensaje = `No hay un servicio que llegue de ${origen} a ${destino} antes de las ${hasta}.`;
    propuesta = esRegreso
      ? 'Acortá la última visita o pasá la noche en el destino para tomar el primer servicio del día siguiente.'
      : 'Mové la visita más tarde o reordená el día para tomar un servicio anterior.';
  }

  conflictos.push(crearConflicto({
    dia,
    tipo,
    mensaje,
    propuesta,
    tramo: { origen, destino, desde, hasta, etiqueta },
  }));
  return false;
}

export function validarItinerario(plan, { lugares, serviciosEntre }) {
  const lugaresPorSlug = new Map(lugares.map(lugar => [lugar.slug, lugar]));
  const conflictos = [];
  const tramos = [];
  const destinoFinal = plan.termina_en ?? plan.dias[0]?.origen ?? 'terminal-jjs';
  const dias = plan.dias.map((dia, indice) => {
    const numeroDia = indice + 1;
    const fecha = dia.fecha;
    let paradaActual = dia.origen ?? 'terminal-jjs';
    let horaDisponible = dia.hora_inicio ?? '05:30';
    let condicional = false;
    let motivoCondicional = null;

    if (dia.eventos.length === 0) {
      conflictos.push(crearConflicto({
        dia: numeroDia,
        tipo: 'dia-vacio',
        mensaje: 'Este día todavía no tiene visitas planificadas.',
        propuesta: 'Agregá una visita para comprobar el recorrido.',
      }));
    }

    const eventos = dia.eventos.map((evento, eventoIndice) => {
      const lugar = lugaresPorSlug.get(evento.lugar);
      if (!lugar) {
        conflictos.push(crearConflicto({
          dia: numeroDia,
          tipo: 'lugar-desconocido',
          mensaje: `No encontramos el lugar "${evento.lugar}" en el catálogo.`,
          propuesta: 'Elegí un lugar del catálogo para validar sus horarios.',
        }));
        return { ...evento, validado: false, conflictos: ['lugar-desconocido'] };
      }

      const parada = resolverParadaLugar(lugar);
      const horaEvento = horaAMinutos(evento.hora);
      if (!parada) {
        conflictos.push(crearConflicto({
          dia: numeroDia,
          tipo: 'tramo-sin-transporte',
          mensaje: `No hay una parada RN9 asociada a ${lugar.nombre}.`,
          propuesta: 'Coordiná un traslado local o reemplazá el lugar por uno conectado a la RN9.',
        }));
        return {
          ...evento,
          nombre: lugar.nombre,
          parada: null,
          validado: false,
          conflictos: ['tramo-sin-transporte'],
        };
      }

      const conflictoInicial = conflictos.length;
      const margen = margenDeLugar(lugar, parada);
      if (parada.accesoLocal) {
        condicional = true;
        motivoCondicional = parada.accesoLocal;
      }
      if (horaEvento === null) {
        conflictos.push(crearConflicto({
          dia: numeroDia,
          tipo: 'hora-invalida',
          mensaje: `La hora de ${lugar.nombre} no es válida.`,
          propuesta: 'Ingresá una hora entre 00:00 y 23:59.',
        }));
      } else if (horaEvento < horaAMinutos(horaDisponible)) {
        conflictos.push(crearConflicto({
          dia: numeroDia,
          tipo: 'eventos-superpuestos',
          mensaje: `${lugar.nombre} empieza antes de que termine el evento anterior.`,
          propuesta: 'Mové esta visita más tarde o reordená los eventos del día.',
        }));
      } else {
        validarTramo({
          dia: numeroDia,
          fecha,
          origen: paradaActual,
          destino: parada.slug,
          desde: horaDisponible,
          hasta: horaDesdeMinutos(Math.max(0, horaEvento - margen)),
          serviciosEntre,
          conflictos,
          tramos,
          etiqueta: 'visita',
          eventoIndice,
        });
        paradaActual = parada.slug;
        const duracion = Number.isInteger(evento.duracion_minutos) && evento.duracion_minutos >= 0
          ? evento.duracion_minutos
          : 90;
        const finConMargen = horaEvento + duracion + margen;
        if (finConMargen >= 24 * 60) {
          conflictos.push(crearConflicto({
            dia: numeroDia,
            tipo: 'visita-excede-dia',
            mensaje: `La visita a ${lugar.nombre} termina fuera del día planificado.`,
            propuesta: 'Acortá la visita o movela a otro día.',
          }));
          horaDisponible = '23:59';
        } else {
          horaDisponible = horaDesdeMinutos(finConMargen);
        }
      }

      const accesoLocal = parada.accesoLocal;
      return {
        ...evento,
        nombre: lugar.nombre,
        parada: parada.slug,
        ...(accesoLocal ? { acceso_local: accesoLocal } : {}),
        validado: conflictos.length === conflictoInicial,
        conflictos: conflictos.slice(conflictoInicial).map(conflicto => conflicto.tipo),
      };
    });

    const ultimaParada = eventos.length ? paradaActual : null;
    const fin = indice === plan.dias.length - 1 ? destinoFinal : dia.cierre ?? dia.origen ?? 'terminal-jjs';
    const horaRegreso = horaDisponible;

    if (ultimaParada) {
      const regresoResuelto = validarTramo({
        dia: numeroDia,
        fecha,
        origen: ultimaParada,
        destino: fin,
        desde: horaRegreso,
        hasta: dia.hora_cierre ?? '22:00',
        serviciosEntre,
        conflictos,
        tramos,
        etiqueta: 'regreso',
      });
      if (indice === plan.dias.length - 1 && ultimaParada !== fin && !regresoResuelto) {
        conflictos.push(crearConflicto({
          dia: numeroDia,
          tipo: 'sin-regreso',
          mensaje: `El último día no tiene regreso a ${fin}.`,
          propuesta: 'Agregá el regreso o indicá dónde termina tu viaje.',
        }));
      }
    }

    const conflictosDia = conflictos.filter(conflicto => conflicto.dia === numeroDia);
    return {
      ...dia,
      eventos,
      ...(dia.eventos.length === 0 ? { estado: 'sin-plan' } : {}),
      ...(condicional ? { condicional: true, motivo_condicional: motivoCondicional } : {}),
      validado: conflictosDia.length === 0 && !condicional,
      ...(conflictosDia.length ? { conflictos: conflictosDia.map(conflicto => conflicto.tipo) } : {}),
    };
  });

  return {
    plan: { ...plan, dias },
    validado: dias.every(dia => dia.validado),
    tramos,
    conflictos,
  };
}
