import { Router } from 'express';
import { horaAMinutos, resolverParadaLugar, validarItinerario } from '../itinerario/validar.js';
import { ACCESOS_LOCALES, MARGEN_ACCESO_LOCAL_MINUTOS, MARGEN_BASE_MINUTOS } from '../itinerario/margenes.js';
import { fuente as fuenteDefecto } from '../transporte/fuente.js';

const asyncHandler = handler => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function esPlanValido(plan) {
  return plan && Array.isArray(plan.dias) && plan.dias.length > 0
    && (plan.termina_en === undefined
      || typeof plan.termina_en === 'string' && plan.termina_en.trim().length > 0)
    && plan.dias.every(dia => dia && Array.isArray(dia.eventos)
      && (dia.hora_inicio === undefined || horaAMinutos(dia.hora_inicio) !== null)
      && (dia.hora_cierre === undefined || horaAMinutos(dia.hora_cierre) !== null)
      && (dia.origen === undefined || typeof dia.origen === 'string')
      && (dia.cierre === undefined || typeof dia.cierre === 'string')
      && (dia.fecha === undefined || typeof dia.fecha === 'string')
      && dia.eventos.every(evento => evento
        && typeof evento.lugar === 'string'
        && horaAMinutos(evento.hora) !== null
        && (evento.duracion_minutos === undefined
          || Number.isInteger(evento.duracion_minutos) && evento.duracion_minutos >= 0
          && evento.duracion_minutos <= 1440)));
}

export function createTravesiaRouter(pool, { fuente = fuenteDefecto } = {}) {
  const router = Router();

  router.get('/travesia/contexto', asyncHandler(async (_req, res) => {
    const estado = fuente.estado();
    res.json({
      paradas: fuente.paradas().map(parada => ({
        slug: parada.slug,
        nombre: parada.nombre,
        orden_en_linea: parada.orden_en_linea,
        tipo: parada.tipo,
        lat: parada.lat,
        lng: parada.lng,
        ...(parada.coordenadas ? { coordenadas: parada.coordenadas } : {}),
      })),
      horarios: fuente.horariosContexto(),
      margenes: {
        base_minutos: MARGEN_BASE_MINUTOS,
        acceso_local_minutos: MARGEN_ACCESO_LOCAL_MINUTOS,
        accesos_locales: [...ACCESOS_LOCALES.keys()],
      },
      fuente: { ok: estado.ok, generado_en: estado.generado_en, ...(estado.error ? { error: estado.error } : {}) },
    });
  }));

  router.post('/travesia/validar', asyncHandler(async (req, res) => {
    const plan = req.body;
    if (!esPlanValido(plan)) {
      return res.status(400).json({
        error: 'El plan debe incluir días con eventos que tengan lugar y hora.',
      });
    }

    const slugs = [...new Set(plan.dias.flatMap(dia => dia.eventos.map(evento => evento.lugar)))];
    const lugaresResult = await pool.query(
      `SELECT slug, nombre, datos_json
       FROM lugar
       WHERE slug = ANY($1::text[])`,
      [slugs],
    );

    const lugaresPorSlug = new Map(lugaresResult.rows.map(lugar => [lugar.slug, lugar]));
    const faltantes = slugs.filter(slug => !lugaresPorSlug.has(slug));
    if (faltantes.length) {
      return res.status(422).json({
        error: 'El plan contiene lugares que no existen en el catálogo.',
        lugares: faltantes,
      });
    }

    const lugares = lugaresResult.rows.map(lugar => ({
      ...lugar,
      parada: resolverParadaLugar(lugar),
    }));

    const serviciosEntre = (origen, destino, fecha) =>
      fuente.servicios({ origen, destino, fecha, limite: null });

    res.json(validarItinerario(plan, { lugares, serviciosEntre }));
  }));

  return router;
}
