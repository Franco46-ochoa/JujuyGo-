// Helpers de fixtures para fuente.test.js: variantes corruptas del dataset
// autorizado y un manifiesto coherente con cada variante.
import datasetReal from '../../src/data/horario-quebrada.js';
import manifestReal from '../../src/data/horario-quebrada.manifest.json' with { type: 'json' };
import { hashCanonico } from '../../src/transporte/fuente.js';

export function clonarDataset() {
  return JSON.parse(JSON.stringify(datasetReal));
}

export function manifiestoPara(dataset) {
  return {
    version: manifestReal.version ?? 1,
    registros: dataset.horarios.length,
    generado_en: dataset.meta.generado_en,
    sha256: hashCanonico(dataset),
  };
}

// Dataset sano pero con manifiesto real: sirve para mutar un campo por caso.
export const DATASET_SANO = datasetReal;
export const MANIFIESTO_SANO = manifestReal;
