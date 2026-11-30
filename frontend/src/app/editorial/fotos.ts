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
  'humahuaca-monumento.jpg': { ancho: 1920, alto: 1440, alt: 'Escalinata y Monumento a los Héroes de la Independencia, Humahuaca', autor: 'Brunol17', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Monumento_al_indio_Humahuaca_Jujuy.jpg', muestra: ['monumento-independencia-humahuaca'] },
  'paleta-del-pintor.jpg': { ancho: 1920, alto: 1440, alt: 'Cerro Paleta del Pintor, Maimará', autor: 'Adam Jones', licencia: 'CC BY-SA 3.0', fuente: 'https://commons.wikimedia.org/wiki/File:La_Quebrada_de_Humahuaca_-_Argentina_-_Paleta_del_Pintor.jpg', muestra: ['paleta-del-pintor'] },
  'abra-pampa.jpg': { ancho: 1920, alto: 1080, alt: 'Cartel de entrada a la ciudad de Abra Pampa', autor: 'JimenaPCA', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Vista_de_la_entrada_a_la_ciudad_de_Abra_Pampa.jpg', muestra: ['abra-pampa'] },
  'la-quiaca.jpg': { ancho: 1920, alto: 1280, alt: 'Iglesia de piedra en La Quiaca', autor: 'Raul Barbieris', licencia: 'CC BY-SA 3.0', fuente: 'https://commons.wikimedia.org/wiki/File:Jujuy-_LA_QUIACA_-_panoramio.jpg', muestra: ['la-quiaca'] },
  'san-francisco.jpg': { ancho: 1920, alto: 909, alt: 'San Francisco entre los cerros de las Yungas', autor: 'Manela87', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:San_Francisco,_Jujuy.jpg', muestra: ['san-francisco-yungas'] },
  'plaza-belgrano.jpg': { ancho: 1920, alto: 1282, alt: 'Plaza Belgrano y Casa de Gobierno de Jujuy', autor: 'Loco085', licencia: 'CC BY-SA 3.0', fuente: 'https://commons.wikimedia.org/wiki/File:Jujuy_-_San_Salvador_de_Jujuy_-_Casa_de_Gobierno_de_Jujuy.jpg', muestra: ['plaza-belgrano-jujuy'] },
  'dique-la-cienaga.jpg': { ancho: 1920, alto: 1080, alt: 'Aves acuáticas en el Dique La Ciénaga, El Carmen', autor: 'Lizcarit05', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Dique_La_Ci%C3%A9naga.jpg', muestra: ['dique-la-cienaga'] },
  'serranias-de-zapla.jpg': { ancho: 1920, alto: 1280, alt: 'Horno de Aceros del antiguo Altos Hornos Zapla, Palpalá', autor: 'Lpagola', licencia: 'CC BY-SA 3.0', fuente: 'https://commons.wikimedia.org/wiki/File:Horno_de_Aceros_Zapla._Palpal%C3%A1._Jujuy._Argentina._Vista_desde_el_exterior.JPG', muestra: ['serranias-de-zapla'] },
  'parque-san-martin.jpg': { ancho: 1920, alto: 2560, alt: 'Sendero arbolado del Parque San Martín, San Salvador de Jujuy', autor: 'Magalí Lamas', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Sendero_arbolado_del_Parque_San_Martin-_San_Salvador_de_Jujuy-_Argentina_(2026).jpg', muestra: ['parque-san-martin-jujuy'] },
  'catedral-san-salvador.jpg': { ancho: 1920, alto: 2701, alt: 'Catedral Basílica de San Salvador de Jujuy', autor: 'Sergio Farz', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Catedral_de_la_ciudad_de_San_Salvador_de_Jujuy.jpg', muestra: ['catedral-san-salvador'] },
  'parque-xibi-xibi.jpg': { ancho: 1920, alto: 909, alt: 'Parque Lineal Xibi-Xibi junto al río, San Salvador de Jujuy', autor: 'Sergio Farz', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:ParqueXibiXibi.jpg', muestra: ['parque-xibi-xibi'] },
  'termas-de-reyes.jpg': { ancho: 1023, alto: 686, alt: 'Termas de Reyes, Jujuy', autor: 'mccopa', licencia: 'CC BY-NC-SA 2.0', fuente: 'https://www.flickr.com/photos/86754924@N00/3294213393', muestra: ['termas-de-reyes'] },
  'cascada-la-horqueta.jpg': { ancho: 1024, alto: 768, alt: 'Cascada La Horqueta, Yala, Jujuy', autor: 'caceresrosana', licencia: 'CC BY-NC-SA 2.0', fuente: 'https://www.flickr.com/photos/36235594@N03/16394716540', muestra: ['cascada-la-horqueta'] },
  'dique-las-maderas.jpg': { ancho: 1024, alto: 768, alt: 'Dique Las Maderas, El Carmen, Jujuy', autor: 'caceresrosana', licencia: 'CC BY-NC-SA 2.0', fuente: 'https://www.flickr.com/photos/36235594@N03/4208918918', muestra: ['dique-las-maderas'] },
  'dique-los-alisos.jpg': { ancho: 1024, alto: 707, alt: 'Dique Los Alisos, San Antonio, Jujuy', autor: 'EsDaX', licencia: 'CC BY-NC-ND 2.0', fuente: 'https://www.flickr.com/photos/21567771@N06/4387268010', muestra: ['dique-los-alisos'] },
  'angosto-de-jaires.jpg': { ancho: 760, alto: 570, alt: 'Angosto de Jaire, León, Jujuy', autor: 'Tőkési Sándor', licencia: '© autor', fuente: 'https://sandortokesi.hu/traveling/angosto/en_angosto.html', muestra: ['angosto-de-jaires'] },
  'museo-historico-jujuy.jpg': { ancho: 1024, alto: 768, alt: 'Museo Histórico Provincial Juan Galo Lavalle, San Salvador de Jujuy', autor: 'Caminos Culturales', licencia: '© medio', fuente: 'https://www.caminosculturales.com.ar/jujuy-y-su-historia-en-el-museo-historico-provincial-juan-galo-lavalle/', muestra: ['museo-historico-jujuy'] },
  'termas-de-caimancito.jpg': { ancho: 1080, alto: 810, alt: 'Termas de Caimancito, Jujuy', autor: 'Aguas Termales Argentina', licencia: '© medio', fuente: 'https://aguastermalesargentina.ar/termas/termas-de-caimancito/', muestra: ['termas-de-caimancito'] },
};

/** Fotos propias de lugares cuya columna `foto` en la base apunta a la foto genérica de la zona. */
const ARCHIVO_POR_LUGAR: Record<string, string> = {
  'monumento-independencia-humahuaca': 'humahuaca-monumento.jpg',
  'paleta-del-pintor': 'paleta-del-pintor.jpg',
  'abra-pampa': 'abra-pampa.jpg',
  'la-quiaca': 'la-quiaca.jpg',
  'san-francisco-yungas': 'san-francisco.jpg',
  'plaza-belgrano-jujuy': 'plaza-belgrano.jpg',
  'parque-xibi-xibi': 'parque-xibi-xibi.jpg',
  'parque-san-martin-jujuy': 'parque-san-martin.jpg',
  'catedral-san-salvador': 'catedral-san-salvador.jpg',
  'serranias-de-zapla': 'serranias-de-zapla.jpg',
  'dique-la-cienaga': 'dique-la-cienaga.jpg',
  'termas-de-reyes': 'termas-de-reyes.jpg',
  'cascada-la-horqueta': 'cascada-la-horqueta.jpg',
  'dique-las-maderas': 'dique-las-maderas.jpg',
  'dique-los-alisos': 'dique-los-alisos.jpg',
  'angosto-de-jaires': 'angosto-de-jaires.jpg',
  'museo-historico-jujuy': 'museo-historico-jujuy.jpg',
  'termas-de-caimancito': 'termas-de-caimancito.jpg',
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

  const archivo = ARCHIVO_POR_LUGAR[lugar.slug] ?? lugar.foto;
  const datos = archivo ? FOTOS_CATALOGO[archivo] : undefined;
  if (!archivo || !datos || !datos.muestra.includes(lugar.slug)) return null;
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
