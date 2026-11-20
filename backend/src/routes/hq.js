import { Router } from 'express';
import { HQ_FUENTE, HQ_META, listarCiudades, listarEmpresas, tarifaPar } from '../hq.js';
import { fuente as fuenteDefecto, FUENTE_DATASET } from '../transporte/fuente.js';

function minutos(hora) {
  const [h, m] = String(hora).split(':').map(Number);
  return h * 60 + (m || 0);
}

// Enriquece el servicio proyectado por la fuente con los campos propios de
// /api/hq: salida_minutos, dirección, tarifa, duración.
function enriquecerServicio(servicio, origenId, destinoId) {
  const tarifa = servicio.procedencia === 'dataset'
    ? tarifaPar(origenId, destinoId, servicio.empresa, servicio.tipo_servicio)
    : null;
  return {
    ...servicio,
    salida_minutos: minutos(servicio.salida.hora),
    direccion: origenId < destinoId ? 'ida' : 'vuelta',
    servicio: servicio.tipo_servicio,
    duracion_confianza: servicio.duracion_minutos === null ? null : 'estimado',
    llegada_estimada: servicio.llegada.hora,
    tarifa_aros: tarifa,
    tarifa_moneda: tarifa === null ? null : 'ARS',
  };
}

export function createHqRouter(fuente = fuenteDefecto) {
  const router = Router();

  router.get('/ciudades', (_req, res) => {
    res.json({ ciudades: listarCiudades(), fuente: HQ_FUENTE });
  });

  router.get('/empresas', (_req, res) => {
    res.json({ empresas: listarEmpresas(), fuente: HQ_FUENTE });
  });

  // Salidas en un solo sentido: origen → destino. servicios = cobertura
  // confirmada; pendientes = el resto, con su motivo.
  router.get('/salidas', (req, res) => {
    const { origen, destino, desde, limite, fecha } = req.query;
    if (!origen || !destino) {
      return res.status(400).json({ error: 'Faltan parametros origen y destino' });
    }
    const lim = limite === undefined ? 20 : Number(limite);
    if (!Number.isInteger(lim) || lim < 1 || lim > 100) {
      return res.status(400).json({ error: 'limite debe ser un entero entre 1 y 100' });
    }
    if (desde !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(desde)) {
      return res.status(400).json({ error: 'desde debe tener formato HH:MM' });
    }
    if (fecha !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return res.status(400).json({ error: 'fecha debe tener formato YYYY-MM-DD' });
    }
    const r = fuente.servicios({ origen, destino, desde, limite, fecha });
    if (r.error) {
      if (!r.fuente?.ok && fuente.estado().ok === false) {
        return res.json({ error: r.error, fuente: { ok: false, error: fuente.estado().error }, servicios: [], pendientes: [] });
      }
      return res.status(404).json(r);
    }
    res.json({
      origen: r.origen,
      destino: r.destino,
      fecha: r.fecha,
      dia: r.dia,
      total: r.servicios.length,
      servicios: r.servicios.map(s => enriquecerServicio(s, r.origen.id, r.destino.id)),
      pendientes: r.pendientes.map(s => enriquecerServicio(s, r.origen.id, r.destino.id)),
      excluidos: r.excluidos,
      fuente: FUENTE_DATASET,
      estado_fuente: r.fuente,
      generado_en: fuente.estado().generado_en,
    });
  });

  router.get('/meta', (_req, res) => {
    res.json({ ...HQ_META, fuente_api: HQ_FUENTE, estado: fuente.estado() });
  });

  return router;
}

export default createHqRouter();
