import { Lugar } from '../catalogo.types';
import { fotoSrc, fotoSrcset } from '../foto';
import { FOTOS_ACTIVIDADES, FotoActividad } from '../fotos-actividades/fotos-actividades.data';

/** Fotografía publicable con su crédito; siempre se muestra junto al crédito. */
export interface FotoEditorial {
  src: string;
  srcset?: string;
  ancho: number;
  alto: number;
  alt: string;
  autor: string;
  licencia: string;
  fuente: string;
}

interface FotoCatalogo {
  ancho: number;
  alto: number;
  alt: string;
  autor: string;
  licencia: string;
  fuente: string;
  /** Lugares que la foto muestra de verdad. Vacío: foto genérica de zona. */
  muestra: readonly string[];
}

// Créditos de `public/img/CREDITS.md`. `muestra` evita presentar la foto de
// un sitio como si fuera otro (la base asigna fotos de zona a lugares sin foto).
const FOTOS_CATALOGO: Record<string, FotoCatalogo> = {
  'purmamarca.jpg': { ancho: 1920, alto: 1280, alt: 'Cerro de los Siete Colores sobre Purmamarca', autor: 'Bernard Gagnon', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Cerro_de_los_Siete_Colores_01.jpg', muestra: ['cerro-siete-colores'] },
  'garganta.jpg': { ancho: 1920, alto: 2880, alt: 'Garganta del Diablo, Tilcara', autor: 'Marcelo Toconás', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:GARGANTA_DEL_DIABLO_TILCARA,_JUJUY.jpg', muestra: ['garganta-del-diablo-tilcara'] },
  'tilcara.jpg': { ancho: 1920, alto: 1280, alt: 'Pucará de Tilcara', autor: 'Bernard Gagnon', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Pucar%C3%A1_de_Tilcara,_Argentina_01.jpg', muestra: ['pucara-de-tilcara'] },
  'hornocal.jpg': { ancho: 1920, alto: 844, alt: 'Serranía del Hornocal', autor: 'Bernard Gagnon', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Serran%C3%ADa_de_Hornocal_01.jpg', muestra: ['serrania-del-hornocal'] },
  'tren.jpg': { ancho: 1920, alto: 1281, alt: 'Tren Solar en la estación Volcán', autor: 'Argentina.gob.ar', licencia: 'CC BY 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Tren_solar_en_estacion_volcan.jpg', muestra: ['tren-solar-estacion-volcan'] },
  'salinas.jpg': { ancho: 1920, alto: 1280, alt: 'Salinas Grandes', autor: 'Bernard Gagnon', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Salinas_Grandes_(Jujuy_and_Salta)_01.jpg', muestra: ['salinas-grandes'] },
  'calilegua.jpg': { ancho: 1920, alto: 1080, alt: 'Camino interno del Parque Nacional Calilegua', autor: 'Andrés Octavio Arias', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Camino_interno_Parque_Nacional_Calilegua_(Jujuy).jpg', muestra: ['parque-nacional-calilegua'] },
  'humahuaca.jpg': { ancho: 1920, alto: 2560, alt: 'Cabildo de Humahuaca', autor: 'César Pérez', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Cabildo_de_Humahuaca_2021_02.jpg', muestra: [] },
  'puna.jpg': { ancho: 1920, alto: 1280, alt: 'Vicuñas en la Puna', autor: 'Jäkel.Andrés', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Vicu%C3%B1as_en_la_puna.jpg', muestra: [] },
  'salsaju.jpg': { ancho: 1920, alto: 842, alt: 'Cabildo de San Salvador de Jujuy', autor: 'Dpalma01', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Cabildo_de_San_Salvador_de_Jujuy_-_Argentina.jpg', muestra: [] },
};

/** Fotos de la galería de actividades (con licencia) que muestran un lugar del catálogo. */
const ACTIVIDAD_POR_LUGAR: Record<string, string> = {
  'lagunas-de-yala': 'v02',
  'laguna-de-los-pozuelos': 'p04',
};

export function fotoDeActividad(id: string, alt?: string): FotoEditorial | null {
  const foto: FotoActividad | undefined = FOTOS_ACTIVIDADES.find(f => f.id === id);
  if (!foto || foto.permisoPendiente) return null;
  return {
    src: foto.src,
    srcset: foto.srcset,
    ancho: foto.ancho,
    alto: foto.alto,
    alt: alt ?? foto.nombre,
    autor: foto.autor,
    licencia: foto.licencia,
    fuente: foto.fuente,
  };
}

/** Foto específica del lugar, o `null` si solo hay una genérica de su zona. */
export function fotoDeLugar(lugar: Pick<Lugar, 'slug' | 'foto'>): FotoEditorial | null {
  const actividad = ACTIVIDAD_POR_LUGAR[lugar.slug];
  if (actividad) return fotoDeActividad(actividad);

  const datos = lugar.foto ? FOTOS_CATALOGO[lugar.foto] : undefined;
  if (!lugar.foto || !datos || !datos.muestra.includes(lugar.slug)) return null;
  return {
    src: fotoSrc(lugar.foto),
    srcset: fotoSrcset(lugar.foto),
    ancho: datos.ancho,
    alto: datos.alto,
    alt: datos.alt,
    autor: datos.autor,
    licencia: datos.licencia,
    fuente: datos.fuente,
  };
}

/** Foto de catálogo identificada por archivo, para portadas de región. */
export function fotoDeArchivo(archivo: string): FotoEditorial | null {
  const datos = FOTOS_CATALOGO[archivo];
  if (!datos) return null;
  return {
    src: fotoSrc(archivo),
    srcset: fotoSrcset(archivo),
    ancho: datos.ancho,
    alto: datos.alto,
    alt: datos.alt,
    autor: datos.autor,
    licencia: datos.licencia,
    fuente: datos.fuente,
  };
}
