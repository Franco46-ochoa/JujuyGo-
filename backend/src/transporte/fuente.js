// Fuente única de horarios interurbanos (spec 039): el dataset autorizado,
// las entradas manuales verificadas y las salidas del seed pendientes de
// conciliación. Ningún servicio se presenta con más respaldo del que tiene.
//
// Procedencias: 'dataset' | 'manual-verificado' | 'seed-sin-conciliar'.
// Cobertura: 'confirmada' | 'pendiente' — nunca se infiere por nombre,
// rapid_stops (Q2) ni por el diccionario de tiempos.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import datasetDefecto from '../data/horario-quebrada.js';
import { PARADAS_RN9 } from '../seed.js';
import { MANUALES } from './manuales.js';
import { SEED_SIN_CONCILIAR } from './conciliacion-seed.js';
import { PARADAS_INTERMEDIAS_CONFIRMADAS } from './cobertura.js';
import { fuenteTerminal } from './terminal.js';

export const FUENTE_DATASET = 'Horarios Quebrada (horario-quebrada.netlify.app)';
export const FUENTE_SEED = 'Seed RN9 (pendiente de conciliación)';

// Ciudad del dataset ↔ parada RN9 de la app. Iruya (27) queda fuera.
const CIUDAD_A_PARADA = new Map([
  [10, 'terminal-jjs'],
  [15, 'volcan'],
  [18, 'purmamarca-cruce'],
  [19, 'purmamarca-pueblo'],
  [20, 'maimara'],
  [21, 'tilcara'],
  [22, 'huacalera'],
  [23, 'uquia'],
  [24, 'humahuaca'],
  [25, 'abra-pampa'],
  [26, 'la-quiaca'],
]);
const PARADA_A_CIUDAD = new Map([...CIUDAD_A_PARADA].map(([ciudad, parada]) => [parada, ciudad]));
const IRUYA_ID = 27;

const PARADA_PUEBLO = {
  slug: 'purmamarca-pueblo',
  nombre: 'Purmamarca Pueblo',
  orden_en_linea: 3.5,
  lat: null,
  lng: null,
  coordenadas: 'pendiente-autorizacion',
  tipo: 'parada',
  notas: 'Parada dentro del pueblo de Purmamarca (RN52), distinta del cruce sobre la RN9. Cobertura pendiente de verificación.',
  linea_id: 'rn9',
  ciudad_id: 19,
};

export const FRECUENCIA_TEXTOS = {
  1: 'Todos los días',
  2: 'Lunes a viernes (no feriados)',
  3: 'Sábados, domingos y feriados',
  4: 'Solo sábados',
  5: 'Domingos y feriados',
};
const FRECUENCIAS_POR_DIA = {
  2: new Set([1, 2]),
  4: new Set([1, 3, 4]),
  5: new Set([1, 3, 5]),
};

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

// Canonización del dataset para el hash del manifiesto: claves de objeto
// ordenadas alfabéticamente en forma recursiva; el orden de los arrays se
// conserva. JSON.stringify sin espacios, codificado UTF-8.
export function canonizar(valor) {
  if (Array.isArray(valor)) return valor.map(canonizar);
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.keys(valor).sort().map(k => [k, canonizar(valor[k])]));
  }
  return valor;
}

export function hashCanonico(valor) {
  return createHash('sha256').update(JSON.stringify(canonizar(valor)), 'utf8').digest('hex');
}

// Réplica de getDictionaryKey del servicio de tiempos de la fuente.
function claveDiccionario(servicio, empresa, origenId, destinoId) {
  const s = String(servicio).toLowerCase();
  const e = String(empresa).toLowerCase();
  const norte = Number(origenId) > Number(destinoId);
  if (s.includes('urbano')) {
    if (norte) {
      if (e.includes('36')) return 'URBANO_NORTE_36';
      if (e.includes('39')) return 'URBANO_NORTE_39';
    }
    return 'URBANO_SUR';
  }
  if (s.includes('directo')) return 'DIRECTO';
  if (s.includes('rápido por maimará') || s.includes('rapido por maimara')) return 'RAPIDO_MAIMARA';
  if (s.includes('rápido por ruta') || s.includes('rapido por ruta')) return 'RAPIDO_RUTA';
  if (s.includes('rápido') || s.includes('rapido')) return 'RAPIDO';
  if (s.includes('local por purmamarca')) return 'LOCAL_PURMA';
  return 'LOCAL';
}

// Réplica de calculateTravelTime sobre tiempos_viaje del dataset (incluido el
// −10 min LOCAL_PURMA al cruce). El diccionario estima duraciones; no prueba
// cobertura. Devuelve minutos o null.
function duracionEstimada(tiempos, servicio, empresa, origenId, destinoId) {
  const clave = claveDiccionario(servicio, empresa, origenId, destinoId);
  let dict;
  if (clave === 'URBANO_SUR') dict = tiempos.j?.URBANO_SUR;
  else if (clave === 'URBANO_NORTE_36' || clave === 'URBANO_NORTE_39') dict = tiempos.w?.[clave];
  else dict = Number(origenId) > Number(destinoId) ? tiempos.C?.[clave] : tiempos.B?.[clave];
  if (!dict) return null;
  const o = dict[String(origenId)];
  const d = dict[String(destinoId)];
  if (o === undefined || d === undefined) return null;
  let delta = Math.abs(d - o);
  if (clave === 'LOCAL_PURMA' && Number(origenId) > Number(destinoId) && Number(origenId) >= 20 && String(destinoId) === '18') {
    delta -= 10;
  }
  return delta === 0 ? null : delta;
}

function validarDataset(dataset) {
  if (!dataset || typeof dataset !== 'object') return 'dataset ausente';
  for (const clave of ['meta', 'ciudades', 'empresas', 'horarios', 'tiempos_viaje', 'feriados_fijos', 'feriados_especificos']) {
    if (dataset[clave] === undefined || dataset[clave] === null) return `estructura incompleta: falta ${clave}`;
  }
  if (!Array.isArray(dataset.ciudades) || !Array.isArray(dataset.empresas) || !Array.isArray(dataset.horarios)) {
    return 'estructura inválida: ciudades, empresas u horarios no son listas';
  }
  const idsCiudad = new Set(dataset.ciudades.map(ciudad => ciudad.id));
  const vistos = new Set();
  for (const registro of dataset.horarios) {
    if (typeof registro.id !== 'string' || registro.id === '') return 'registro sin id';
    if (vistos.has(registro.id)) return `id duplicado: ${registro.id}`;
    vistos.add(registro.id);
    if (typeof registro.hora !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(registro.hora)) {
      return `hora inválida en ${registro.id}: ${registro.hora}`;
    }
    if (!Number.isInteger(registro.frecuencia) || registro.frecuencia < 1 || registro.frecuencia > 5) {
      return `frecuencia inválida en ${registro.id}`;
    }
    if (!idsCiudad.has(registro.origen_id) || !idsCiudad.has(registro.destino_id)) {
      return `ciudad inexistente en ${registro.id}`;
    }
    if (typeof registro.empresa !== 'string' || registro.empresa.trim() === '') return `empresa vacía en ${registro.id}`;
    if (typeof registro.servicio !== 'string' || registro.servicio.trim() === '') return `servicio vacío en ${registro.id}`;
  }
  return null;
}

function validarManifiesto(dataset, manifest) {
  if (!manifest || typeof manifest !== 'object') return 'manifiesto ausente o ilegible';
  if (manifest.registros !== dataset.horarios.length) {
    return `registros: dataset ${dataset.horarios.length}, manifiesto ${manifest.registros}`;
  }
  if (manifest.generado_en !== dataset.meta.generado_en) return 'generado_en no coincide con el manifiesto';
  if (manifest.sha256 !== hashCanonico(dataset)) return 'sha256 no coincide con el manifiesto';
  return null;
}

const CAMPOS_MANUAL = ['id', 'origen', 'destino', 'hora', 'empresa', 'frecuencia', 'verificado_por', 'fecha_verificacion', 'evidencia'];
function manualValido(m) {
  return m && typeof m === 'object' && typeof m.id === 'string' && m.id.startsWith('man-')
    && CAMPOS_MANUAL.every(campo => m[campo] !== undefined && m[campo] !== null && m[campo] !== '');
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

function diaSemanaJujuy(fecha) {
  // Jujuy es UTC-3 todo el año: el mediodía local cae siempre en la misma fecha UTC.
  return new Date(`${fecha}T12:00:00-03:00`).getUTCDay();
}

function tipoDia(fecha, feriadosFijos, feriadosEspecificos) {
  const feriado = feriadosFijos.includes(fecha.slice(5)) || feriadosEspecificos.includes(fecha);
  const diaSemana = diaSemanaJujuy(fecha);
  const tipo = (feriado || diaSemana === 0) ? 5 : diaSemana === 6 ? 4 : 2;
  return { tipo, feriado, dia_semana: diaSemana };
}

export function createFuente({
  dataset = datasetDefecto,
  manifest = manifestDefecto,
  manuales = MANUALES,
  semilla = SEED_SIN_CONCILIAR,
  intermedias = PARADAS_INTERMEDIAS_CONFIRMADAS,
  reloj: relojDefecto = () => new Date(),
  ahora: ahoraDefecto,
  now: nowDefecto,
} = {}) {
  const relojBase = ahoraDefecto ?? nowDefecto ?? relojDefecto;
  const error = validarDataset(dataset) ?? validarManifiesto(dataset, manifest);
  const ok = error === null;

  const ciudadesPorId = new Map((ok ? dataset.ciudades : []).map(c => [c.id, c]));
  const ciudadesPorSlug = new Map((ok ? dataset.ciudades : []).map(c => [c.slug, c]));
  const ciudadesPorNombre = new Map((ok ? dataset.ciudades : []).map(c => [normalizar(c.nombre), c]));
  const manualesOk = (Array.isArray(manuales) ? manuales : []).filter(manualValido);
  const reemplazados = new Set(manualesOk.map(m => m.reemplaza).filter(Boolean));
  const intermediasOk = new Set(
    (Array.isArray(intermedias) ? intermedias : []).map(p => `${p.horario}|${p.parada}`),
  );
  const feriadosFijos = ok ? dataset.feriados_fijos : [];
  const feriadosEspecificos = ok ? dataset.feriados_especificos : [];
  const tiempos = ok ? dataset.tiempos_viaje : {};

  function ciudad(id) {
    return ciudadesPorId.get(id) ?? { id, nombre: null, slug: null };
  }

  // Acepta slug de parada RN9, id de ciudad, slug o nombre de ciudad.
  function resolverRef(ref) {
    if (ref === undefined || ref === null || ref === '') return null;
    const ciudadIdParada = PARADA_A_CIUDAD.get(String(ref));
    if (ciudadIdParada !== undefined) return { ...ciudad(ciudadIdParada), parada: String(ref) };
    const s = String(ref);
    if (/^\d+$/.test(s)) {
      const id = Number(s);
      return ciudadesPorId.has(id) || !ok ? { ...ciudad(id), parada: CIUDAD_A_PARADA.get(id) ?? null } : null;
    }
    if (!ok) return null;
    const c = ciudadesPorSlug.get(s) ?? ciudadesPorNombre.get(normalizar(s));
    return c ? { ...c, parada: CIUDAD_A_PARADA.get(c.id) ?? null } : null;
  }

  // Un registro pasa por B si B es su ciudad de referencia o queda entre su
  // origen y su referencia según el orden sur→norte (ids 10..26).
  function alcanza(registro, ciudadId) {
    if (registro.destino_id === ciudadId) return true;
    if (registro.destino_id > registro.origen_id) return ciudadId > registro.origen_id && ciudadId < registro.destino_id;
    return ciudadId < registro.origen_id && ciudadId > registro.destino_id;
  }

  function clasificar(registro, B) {
    if (registro.destino_id === B.id) {
      const nombreB = ciudadesPorId.get(B.id)?.nombre;
      if (registro.ciudad_destino === nombreB) return { confirmada: true };
      if (normalizar(registro.ciudad_destino) === 'purmamarca') {
        return { motivo: 'destino-final-ambiguo', pregunta: 'Q6' };
      }
      // Hallazgo 18→19: el destino_id 19 no siempre es la referencia en el
      // sentido de marcha; todo el grupo queda pendiente por sentido ambiguo.
      if (registro.origen_id === 18 && registro.destino_id === 19) {
        return { motivo: 'sentido-ambiguo', pregunta: 'Q7' };
      }
      const ciudadFinal = ciudadesPorNombre.get(normalizar(registro.ciudad_destino));
      if (ciudadFinal) {
        const sentidoReferencia = Math.sign(registro.destino_id - registro.origen_id);
        const sentidoFinal = Math.sign(ciudadFinal.id - registro.origen_id);
        if (sentidoReferencia !== 0 && sentidoFinal !== 0 && sentidoReferencia !== sentidoFinal) {
          return { motivo: 'sentido-ambiguo', pregunta: 'Q7' };
        }
      }
      return { motivo: 'destino-final-distinto', pregunta: 'Q4' };
    }
    if (intermediasOk.has(`${registro.id}|${B.id}`)) return { confirmada: true };
    return {
      motivo: 'parada-intermedia',
      pregunta: normalizar(registro.servicio).includes('purmamarca') ? 'Q3' : 'Q5',
    };
  }

  function proyectarDataset(registro, A, B, clase) {
    const duracion = duracionEstimada(tiempos, registro.servicio, registro.empresa, A.id, B.id);
    const llegadaHora = duracion === null ? null : horaDesdeMinutos(minutos(registro.hora) + duracion);
    return {
      id: registro.id,
      servicio_id: registro.id,
      procedencia: 'dataset',
      salida: { hora: registro.hora, estado: 'publicado' },
      llegada: { hora: llegadaHora, estado: llegadaHora === null ? null : 'estimada' },
      cobertura: clase.confirmada ? 'confirmada' : 'pendiente',
      pendiente: clase.confirmada ? null : { motivo: clase.motivo, pregunta: clase.pregunta },
      frecuencia: { codigo: registro.frecuencia, texto: FRECUENCIA_TEXTOS[registro.frecuencia] },
      empresa: registro.empresa,
      tipo_servicio: registro.servicio,
      destino_final: registro.ciudad_destino,
      confianza: 'publicado',
      fuente: FUENTE_DATASET,
      hora_salida: registro.hora,
      hora_llegada: llegadaHora,
      hora_estimada_llegada: llegadaHora,
      duracion_minutos: duracion,
      duracion_estimada: duracionTexto(duracion),
      duracion_aproximada: duracionTexto(duracion),
      frecuencia_dias: FRECUENCIA_TEXTOS[registro.frecuencia],
      ...(registro.rapid_stops ? { rapid_stops: registro.rapid_stops } : {}),
    };
  }

  function proyectarManual(entrada) {
    const salidaMinutos = minutos(entrada.hora);
    const llegadaHora = entrada.llegada ?? null;
    const duracion = llegadaHora === null ? null : minutos(llegadaHora) - salidaMinutos;
    return {
      id: entrada.id,
      servicio_id: entrada.id,
      procedencia: 'manual-verificado',
      salida: { hora: entrada.hora, estado: 'manual-verificado' },
      llegada: { hora: llegadaHora, estado: llegadaHora === null ? null : 'estimada' },
      cobertura: 'confirmada',
      pendiente: null,
      frecuencia: { codigo: entrada.frecuencia, texto: FRECUENCIA_TEXTOS[entrada.frecuencia] ?? null },
      empresa: entrada.empresa,
      tipo_servicio: entrada.servicio ?? null,
      destino_final: entrada.destino_final ?? null,
      confianza: 'manual-verificado',
      fuente: `Verificado por ${entrada.verificado_por} (${entrada.fecha_verificacion})`,
      verificado_por: entrada.verificado_por,
      fecha_verificacion: entrada.fecha_verificacion,
      evidencia: entrada.evidencia,
      ...(entrada.reemplaza ? { reemplaza: entrada.reemplaza } : {}),
      hora_salida: entrada.hora,
      hora_llegada: llegadaHora,
      hora_estimada_llegada: llegadaHora,
      duracion_minutos: duracion,
      duracion_estimada: duracionTexto(duracion),
      duracion_aproximada: duracionTexto(duracion),
      frecuencia_dias: FRECUENCIA_TEXTOS[entrada.frecuencia] ?? null,
    };
  }

  function proyectarSemilla(entrada) {
    return {
      id: entrada.id,
      servicio_id: entrada.id,
      procedencia: 'seed-sin-conciliar',
      salida: { hora: entrada.hora, estado: 'pendiente-verificacion' },
      llegada: { hora: null, estado: null },
      cobertura: 'pendiente',
      pendiente: { motivo: 'seed-sin-conciliar', pregunta: null },
      frecuencia: { codigo: 1, texto: FRECUENCIA_TEXTOS[1] },
      empresa: entrada.empresa,
      tipo_servicio: null,
      destino_final: null,
      confianza: 'estimado',
      fuente: FUENTE_SEED,
      hora_salida: entrada.hora,
      hora_llegada: null,
      hora_estimada_llegada: null,
      duracion_minutos: null,
      duracion_estimada: null,
      duracion_aproximada: null,
      frecuencia_dias: FRECUENCIA_TEXTOS[1],
    };
  }

  // El seed solo aporta la salida en su cabecera: sirve el tramo A→B cuando
  // A es la cabecera y B queda dentro del recorrido declarado (los deltas
  // intermedios no son datos).
  function semillaCubre(entrada, A, B) {
    const cabeceraId = PARADA_A_CIUDAD.get(entrada.cabecera);
    const hastaId = PARADA_A_CIUDAD.get(entrada.hasta);
    if (cabeceraId !== A.id || hastaId === undefined) return false;
    return hastaId > cabeceraId ? B.id > cabeceraId && B.id <= hastaId : B.id < cabeceraId && B.id >= hastaId;
  }

  function servicios({ origen, destino, fecha, desde, limite = 20, reloj, ahora, now } = {}) {
    const relojEfectivo = ahora ?? now ?? reloj ?? relojBase;
    const A = resolverRef(origen);
    const B = resolverRef(destino);
    // Spec 056: resolución en dos espacios. Ambos en RN9/dataset -> dataset;
    // ambos resolubles en terminal -> fuente terminal; mixto -> sin servicio.
    const A_term = fuenteTerminal.resolver(origen);
    const B_term = fuenteTerminal.resolver(destino);
    if ((!A && !A_term) || (!B && !B_term)) {
      return {
        error: !A && !A_term ? `origen no encontrado: ${origen}` : `destino no encontrado: ${destino}`,
        servicios: [], pendientes: [], excluidos: { por_dia: 0, por_urbano: 0 },
      };
    }
    if (!A || !B) {
      if (A_term && B_term) {
        const r = fuenteTerminal.servicios({ origen, destino, fecha, desde, limite, reloj: relojEfectivo });
        return {
          ...r,
          fuente: { ok: fuenteTerminal.ok, terminal: true, ...(fuenteTerminal.error ? { error: fuenteTerminal.error } : {}) },
        };
      }
      // Mixto RN9-only ↔ terminal-only: no hay servicio directo publicado.
      return {
        origen: A ?? A_term, destino: B ?? B_term,
        servicios: [], pendientes: [],
        excluidos: { por_dia: 0, por_urbano: 0 },
        nota: 'sin-servicio-directo',
        fuente: { ok, ...(error ? { error } : {}) },
      };
    }
    if (A.id === B.id) {
      return {
        error: 'origen y destino no pueden ser la misma ciudad',
        servicios: [], pendientes: [], excluidos: { por_dia: 0, por_urbano: 0 },
      };
    }

    const f = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : hoyJujuy(relojEfectivo);
    const dia = tipoDia(f, feriadosFijos, feriadosEspecificos);
    const admitidas = FRECUENCIAS_POR_DIA[dia.tipo];
    const desdeMin = desde ? minutos(desde) : 0;

    const confirmados = [];
    const pendientes = [];
    const excluidos = { por_dia: 0, por_urbano: 0 };

    if (ok) {
      for (const registro of dataset.horarios) {
        if (registro.origen_id === IRUYA_ID || registro.destino_id === IRUYA_ID) continue;
        if (reemplazados.has(registro.id)) continue;
        const relevante = registro.origen_id === A.id && alcanza(registro, B.id);
        if (normalizar(registro.servicio).includes('urbano')) {
          if (relevante) excluidos.por_urbano++;
          continue;
        }
        if (!relevante) continue;
        if (!admitidas.has(registro.frecuencia)) { excluidos.por_dia++; continue; }
        if (minutos(registro.hora) < desdeMin) continue;
        const clase = clasificar(registro, B);
        (clase.confirmada ? confirmados : pendientes).push(proyectarDataset(registro, A, B, clase));
      }
    }

    for (const entrada of manualesOk) {
      const origenManual = resolverRef(entrada.origen);
      const destinoManual = resolverRef(entrada.destino);
      if (!origenManual || !destinoManual || origenManual.id !== A.id || destinoManual.id !== B.id) continue;
      if (!admitidas.has(entrada.frecuencia) || minutos(entrada.hora) < desdeMin) continue;
      confirmados.push(proyectarManual(entrada));
    }

    for (const entrada of semilla) {
      if (!semillaCubre(entrada, A, B) || minutos(entrada.hora) < desdeMin) continue;
      pendientes.push(proyectarSemilla(entrada));
    }

    const porHora = (x, y) => minutos(x.salida.hora) - minutos(y.salida.hora)
      || String(x.empresa).localeCompare(String(y.empresa));
    confirmados.sort(porHora);
    pendientes.sort(porHora);

    return {
      origen: A,
      destino: B,
      fecha: f,
      dia,
      servicios: limite === null ? confirmados : confirmados.slice(0, limite),
      pendientes,
      excluidos,
      fuente: { ok, ...(error ? { error } : {}) },
    };
  }

  function paradas() {
    return [...PARADAS_RN9.map(p => ({ ...p, linea_id: 'rn9', ciudad_id: PARADA_A_CIUDAD.get(p.slug) ?? null })), PARADA_PUEBLO]
      .sort((a, b) => a.orden_en_linea - b.orden_en_linea);
  }

  // Proyección para /travesia/contexto: cada salida publicada en su origen y,
  // cuando la referencia tiene parada propia, la llegada estimada allí.
  function horariosContexto() {
    const items = [];
    const listaParadas = paradas();
    const paradaPorCiudad = id => {
      const slug = CIUDAD_A_PARADA.get(id);
      return slug ? listaParadas.find(p => p.slug === slug) : null;
    };
    if (ok) {
      for (const registro of dataset.horarios) {
        if (registro.origen_id === IRUYA_ID || registro.destino_id === IRUYA_ID) continue;
        if (reemplazados.has(registro.id) || normalizar(registro.servicio).includes('urbano')) continue;
        const pOrigen = paradaPorCiudad(registro.origen_id);
        if (!pOrigen) continue;
        const paradasServicio = [{
          slug: pOrigen.slug,
          orden_en_linea: pOrigen.orden_en_linea,
          hora: registro.hora,
          confianza: 'publicado',
          fuente: FUENTE_DATASET,
        }];
        const pDestino = paradaPorCiudad(registro.destino_id);
        if (pDestino && pDestino.slug !== pOrigen.slug) {
          const duracion = duracionEstimada(tiempos, registro.servicio, registro.empresa, registro.origen_id, registro.destino_id);
          paradasServicio.push({
            slug: pDestino.slug,
            orden_en_linea: pDestino.orden_en_linea,
            hora: duracion === null ? registro.hora : horaDesdeMinutos(minutos(registro.hora) + duracion),
            confianza: 'estimado',
            fuente: FUENTE_DATASET,
          });
        }
        items.push({
          servicio_id: registro.id,
          direccion: registro.destino_id > registro.origen_id ? 'ida' : 'vuelta',
          frecuencia: registro.frecuencia,
          paradas: paradasServicio,
        });
      }
    }
    for (const entrada of manualesOk) {
      const pOrigen = paradaPorCiudad(resolverRef(entrada.origen)?.id);
      const pDestino = paradaPorCiudad(resolverRef(entrada.destino)?.id);
      if (!pOrigen) continue;
      const paradasServicio = [{
        slug: pOrigen.slug,
        orden_en_linea: pOrigen.orden_en_linea,
        hora: entrada.hora,
        confianza: 'manual-verificado',
        fuente: `Verificado por ${entrada.verificado_por}`,
      }];
      if (pDestino && entrada.llegada) {
        paradasServicio.push({
          slug: pDestino.slug,
          orden_en_linea: pDestino.orden_en_linea,
          hora: entrada.llegada,
          confianza: 'estimado',
          fuente: `Verificado por ${entrada.verificado_por}`,
        });
      }
      items.push({
        servicio_id: entrada.id,
        direccion: pDestino && pDestino.orden_en_linea < pOrigen.orden_en_linea ? 'vuelta' : 'ida',
        frecuencia: entrada.frecuencia,
        paradas: paradasServicio,
      });
    }
    for (const entrada of semilla) {
      const pCabecera = paradaPorCiudad(PARADA_A_CIUDAD.get(entrada.cabecera));
      if (!pCabecera) continue;
      items.push({
        servicio_id: entrada.id,
        direccion: PARADA_A_CIUDAD.get(entrada.hasta) > PARADA_A_CIUDAD.get(entrada.cabecera) ? 'ida' : 'vuelta',
        frecuencia: 1,
        paradas: [{
          slug: pCabecera.slug,
          orden_en_linea: pCabecera.orden_en_linea,
          hora: entrada.hora,
          confianza: 'estimado',
          fuente: FUENTE_SEED,
        }],
      });
    }
    return items;
  }

  function estado() {
    return {
      ok,
      version: manifest?.version ?? null,
      generado_en: ok ? dataset.meta.generado_en : null,
      registros: ok ? dataset.horarios.length : 0,
      manuales: manualesOk.length,
      seed_sin_conciliar: semilla.length,
      terminal: fuenteTerminal.estado(),
      ...(error ? { error } : {}),
    };
  }

  return {
    ok, error, servicios, paradas, horariosContexto, estado,
    paradasTerminal: () => fuenteTerminal.paradas(),
    resolverTerminal: ref => fuenteTerminal.resolver(ref),
  };
}

const manifestPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'horario-quebrada.manifest.json');
const manifestDefecto = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;

export const fuente = createFuente();
