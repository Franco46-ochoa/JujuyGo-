import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { PuntoTransporte } from '../como-llegar/como-llegar.types';
import { TrazadoLinea, TransporteService } from '../transporte.service';
import { MapasPage, leerCapas } from './mapas';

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

let getLugares: () => Observable<Lugar[]>;
let getParadas: () => Observable<PuntoTransporte[]>;
let getTrazado: () => Observable<TrazadoLinea>;

async function abrir(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'mapas', component: MapasPage }, { path: '**', children: [] }]),
      { provide: CatalogoService, useValue: { getLugares: () => getLugares() } },
      { provide: TransporteService, useValue: { getParadasRN9: () => getParadas(), getTrazado: () => getTrazado() } },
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

describe('MapasPage', () => {
  beforeEach(() => {
    getLugares = () => of(lugares);
    getParadas = () => of(paradas);
    getTrazado = () => of({ linea_id: 'rn9', fuente: 'recto', puntos: [] });
  });

  it('muestra el mapa en el primer viewport, sin formulario Desde/Hasta (M09, M13)', async () => {
    const harness = await abrir('/mapas');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toContain('Explorá Jujuy en el mapa');
    expect(el.querySelector('yapa-mapa')).toBeTruthy();
    expect(el.querySelector('#origen')).toBeNull();
    expect(filas(harness).length).toBe(4);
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
    const otra = await abrir('/mapas?lugar=paleta-del-pintor');
    // La base le asigna la foto del Cerro de los Siete Colores: no se muestra como si fuera la Paleta.
    expect(otra.routeNativeElement!.querySelector('.ficha img')).toBeNull();
  });

  it('Cómo llegar abre el formulario precargado y navega con origen y destino (M09)', async () => {
    const harness = await abrir('/mapas?lugar=salinas-grandes');
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const boton = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('.ficha button'))
      .find(b => b.textContent?.includes('Cómo llegar'))!;
    boton.click();
    harness.detectChanges();
    expect((harness.routeNativeElement!.querySelector('#destino') as HTMLSelectElement).value).toBe('salinas-grandes');
    (harness.routeNativeElement!.querySelector('form.como-llegar') as HTMLFormElement)
      .dispatchEvent(new Event('submit', { cancelable: true }));
    expect(navegar).toHaveBeenCalledWith(['/como-llegar', 'salinas-grandes'], { queryParams: { origen: 'terminal-jjs' } });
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
    expect(harness.routeNativeElement!.textContent).toContain('Sin ubicación confirmada: Purmamarca Pueblo.');
    const conexion = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('.capa input'))[2];
    expect(conexion.disabled).toBe(true);
  });

  it('con trazado por el camino habilita la ruta entre paradas y lo explica', async () => {
    getTrazado = () => of({ linea_id: 'rn9', fuente: 'camino', puntos: [[-24.2, -65.3], [-24, -65.35], [-23.7, -65.45]] });
    const harness = await abrir('/mapas?capas=lugares,paradas,conexiones');
    const conexion = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('.capa input'))[2];
    expect(conexion.disabled).toBe(false);
    expect(conexion.checked).toBe(true);
    expect(harness.routeNativeElement!.textContent).toContain('Línea por el camino que une las paradas');
    expect(harness.routeNativeElement!.textContent).toContain('Ruta entre paradas');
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
