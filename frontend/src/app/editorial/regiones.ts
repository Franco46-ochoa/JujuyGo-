import { FotoEditorial, fotoDeActividad, fotoDeArchivo } from './fotos';

export interface RegionEditorial {
  slug: string;
  nombre: string;
  foto: FotoEditorial | null;
}

/**
 * Orden editorial de las regiones (no el `orden` de la base). Las fotos
 * ilustran la región; no se atribuyen a cada lugar que contiene.
 */
export const REGIONES: readonly RegionEditorial[] = [
  { slug: 'quebrada', nombre: 'Quebrada de Humahuaca', foto: fotoDeArchivo('purmamarca.jpg') },
  { slug: 'valles', nombre: 'Valles', foto: fotoDeActividad('v02', 'Lagunas de Yala, en los Valles') },
  { slug: 'yungas', nombre: 'Yungas', foto: fotoDeArchivo('calilegua.jpg') },
  { slug: 'puna', nombre: 'Puna', foto: fotoDeActividad('p04', 'Laguna de los Pozuelos, en la Puna') },
];

export function regionEditorial(slug: string | null | undefined): RegionEditorial | undefined {
  return REGIONES.find(region => region.slug === slug);
}

/** Normaliza para buscar sin distinguir tildes, mayúsculas ni espacios exteriores. */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').trim();
}
