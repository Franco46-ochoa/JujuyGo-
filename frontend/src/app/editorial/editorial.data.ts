import { FOTO_HERO } from '../fotos-actividades/fotos-actividades.data';
import { NombreIcono } from '../ui/icono';
import { FotoEditorial, fotoDeActividad, fotoDeArchivo } from './fotos';

/**
 * Manifiesto editorial único (arquitectura fase 1). Las pantallas solo leen
 * de acá: la curaduría no es un ranking medido ni agrega campos a `Lugar`.
 */

export type DestinoEditorial =
  | { tipo: 'lugar'; slug: string }
  | { tipo: 'localidad'; nombre: string; zonaSlug?: string }
  | { tipo: 'zona'; slug: string };

export interface DestacadoHome {
  id: string;
  titulo: string;
  bajada: string;
  destino: DestinoEditorial;
  foto: FotoEditorial | null;
}

export type CategoriaId = 'naturaleza' | 'cultura' | 'historia' | 'aventura' | 'gastronomia';

export interface Categoria {
  id: CategoriaId;
  nombre: string;
  icono: NombreIcono;
  /** Sin fichas revisadas: el filtro se muestra deshabilitado con este motivo. */
  motivoDeshabilitada?: string;
}

export const CATEGORIAS: readonly Categoria[] = [
  { id: 'naturaleza', nombre: 'Naturaleza', icono: 'hoja' },
  { id: 'cultura', nombre: 'Cultura', icono: 'cultura' },
  { id: 'historia', nombre: 'Historia', icono: 'historia' },
  { id: 'aventura', nombre: 'Aventura', icono: 'aventura' },
  { id: 'gastronomia', nombre: 'Gastronomía', icono: 'gastronomia', motivoDeshabilitada: 'Todavía no hay fichas de gastronomía revisadas.' },
];

/** Selección de Imperdibles: slugs reales del catálogo y categorías revisadas contra su descripción. */
export const IMPERDIBLES: readonly { slug: string; categorias: readonly CategoriaId[] }[] = [
  { slug: 'cerro-siete-colores', categorias: ['naturaleza'] },
  { slug: 'pucara-de-tilcara', categorias: ['historia', 'cultura'] },
  { slug: 'serrania-del-hornocal', categorias: ['naturaleza', 'aventura'] },
  { slug: 'salinas-grandes', categorias: ['naturaleza'] },
  { slug: 'lagunas-de-yala', categorias: ['naturaleza', 'aventura'] },
  { slug: 'parque-nacional-calilegua', categorias: ['naturaleza', 'aventura'] },
  { slug: 'garganta-del-diablo-tilcara', categorias: ['naturaleza', 'aventura'] },
  { slug: 'monumento-independencia-humahuaca', categorias: ['historia'] },
];

/** Destacado de Imperdibles. Sin fecha: no se presenta como «de la semana». */
export const IMPERDIBLE_DESTACADO = {
  slug: 'pucara-de-tilcara',
  titulo: 'Yapa destacada',
  texto: 'Un pueblo fortificado prehispánico sobre una loma junto al río Grande, a pocas cuadras del centro de Tilcara.',
} as const;

export const DESTACADOS_HOME: readonly DestacadoHome[] = [
  {
    id: 'purmamarca',
    titulo: 'Purmamarca',
    bajada: 'Quebrada',
    destino: { tipo: 'localidad', nombre: 'Purmamarca', zonaSlug: 'quebrada' },
    foto: fotoDeArchivo('purmamarca.jpg'),
  },
  {
    id: 'salinas-grandes',
    titulo: 'Salinas Grandes',
    bajada: 'Puna jujeña',
    destino: { tipo: 'lugar', slug: 'salinas-grandes' },
    foto: fotoDeArchivo('salinas.jpg'),
  },
  {
    id: 'tilcara',
    titulo: 'Tilcara',
    bajada: 'Quebrada',
    destino: { tipo: 'localidad', nombre: 'Tilcara', zonaSlug: 'quebrada' },
    foto: fotoDeArchivo('tilcara.jpg'),
  },
  {
    id: 'quebrada',
    titulo: 'La Quebrada',
    bajada: 'Paisajes únicos',
    destino: { tipo: 'zona', slug: 'quebrada' },
    foto: fotoDeArchivo('hornocal.jpg'),
  },
  {
    id: 'calilegua',
    titulo: 'Calilegua',
    bajada: 'Yungas',
    destino: { tipo: 'lugar', slug: 'parque-nacional-calilegua' },
    foto: fotoDeArchivo('calilegua.jpg'),
  },
  {
    id: 'yala',
    titulo: 'Lagunas de Yala',
    bajada: 'Valles',
    destino: { tipo: 'lugar', slug: 'lagunas-de-yala' },
    foto: fotoDeActividad('v02', 'Lagunas de Yala'),
  },
];

/** Fotos del collage del Home: una por región como mínimo, con su crédito. */
export const COLLAGE_HOME: readonly FotoEditorial[] = [
  fotoDeArchivo('purmamarca.jpg'),
  fotoDeArchivo('humahuaca.jpg'),
  fotoDeActividad('v02', 'Lagunas de Yala, en los Valles'),
  fotoDeArchivo('calilegua.jpg'),
  fotoDeActividad('p04', 'Laguna de los Pozuelos, en la Puna'),
  fotoDeArchivo('tilcara.jpg'),
].filter((foto): foto is FotoEditorial => foto !== null);

function fotoHeroRuta(): FotoEditorial {
  return {
    src: FOTO_HERO.src,
    srcset: FOTO_HERO.srcset,
    ancho: FOTO_HERO.ancho,
    alto: FOTO_HERO.alto,
    alt: 'Ruta Nacional 52 en la Cuesta de Lipán',
    autor: FOTO_HERO.autor,
    licencia: FOTO_HERO.licencia,
    fuente: FOTO_HERO.fuente,
  };
}

/** Foto de cabecera de cada pestaña. Rotulada con lo que muestra de verdad. */
export const HEROES = {
  home: fotoDeArchivo('hornocal.jpg'),
  explorar: fotoDeArchivo('salinas.jpg'),
  mapas: fotoHeroRuta(),
  imperdibles: fotoDeArchivo('tilcara.jpg'),
  /** Spec 054: la localidad, rotulada como tal; nunca como foto de un hotel. */
  dormir: fotoDeArchivo('purmamarca.jpg'),
  travesia: fotoDeArchivo('tren.jpg'),
  institucional: fotoDeArchivo('calilegua.jpg'),
} as const;

/** Ruta y query de un destino editorial; `null` si no se puede resolver. */
export function enlaceDestino(destino: DestinoEditorial): { ruta: string[]; query: Record<string, string> } {
  switch (destino.tipo) {
    case 'lugar':
      return { ruta: ['/lugares', destino.slug], query: {} };
    case 'localidad':
      return {
        ruta: ['/explorar'],
        query: { localidad: destino.nombre, ...(destino.zonaSlug ? { zona: destino.zonaSlug } : {}) },
      };
    case 'zona':
      return { ruta: ['/zonas'], query: { zona: destino.slug } };
  }
}
