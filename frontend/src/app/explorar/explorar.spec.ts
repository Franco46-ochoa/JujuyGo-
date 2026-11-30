import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { ExplorarPage, filtrarLugares } from './explorar';

const lugar = (slug: string, zona: string, localidad?: string): Lugar => ({
  id: slug.length, nombre: slug.replace(/-/g, ' '), slug, lat: -23.5, lng: -65.4, altitud_m: null,
  descripcion: '', como_llegar: '', mejor_epoca: '', foto: null, zona, zona_slug: zona,
  datos_json: localidad ? { localidad } : {},
});

const lugares = [
  lugar('pucara-de-tilcara', 'quebrada', 'Tilcara'),
  lugar('garganta-del-diablo', 'quebrada', 'Tilcara'),
  lugar('cerro-siete-colores', 'quebrada', 'Purmamarca'),
  lugar('salinas-grandes', 'puna'),
];

async function abrir(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'explorar', component: ExplorarPage }, { path: '**', children: [] }]),
      { provide: CatalogoService, useValue: { getLugares: () => of(lugares) } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, ExplorarPage);
  harness.detectChanges();
  return harness.routeNativeElement!;
}

describe('filtrarLugares', () => {
  it('«Purmámarca» equivale a «purmamarca» y zona/localidad se intersectan (E01, E07)', () => {
    expect(filtrarLugares(lugares, 'Purmámarca', '', '').map(l => l.slug)).toEqual(['cerro-siete-colores']);
    expect(filtrarLugares(lugares, '', 'quebrada', 'tilcara')).toHaveLength(2);
    expect(filtrarLugares(lugares, 'pucara', 'quebrada', 'Tilcara')).toHaveLength(1);
    expect(filtrarLugares(lugares, '', 'puna', 'Tilcara')).toHaveLength(0);
  });
});

describe('ExplorarPage', () => {
  it('aplica la búsqueda que llega desde el Home (E10)', async () => {
    const el = await abrir('/explorar?q=tilcara');
    expect(el.querySelector('#resultados-titulo')?.textContent).toContain('2 lugares');
    expect((el.querySelector('#buscar') as HTMLInputElement).value).toBe('tilcara');
  });

  it('cero resultados anuncia la cantidad y ofrece limpiar (E02)', async () => {
    const el = await abrir('/explorar?q=atlantida');
    expect(el.querySelector('#resultados-titulo')?.textContent).toContain('0 lugares');
    expect(el.textContent).toContain('Ningún lugar coincide');
  });

  it('una región desconocida avisa y no muestra otra región en silencio (E08)', async () => {
    const el = await abrir('/explorar?zona=atlantida');
    expect(el.textContent).toContain('Esa región no existe');
    expect(el.querySelectorAll('app-lugar-foto-card')).toHaveLength(0);
  });

  it('monta la galería en #fotos (E11)', async () => {
    const el = await abrir('/explorar');
    expect(el.querySelector('#fotos app-fotos-actividades')).toBeTruthy();
  });
});
