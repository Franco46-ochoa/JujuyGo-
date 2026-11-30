import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { PuntoTransporte } from '../como-llegar/como-llegar.types';
import { TrazadoLinea, TransporteService, TrenSolar } from '../transporte.service';
import { UrbanoService } from '../urbano.service';
import { UrbanoLinea, UrbanoParadaCercana, UrbanoParadasCercanas } from '../urbano.types';
import { MapasPage, leerCapas } from './mapas';
import { coincideBusqueda, lineasCercanas, sugerencias } from './transporte-mapa';

const lugar = (slug: string, zona: string, localidad: string, lat: number | null = -23.5): Lugar => ({
  id: slug.length, nombre: slug.replace(/-/g, ' '), slug, lat: lat as number, lng: lat === null ? null as unknown as number : -65.4,
  altitud_m: null, descripcion: `Descripción de ${slug}`, como_llegar: '', mejor_epoca: '',
  foto: slug === 'pucara-de-tilcara' ? 'tilcara.jpg' : 'purmamarca.jpg',
  zona, zona_slug: zona, datos_json: { localidad },
});

const lugares = [
  lugar('pucara-de-tilcara', 'quebrada', 'Tilcara'),
  lugar('paleta-del-pintor', 'quebrada', 'Maimará'),
  lugar('salinas-grandes', 'puna', 'Salinas Grandes'),
  lugar('lugar-sin-coordenadas', 'puna', 'Abra Pampa', null),
];

const paradas: PuntoTransporte[] = [
  { slug: 'terminal-jjs', nombre: 'Terminal San Salvador', tipo: 'terminal', lat: -24.19, lng: -65.3, orden_en_linea: 1 },
  { slug: 'purmamarca-pueblo', nombre: 'Purmamarca Pueblo', tipo: 'parada', lat: null, lng: null, orden_en_linea: 4 },
];

const tren: TrenSolar = {
  fuente_trazado: 'OSM', fuente_estaciones: 'trensolar.com.ar', nota: '',
  estaciones: [{ nombre: 'Tilcara', lat: -23.5728, lng: -65.3985 }, { nombre: 'Maimará', lat: -23.6281, lng: -65.4087 }],
  trazado: [[-23.63, -65.41], [-23.57, -65.40]],
};
const lineasUrbanas: UrbanoLinea[] = [{ id: '35', name: 'Linea 35', operator: 'Santa Ana', color: '#fde047' }];
const paradaCercana = (linea_id: string, name: string, distancia_m: number): UrbanoParadaCercana =>
  ({ id: `${linea_id}-${name}`, name, lat: -24.12, lng: -65.45, linea_id, distancia_m });

let getCercanas: () => Observable<UrbanoParadasCercanas>;
let getLugares: () => Observable<Lugar[]>;
let getParadas: () => Observable<PuntoTransporte[]>;
let getTrazado: () => Observable<TrazadoLinea>;

async function abrir(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'mapas', component: MapasPage }, { path: '**', children: [] }]),
      { provide: CatalogoService, useValue: { getLugares: () => getLugares() } },
      {
        provide: TransporteService,
        useValue: { getParadasRN9: () => getParadas(), getTrazado: () => getTrazado(), getTrenSolar: () => of(tren) },
      },
      {
        provide: UrbanoService,
        useValue: {
          getLineas: () => of({ lines: lineasUrbanas, fuente: 'colejuy', actualizado_en: '' }),
          getParadasCercanas: () => getCercanas(),
          getLinea: () => of({ line: lineasUrbanas[0], paths: [{ direction: 'ida', coordinates: [[-65.45, -24.12], [-65.40, -24.15]] }], stops: [], fuente: 'colejuy', actualizado_en: '' }),
        },
      },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, MapasPage);
  harness.detectChanges();
  return harness;
}

const filas = (harness: RouterTestingHarness) =>
  Array.from(harness.routeNativeElement!.querySelectorAll('.fila-nombre')).map(e => e.textContent?.trim());

describe('leerCapas', () => {
  it('acepta el alias viejo, descarta capas desconocidas y vuelve al default', () => {
    expect(leerCapas({})).toEqual({ capas: ['lugares', 'paradas'], invalidas: false });
    expect(leerCapas({ capa: 'paradas' })).toEqual({ capas: ['paradas'], invalidas: false });
    expect(leerCapas({ capas: 'lugares,satelite' })).toEqual({ capas: ['lugares'], invalidas: true });
    expect(leerCapas({ capas: 'satelite' })).toEqual({ capas: ['lugares', 'paradas'], invalidas: true });
  });
});

describe('transporte-mapa', () => {
  it('coincide por palabras sin tildes y sugiere localidades y lugares', () => {
    expect(coincideBusqueda('Lagunas de Yala Yala', 'laguna de yala')).toBe(true);
    expect(coincideBusqueda('Pucará de Tilcara', 'PUCARA')).toBe(true);
    expect(coincideBusqueda('Salinas Grandes', 'tilcara')).toBe(false);
    const s = sugerencias(lugares, 'tilc');
    expect(s.map(x => x.tipo)).toEqual(['localidad', 'lugar']);
  });

  it('lineasCercanas se queda con la parada más cercana por línea y descarta las aproximadas', () => {
    const r = lineasCercanas([
      paradaCercana('35', 'Nogales 3', 2700),
      paradaCercana('35', 'Los Nogales', 1876),
      paradaCercana('servicio-humahuaca', 'Parada aproximada', 100),
    ], lineasUrbanas);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ id: '35', nombre: 'Linea 35', operador: 'Santa Ana', distanciaM: 1876 });
    expect(r[0].parada.nombre).toBe('Los Nogales');
  });
});

describe('MapasPage', () => {
  beforeEach(() => {
    getLugares = () => of(lugares);
    getParadas = () => of(paradas);
    getTrazado = () => of({ linea_id: 'rn9', fuente: 'recto', puntos: [] });
    getCercanas = () => of({ paradas: [], fuente: 'colejuy', actualizado_en: '' });
  });

  it('escribir filtra la lista sin navegar y sugiere el lugar aunque falte una letra (laguna → lagunas)', async () => {
    const harness = await abrir('/mapas');
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate');
    const campo = harness.routeNativeElement!.querySelector('#buscar-lugar') as HTMLInputElement;
    campo.value = 'pintor';
    campo.dispatchEvent(new Event('input'));
    harness.detectChanges();
    expect(filas(harness)).toEqual(['paleta del pintor']);
    expect(navegar).not.toHaveBeenCalled();
    expect(harness.routeNativeElement!.querySelector('#sugerencias-lugar li')?.textContent).toContain('paleta del pintor');
  });

  it('la ficha muestra la línea urbana con parada cercana y el Tren Solar cuando hay estación cerca', async () => {
    getCercanas = () => of({ paradas: [paradaCercana('35', 'Los Nogales', 1876)], fuente: 'colejuy', actualizado_en: '' });
    getLugares = () => of([{ ...lugar('pucara-de-tilcara', 'quebrada', 'Tilcara'), lat: -23.5895, lng: -65.4024 }]);
    const harness = await abrir('/mapas?lugar=pucara-de-tilcara');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const texto = harness.routeNativeElement!.querySelector('.acercarse')?.textContent ?? '';
    expect(texto).toContain('Linea 35');
    expect(texto).toContain('Los Nogales');
    expect(texto).toContain('1,9 km');
    expect(texto).toContain('Tren Solar');
    expect(texto).toContain('Estación Tilcara');
  });

  it('sigue la maqueta: hero, tarjeta de filtros con Desde/Hasta y mapa con leyenda', async () => {
    const harness = await abrir('/mapas');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toContain('en el mapa');
    expect(el.querySelector('.filtros-titulo')?.textContent).toContain('Filtros');
    expect(el.querySelector('#origen')).toBeTruthy();
    expect(el.querySelector('#destino')).toBeTruthy();
    expect(el.querySelector('yapa-mapa')).toBeTruthy();
    expect(el.querySelector('.leyenda')?.textContent).toContain('Lugares turísticos');
    expect(filas(harness).length).toBe(4);
  });

  it('Buscar en el mapa sin destino avisa junto al campo; con destino lo enfoca y conserva el origen', async () => {
    const harness = await abrir('/mapas');
    const el = harness.routeNativeElement!;
    const form = el.querySelector('form.filtros') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    harness.detectChanges();
    expect(el.querySelector('#error-mapa')?.textContent).toContain('Elegí a qué lugar querés llegar');

    const destino = el.querySelector('#destino') as HTMLSelectElement;
    destino.value = 'salinas-grandes';
    destino.dispatchEvent(new Event('change'));
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();
    const url = TestBed.inject(Router).url;
    expect(url).toContain('lugar=salinas-grandes');
    expect(url).toContain('origen=terminal-jjs');
    expect(el.querySelector('.ficha h2')?.textContent).toContain('salinas grandes');
  });

  it('q y zona se intersectan sin distinguir tildes; lugares sin coordenadas quedan en la lista (M02, M03)', async () => {
    let harness = await abrir('/mapas?q=MAIMARA&zona=quebrada');
    expect(filas(harness)).toEqual(['paleta del pintor']);

    TestBed.resetTestingModule();
    harness = await abrir('/mapas?zona=puna');
    expect(filas(harness)).toEqual(['salinas grandes', 'lugar sin coordenadas']);
    expect(harness.routeNativeElement!.textContent).toContain('1 sin ubicación confirmada');
  });

  it('pin, fila y URL identifican el mismo lugar; la ficha usa solo fotos del lugar (M01, M14)', async () => {
    const harness = await abrir('/mapas');
    const fila = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('.fila'))
      .find(b => b.textContent?.includes('pucara de tilcara'))!;
    fila.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('lugar=pucara-de-tilcara');
    const ficha = harness.routeNativeElement!.querySelector('.ficha')!;
    expect(ficha.querySelector('h2')?.textContent).toContain('pucara de tilcara');
    expect(ficha.querySelector('img')?.getAttribute('src')).toBe('/img/tilcara.jpg');
    expect(ficha.textContent).toContain('Bernard Gagnon');

    TestBed.resetTestingModule();
    const otra = await abrir('/mapas?lugar=salinas-grandes');
    // El dato le asigna la foto del Cerro de los Siete Colores: no se muestra como si fuera Salinas Grandes.
    expect(otra.routeNativeElement!.querySelector('.ficha img')).toBeNull();

    TestBed.resetTestingModule();
    const paleta = await abrir('/mapas?lugar=paleta-del-pintor');
    // Aunque la base le asigne la foto de zona, la Paleta del Pintor tiene foto propia.
    expect(paleta.routeNativeElement!.querySelector('.ficha img')?.getAttribute('src')).toBe('/img/paleta-del-pintor.jpg');
  });

  it('la ficha precarga «Hasta» y enlaza Cómo llegar con el origen elegido (M09)', async () => {
    const harness = await abrir('/mapas?lugar=salinas-grandes');
    const el = harness.routeNativeElement!;
    expect((el.querySelector('#destino') as HTMLSelectElement).value).toBe('salinas-grandes');
    const enlace = Array.from(el.querySelectorAll<HTMLAnchorElement>('.ficha a'))
      .find(a => a.textContent?.includes('Cómo llegar'))!;
    expect(enlace.getAttribute('href')).toBe('/como-llegar/salinas-grandes?origen=terminal-jjs');
  });

  it('un lugar fuera del filtro ofrece quitar el filtro en vez de seleccionar un pin oculto (M11)', async () => {
    const harness = await abrir('/mapas?zona=puna&lugar=pucara-de-tilcara');
    expect(harness.routeNativeElement!.querySelector('.ficha')).toBeNull();
    expect(harness.routeNativeElement!.textContent).toContain('no pertenece al filtro actual');
  });

  it('si fallan las paradas, los lugares siguen operables y la capa se explica (M10)', async () => {
    getParadas = () => throwError(() => new Error('red'));
    const harness = await abrir('/mapas');
    expect(filas(harness).length).toBe(4);
    expect(harness.routeNativeElement!.textContent).toContain('No pudimos cargar las paradas');
  });

  it('lista las paradas sin ubicación y deshabilita la conexión sin orden completo (M05)', async () => {
    const harness = await abrir('/mapas');
    expect(harness.routeNativeElement!.textContent).toContain('Paradas sin ubicación confirmada: Purmamarca Pueblo.');
    const conexion = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('.capa input'))[2];
    expect(conexion.disabled).toBe(true);
  });

  it('con trazado por el camino habilita la ruta entre paradas y lo explica', async () => {
    getTrazado = () => of({ linea_id: 'rn9', fuente: 'camino', puntos: [[-24.2, -65.3], [-24, -65.35], [-23.7, -65.45]] });
    const harness = await abrir('/mapas?capas=lugares,paradas,conexiones');
    const conexion = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('.capa input'))[2];
    expect(conexion.disabled).toBe(false);
    expect(conexion.checked).toBe(true);
    expect(harness.routeNativeElement!.textContent).toContain('RN9 por el camino entre paradas');
    expect(harness.routeNativeElement!.querySelector('.leyenda')?.textContent).toContain('Rutas principales');
  });

  it('normaliza el alias capa sin perder los demás filtros (M08)', async () => {
    const harness = await abrir('/mapas?capa=paradas&zona=puna');
    await harness.fixture.whenStable();
    const url = TestBed.inject(Router).url;
    expect(url).toContain('capas=paradas');
    expect(url).not.toContain('capa=');
    expect(url).toContain('zona=puna');
  });
});
