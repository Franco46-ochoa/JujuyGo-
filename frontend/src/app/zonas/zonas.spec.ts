import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { CatalogoService } from '../catalogo.service';
import { Lugar, Zona } from '../catalogo.types';
import { HospedajeService } from '../hospedaje.service';
import { Guia } from '../hospedaje.types';
import { ZonasPage, esTarjetaAncha } from './zonas';

const lugar = (slug: string, zona: string, localidad: string): Lugar => ({
  id: slug.length, nombre: `Lugar ${slug}`, slug, lat: -23.5, lng: -65.4, altitud_m: null,
  descripcion: `Descripción de ${slug}`, como_llegar: '', mejor_epoca: '', foto: null,
  zona, zona_slug: zona, datos_json: { localidad },
});

const zonas: Zona[] = [
  { id: 1, nombre: 'Quebrada', slug: 'quebrada', descripcion: 'Pueblos y cerros de colores.', orden: 1, lugar_destacado: null },
  { id: 2, nombre: 'Puna', slug: 'puna', descripcion: 'Salinas y lagunas altoandinas.', orden: 2, lugar_destacado: null },
  { id: 3, nombre: 'Yungas', slug: 'yungas', descripcion: 'Selva de montaña.', orden: 3, lugar_destacado: null },
];

const guias: Guia[] = [
  { id: 1, nombre: 'Ana Quispe', zona_slug: 'puna', especialidad: 'Salinas', fuente: 'Registro provincial', verificado: true },
  { id: 2, nombre: 'Sin zona', zona_slug: null, especialidad: null, fuente: 'Registro', verificado: false },
];

let getLugares: (zona?: string) => Observable<Lugar[]>;
let getGuias: () => Observable<Guia[]>;

async function abrir(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'zonas', component: ZonasPage }, { path: '**', children: [] }]),
      { provide: CatalogoService, useValue: { getZonas: () => of(zonas), getLugares: (z?: string) => getLugares(z) } },
      { provide: HospedajeService, useValue: { getGuias: () => getGuias() } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, ZonasPage);
  harness.detectChanges();
  return harness;
}

const texto = (harness: RouterTestingHarness) => harness.routeNativeElement!.textContent ?? '';

describe('esTarjetaAncha', () => {
  it('ensancha una de las dos últimas de cada grupo de cinco, solo si tiene foto propia', () => {
    const conFoto = (slug: string) => ({ ...lugar(slug, 'quebrada', 'Tilcara'), foto: 'tilcara.jpg' });
    const sinFoto = (slug: string) => lugar(slug, 'quebrada', 'Tilcara');
    const lista = [sinFoto('a'), sinFoto('b'), sinFoto('c'), sinFoto('d'), { ...conFoto('pucara-de-tilcara') }];
    expect(lista.map((_, i) => esTarjetaAncha(i, lista))).toEqual([false, false, false, false, true]);
    expect(esTarjetaAncha(3, lista.slice(0, 4))).toBe(false);
  });
});

describe('ZonasPage', () => {
  beforeEach(() => {
    getLugares = zona => of([lugar(`${zona}-a`, zona!, 'Tilcara'), lugar(`${zona}-b`, zona!, 'Tilcara')]);
    getGuias = () => of(guias);
  });

  it('sin query muestra la Quebrada con sus lugares y localidades (Z01)', async () => {
    const harness = await abrir('/zonas');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toContain('sus regiones');
    expect(el.querySelector('.selector a[aria-current="page"] .selector-nombre')?.textContent?.trim()).toBe('Quebrada');
    expect(texto(harness)).toContain('Pueblos y cerros de colores.');
    expect(el.querySelectorAll('app-lugar-foto-card').length).toBe(2);
    expect(el.querySelectorAll('.datos a[href*="localidad"]').length).toBe(1);
  });

  it('un enlace directo a Puna restaura la región y filtra guías por zona (Z02, Z11)', async () => {
    const harness = await abrir('/zonas?zona=puna');
    expect(harness.routeNativeElement!.querySelector('.selector a[aria-current="page"] .selector-nombre')?.textContent?.trim()).toBe('Puna');
    expect(texto(harness)).toContain('Ana Quispe');
    expect(texto(harness)).toContain('Dato verificado');
    expect(texto(harness)).not.toContain('Sin zona');
  });

  it('una región desconocida tiene salida y no consulta lugares (Z04)', async () => {
    const pedidas: (string | undefined)[] = [];
    getLugares = zona => { pedidas.push(zona); return of([]); };
    const harness = await abrir('/zonas?zona=atlantida');
    expect(texto(harness)).toContain('No encontramos esa región');
    expect(pedidas).toEqual([]);
  });

  it('la respuesta tardía de una región anterior no pisa la elegida (Z08)', async () => {
    const pendientes = new Map<string, Subject<Lugar[]>>();
    getLugares = zona => {
      const s = new Subject<Lugar[]>();
      pendientes.set(zona!, s);
      return s;
    };
    const harness = await abrir('/zonas?zona=puna');
    await harness.navigateByUrl('/zonas?zona=yungas');
    pendientes.get('yungas')!.next([lugar('yungas-a', 'yungas', 'Calilegua')]);
    pendientes.get('puna')!.next([lugar('puna-a', 'puna', 'Abra Pampa')]);
    harness.detectChanges();
    expect(texto(harness)).toContain('Lugar yungas-a');
    expect(texto(harness)).not.toContain('Lugar puna-a');
  });

  it('error de lugares permite reintentar sin perder la región (Z10)', async () => {
    let falla = true;
    getLugares = zona => falla ? throwError(() => new Error('red')) : of([lugar('puna-a', zona!, 'Abra Pampa')]);
    const harness = await abrir('/zonas?zona=puna');
    expect(texto(harness)).toContain('No pudimos cargar los lugares');
    falla = false;
    (harness.routeNativeElement!.querySelector('.region-lugares button') as HTMLButtonElement).click();
    harness.detectChanges();
    expect(texto(harness)).toContain('Lugar puna-a');
    expect(harness.routeNativeElement!.querySelector('.selector a[aria-current="page"] .selector-nombre')?.textContent?.trim()).toBe('Puna');
  });

  it('el error de guías no borra los lugares y no inventa perfiles (Z12)', async () => {
    getGuias = () => throwError(() => new Error('red'));
    const harness = await abrir('/zonas?zona=puna');
    expect(texto(harness)).toContain('No pudimos consultar los registros de guías');
    expect(harness.routeNativeElement!.querySelectorAll('app-lugar-foto-card').length).toBe(2);
    expect(harness.routeNativeElement!.querySelector('#guias img')).toBeNull();
  });
});
