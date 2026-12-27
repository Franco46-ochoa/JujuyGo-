// Fuente terminal: horarios interurbanos publicados por el Terminal de
// Ómnibus de San Salvador de Jujuy (terminaldeomnibusdejujuy.com.ar).
// Datos generados por docs/investigacion/terminal-horarios/normalizar-servicios.py
// desde la extracción autorizada (spec 056). Las paradas son confiables;
// las horas con calidad_tiempos >= 0.5 se proyectan como 'estimada'.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import datasetDefecto from '../data/horario-quebrada.js';

export const FUENTE_TERMINAL = 'Terminal de Ómnibus SS.Jujuy (sitio público)';

const normalizar = s => String(s || '')
  .toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

function minutos(hora) {
  const [h, m] = String(hora).split(':').map(Number);
  return h * 60 + (m || 0);
}

function horaDesdeMinutos(total) {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function duracionTexto(mins) {
  if (mins === null || mins === undefined) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// Topes propios de duración (en minutos) entre pares de paradas en ambos sentidos.
export const TOPES_TRAMO_MINUTOS = new Map([
  ['term-san-salvador-de-jujuy|term-palpala', 90],
  ['term-palpala|term-san-salvador-de-jujuy', 90],
  ['term-san-salvador-de-jujuy|term-el-carmen', 120],
  ['term-el-carmen|term-san-salvador-de-jujuy', 120],
]);

function topeEntre(paradaA, posA, paradaB, posB) {
  const propio = TOPES_TRAMO_MINUTOS.get(`${paradaA}|${paradaB}`);
  if (propio !== undefined) return propio;
  return Math.min(480, 240 * (posB - posA));
}

function esHoraGrilla72(minDia) {
  return minDia % 72 === 0 && minDia % 360 !== 0;
}

function evaluarServicio(svc) {
  let ultConfiable = null;
  let horaDescartada = false;
  const confiables = svc.recorrido.map((punto, pos) => {
    if (!punto.hora) return false;
    const minDia = minutos(punto.hora) % 1440;
    if (esHoraGrilla72(minDia)) {
      horaDescartada = true;
      return false;
    }
    if (ultConfiable !== null) {
      const diff = (minDia - ultConfiable.minDia + 1440) % 1440;
      const mismaParadaConsecutiva = pos === ultConfiable.pos + 1 && punto.parada === ultConfiable.parada;
      const tope = topeEntre(ultConfiable.parada, ultConfiable.pos, punto.parada, pos);
      if ((diff === 0 && !mismaParadaConsecutiva) || diff > tope) {
        horaDescartada = true;
        return false;
      }
    }
    ultConfiable = { pos, parada: punto.parada, minDia };
    return true;
  });
  return { confiables, horaDescartada };
}

function resolverInstante(reloj) {
  if (typeof reloj === 'function') {
    const val = reloj();
    return val instanceof Date ? val : new Date(val);
  }
  if (reloj instanceof Date) return reloj;
  if (typeof reloj === 'string' || typeof reloj === 'number') return new Date(reloj);
  return new Date();
}

function hoyJujuy(reloj) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Jujuy', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(resolverInstante(reloj));
  const parte = tipo => partes.find(p => p.type === tipo).value;
  return `${parte('year')}-${parte('month')}-${parte('day')}`;
}

// Mismo cálculo de día que fuente.js (America/Argentina/Jujuy, UTC-3 fijo).
function diaJujuy(fecha) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Jujuy', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(`${fecha}T12:00:00-03:00`));
  const parte = tipo => partes.find(p => p.type === tipo).value;
  const f = `${parte('year')}-${parte('month')}-${parte('day')}`;
  const mes = Number(parte('month'));
  const feriado = (datasetDefecto.feriados_fijos ?? []).includes(f.slice(5))
    || (datasetDefecto.feriados_especificos ?? []).includes(f);
  const diaSemana = new Date(`${f}T12:00:00-03:00`).getUTCDay();
  return { fecha: f, dia_semana: diaSemana, feriado, mes };
}

// Período lectivo ~ marzo a diciembre (aproximación declarada en la regla).
const MESES_PERIODO_LECTIVO = new Set([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

function correEl(regla, dia) {
  if (!regla) return null;
  if (regla.periodo_lectivo && !MESES_PERIODO_LECTIVO.has(dia.mes)) return false;
  if (regla.todos) return true;
  if (regla.feriados && dia.feriado) return true;
  return (regla.dias_semana ?? []).includes(dia.dia_semana);
}

function validar(doc, rawSinHash) {
  if (!doc || typeof doc !== 'object') return 'documento ausente';
  if (!Array.isArray(doc.paradas) || !Array.isArray(doc.servicios)) return 'estructura inválida';
  const { sha256 } = doc.meta ?? {};
  // El generador hashea el archivo serializado con sha256 vacío; reproducimos
  // esos bytes desde el texto crudo (los floats 0.0/1.0 no sobreviven JSON.parse).
  if (sha256) {
    if (!rawSinHash) return 'sha256 presente pero sin texto crudo para verificar';
    const digest = createHash('sha256').update(rawSinHash, 'utf8').digest('hex');
    if (digest !== sha256) return 'sha256 no coincide con el contenido';
  }
  const ids = new Set();
  for (const p of doc.paradas) {
    if (!p || typeof p.slug !== 'string' || !p.slug) return 'parada sin slug';
    if (ids.has(p.slug)) return `parada duplicada: ${p.slug}`;
    ids.add(p.slug);
  }
  const vistos = new Set();
  for (const s of doc.servicios) {
    if (!s || typeof s.id !== 'string' || !s.id) return 'servicio sin id';
    if (vistos.has(s.id)) return `servicio duplicado: ${s.id}`;
    vistos.add(s.id);
    if (!Array.isArray(s.recorrido) || s.recorrido.length < 2) return `recorrido inválido en ${s.id}`;
    for (const punto of s.recorrido) {
      if (!ids.has(punto.parada)) return `parada inexistente en ${s.id}: ${punto.parada}`;
    }
  }
  return null;
}

export function createFuenteTerminal({
  dataset = terminalData,
  rawSinHash = terminalRawSinHash,
  reloj: relojDefecto = () => new Date(),
  ahora: ahoraDefecto,
  now: nowDefecto,
} = {}) {
  const relojBase = ahoraDefecto ?? nowDefecto ?? relojDefecto;
  const error = validar(dataset, rawSinHash);
  const ok = error === null;
  const doc = ok ? dataset : { paradas: [], servicios: [] };
  const evaluacionPorServicio = doc.servicios.map(evaluarServicio);

  const paradasPorSlug = new Map(doc.paradas.map(p => [p.slug, p]));
  const paradasPorId = new Map(doc.paradas.map(p => [p.id, p]));
  // alias: slug sin prefijo 'term-', nombres y aliases normalizados,
  // y refs RN9/dataset que corresponden a la misma localidad (slugs de
  // parada RN9 y slugs de ciudad del dataset, p.ej. 'purmamarcapueblo').
  const resolverAlias = new Map();
  const SLUG_RN9_A_TERM = {
    'terminal-jjs': 'term-san-salvador-de-jujuy',
    'sansalvadordejujuy': 'term-san-salvador-de-jujuy',
    'volcan': 'term-volcan', 'purmamarca-cruce': 'term-purmamarca-cruce',
    'purmamarcacruce': 'term-purmamarca-cruce',
    'purmamarca-pueblo': 'term-purmamarca-pueblo',
    'purmamarcapueblo': 'term-purmamarca-pueblo',
    'maimara': 'term-maimara', 'tilcara': 'term-tilcara',
    'huacalera': 'term-huacalera', 'uquia': 'term-uquia',
    'humahuaca': 'term-humahuaca', 'abra-pampa': 'term-abra-pampa',
    'abrapampa': 'term-abra-pampa',
    'la-quiaca': 'term-la-quiaca', 'laquiaca': 'term-la-quiaca',
  };
  for (const p of doc.paradas) {
    resolverAlias.set(p.slug, p);
    resolverAlias.set(p.id, p);
    if (p.slug.startsWith('term-')) resolverAlias.set(p.slug.slice(5), p);
    resolverAlias.set(normalizar(p.nombre), p);
    for (const alias of p.aliases ?? []) resolverAlias.set(normalizar(alias), p);
  }
  for (const [rn9, term] of Object.entries(SLUG_RN9_A_TERM)) {
    if (paradasPorSlug.has(term)) resolverAlias.set(rn9, paradasPorSlug.get(term));
  }

  function resolver(ref) {
    if (ref === undefined || ref === null || ref === '') return null;
    const directo = paradasPorSlug.get(String(ref)) ?? paradasPorId.get(String(ref));
    if (directo) return directo;
    return resolverAlias.get(normalizar(ref)) ?? null;
  }

  // Índice: parada -> servicios que la listan (con posición y rol).
  const indice = new Map();
  doc.servicios.forEach((svc, idx) => {
    svc.recorrido.forEach((punto, pos) => {
      if (!indice.has(punto.parada)) indice.set(punto.parada, []);
      indice.get(punto.parada).push({ idx, pos, rol: punto.rol });
    });
  });

  function horaProyecto(punto, mostrar, calidadBuena) {
    if (!mostrar || !punto.hora) return { hora: null, estado: null };
    return { hora: punto.hora, estado: calidadBuena ? 'publicado' : 'estimada' };
  }

  function proyectar(svc, puntoA, puntoB, calidadBuena, mostrarSalida, mostrarLlegada) {
    const salida = horaProyecto(puntoA, mostrarSalida, calidadBuena);
    const llegada = horaProyecto(puntoB, mostrarLlegada, calidadBuena);
    const duracion = salida.hora && llegada.hora
      ? (minutos(llegada.hora) - minutos(salida.hora) + 1440) % 1440
      : null;
    const frecuenciaTexto = svc.dias_regla?.texto ?? svc.dias_texto ?? null;
    return {
      id: svc.id,
      servicio_id: svc.id,
      procedencia: 'terminal',
      salida,
      llegada,
      cobertura: 'confirmada',
      pendiente: null,
      frecuencia: { codigo: null, texto: frecuenciaTexto },
      empresa: svc.empresa,
      tipo_servicio: svc.linea,
      destino_final: svc.ruta_declarada ?? svc.sentido ?? null,
      linea_id: 'terminal',
      linea_nombre: svc.empresa,
      confianza: salida.estado === 'publicado' ? 'publicado' : 'estimado',
      fuente: FUENTE_TERMINAL,
      pagina: svc.pagina ?? null,
      region: svc.region ?? null,
      hora_salida: salida.hora,
      hora_llegada: llegada.hora,
      hora_estimada_llegada: llegada.hora,
      duracion_minutos: duracion,
      duracion_estimada: duracionTexto(duracion),
      duracion_aproximada: duracionTexto(duracion),
      frecuencia_dias: frecuenciaTexto,
      calidad_tiempos: svc.calidad_tiempos ?? null,
    };
  }

  function proyectarPendiente(svc, puntoA, puntoB, motivo, calidadBuena, mostrarSalida, mostrarLlegada) {
    const base = proyectar(svc, puntoA, puntoB, calidadBuena, mostrarSalida, mostrarLlegada);
    return {
      ...base,
      cobertura: 'pendiente',
      pendiente: { motivo, pregunta: null },
      confianza: 'estimado',
    };
  }

  function servicios({ origen, destino, fecha, desde, limite = 20, reloj, ahora, now } = {}) {
    const A = resolver(origen);
    const B = resolver(destino);
    const vacio = { servicios: [], pendientes: [], excluidos: { por_dia: 0, por_urbano: 0 } };
    if (!A || !B) {
      return {
        ...vacio,
        error: !A ? `origen no encontrado: ${origen}` : `destino no encontrado: ${destino}`,
      };
    }
    if (A.slug === B.slug) {
      return { ...vacio, error: 'origen y destino no pueden ser la misma parada' };
    }

    const relojEfectivo = ahora ?? now ?? reloj ?? relojBase;
    const f = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
      ? fecha : hoyJujuy(relojEfectivo);
    const dia = diaJujuy(f);
    const desdeMin = desde ? minutos(desde) : 0;
    const confirmados = [];
    const pendientes = [];
    const excluidos = { por_dia: 0, por_urbano: 0 };

    if (ok) {
      const candidatosA = indice.get(A.slug) ?? [];
      for (const candA of candidatosA) {
        if (candA.rol === 'llega') continue; // terminus: no se puede subir
        const svc = doc.servicios[candA.idx];
        const { confiables, horaDescartada } = evaluacionPorServicio[candA.idx];
        const posA = candA.pos;
        const puntoA = svc.recorrido[posA];
        // primer B posterior a A en el recorrido (cualquier rol: se puede bajar)
        let posB = -1;
        for (let j = posA + 1; j < svc.recorrido.length; j++) {
          if (svc.recorrido[j].parada === B.slug) { posB = j; break; }
        }
        if (posB === -1) continue;
        const puntoB = svc.recorrido[posB];

        let mostrarSalida = confiables[posA];
        let mostrarLlegada = mostrarSalida && confiables[posB];
        if (mostrarSalida && mostrarLlegada) {
          const diffAB = (minutos(puntoB.hora) - minutos(puntoA.hora) + 1440) % 1440;
          const topeAB = topeEntre(puntoA.parada, posA, puntoB.parada, posB);
          if (diffAB <= 0 || diffAB > topeAB) {
            mostrarSalida = false;
            mostrarLlegada = false;
          }
        }

        if (mostrarSalida && minutos(puntoA.hora) < desdeMin) continue;

        const regla = svc.dias_regla;
        const corre = correEl(regla, dia);
        if (corre === false) { excluidos.por_dia++; continue; }

        const calidadBuena = svc.calidad_tiempos != null && svc.calidad_tiempos < 0.5 && !horaDescartada;
        if (!puntoA.hora) {
          pendientes.push(proyectarPendiente(svc, puntoA, puntoB, 'horario-no-disponible', calidadBuena, false, false));
        } else if (!mostrarSalida) {
          pendientes.push(proyectarPendiente(svc, puntoA, puntoB, 'horario-a-confirmar', calidadBuena, false, false));
        } else if (corre === null) {
          pendientes.push(proyectarPendiente(svc, puntoA, puntoB, 'dias-no-verificados', calidadBuena, true, mostrarLlegada));
        } else {
          confirmados.push(proyectar(svc, puntoA, puntoB, calidadBuena, true, mostrarLlegada));
        }
      }
    }

    const porHora = (x, y) => (x.salida.hora ? minutos(x.salida.hora) : 9999)
      - (y.salida.hora ? minutos(y.salida.hora) : 9999)
      || String(x.empresa).localeCompare(String(y.empresa));
    confirmados.sort(porHora);
    pendientes.sort(porHora);

    return {
      origen: A, destino: B, fecha: f, dia,
      servicios: limite === null ? confirmados : confirmados.slice(0, limite),
      pendientes,
      excluidos,
      fuente_terminal: { ok, ...(error ? { error } : {}) },
    };
  }

  function paradas() {
    return doc.paradas.map(p => ({
      id: p.id, slug: p.slug, nombre: p.nombre,
      lat: p.lat, lng: p.lng,
      tipo: 'parada-terminal',
      coordenadas: p.coordenada_fuente ? 'geocodificada' : 'pendiente',
      aliases: p.aliases ?? [],
    }));
  }

  function estado() {
    return {
      ok,
      version: doc.meta?.version ?? null,
      generado_en: doc.meta?.generado_en ?? null,
      servicios: doc.servicios.length,
      paradas: doc.paradas.length,
      con_coordenadas: doc.paradas.filter(p => p.lat != null).length,
      ...(error ? { error } : {}),
    };
  }

  return { ok, error, resolver, servicios, paradas, estado };
}

const dataPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'terminal-horarios.json');
const terminalRaw = readFileSync(dataPath, 'utf8');
const terminalData = JSON.parse(terminalRaw);
// Normalizar CRLF->LF: el sha256 del generador es siempre sobre \n.
const terminalRawSinHash = terminalRaw
  .replace(/\r\n/g, '\n')
  .replace(/"sha256": "[0-9a-f]{64}"/, '"sha256": ""');

export const fuenteTerminal = createFuenteTerminal();
