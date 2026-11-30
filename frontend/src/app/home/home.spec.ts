import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { DestacadoHome } from '../editorial/editorial.data';
import { TransporteService } from '../transporte.service';
import { Hospedaje } from '../hospedaje.types';
import { HomePage, basesDeHospedajes, resolverDestacados } from './home';

function lugar(slug: string, localidad: string, zona_slug = 'quebrada'): Lugar {
  return {
    id: slug.length, nombre: slug, slug, lat: -23.7, lng: -65.4, altitud_m: 2300,
    descripcion: 'Descripción.', como_llegar: 'Acceso.', mejor_epoca: 'Todo el año.',
    foto: 'purmamarca.jpg', zona: 'Quebrada', zona_slug, datos_json: { localidad },
  };
}

const catalogo: Lugar[] = [
  lugar('salinas-grandes', 'Salinas Grandes', 'puna'),
  lugar('pucara-de-tilcara', 'Tilcara'),
  lugar('cerro-siete-colores', 'Purmamarca'),
  lugar('parque-nacional-calilegua', 'Libertador General San Martín', 'yungas'),
];

async function crear(getLugares: () => unknown = () => of(catalogo)) {
  const transporte = { getComoLlegar: vi.fn(), getParadasRN9: vi.fn(), getTrazado: vi.fn() };
  await TestBed.configureTestingModule({
    imports: [HomePage],
    providers: [
      provideRouter([]),
      { provide: CatalogoService, useValue: { getLugares, getZonas: () => of([]) } },
      { provide: TransporteService, useValue: transporte },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(HomePage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, transporte };
}

describe('resolverDestacados', () => {
  const destacados: DestacadoHome[] = [
    { id: 'a', titulo: 'Salinas', bajada: '', destino: { tipo: 'lugar', slug: 'salinas-grandes' }, foto: null },
    { id: 'b', titulo: 'Tilcara', bajada: '', destino: { tipo: 'localidad', nombre: 'Tilcara', zonaSlug: 'quebrada' }, foto: null },
    { id: 'c', titulo: 'La Quebrada', bajada: '', destino: { tipo: 'zona', slug: 'quebrada' }, foto: null },
    { id: 'd', titulo: 'Inexistente', bajada: '', destino: { tipo: 'lugar', slug: 'no-existe' }, foto: null },
  ];

  it('lugar, localidad y región abren destinos distintos; un destino ausente se omite (H09)', () => {
    const r = resolverDestacados(destacados, catalogo);
    expect(r.map(d => d.id)).toEqual(['a', 'b', 'c']);
    expect(r[0]).toMatchObject({ ruta: ['/lugares', 'salinas-grandes'], query: {} });
    expect(r[1]).toMatchObject({ ruta: ['/explorar'], query: { localidad: 'Tilcara', zona: 'quebrada' } });
    expect(r[2]).toMatchObject({ ruta: ['/zonas'], query: { zona: 'quebrada' } });
  });
});

describe('basesDeHospedajes', () => {
  it('cuenta alojamientos reales por localidad, de más a menos, hasta tres', () => {
    const h = (localidad: string) => ({ localidad } as Hospedaje);
    expect(basesDeHospedajes([h('Tilcara'), h('Purmamarca'), h('Tilcara'), h('Huacalera'), h('Yala'), h(' ')])).toEqual([
      { localidad: 'Tilcara', cantidad: 2 },
      { localidad: 'Huacalera', cantidad: 1 },
      { localidad: 'Purmamarca', cantidad: 1 },
    ]);
  });
});

describe('HomePage', () => {
  it('muestra el hero de la maqueta, el buscador y los cinco accesos con rutas reales (H01, H03)', async () => {
    const { el } = await crear();
    expect(el.querySelector('h1')?.textContent).toContain('Revista para soñar');
    expect(el.querySelector('label[for="buscar-home"]')?.textContent).toContain('¿Qué querés descubrir?');
    const accesos = [...el.querySelectorAll<HTMLAnchorElement>('.accesos a')].map(a => a.getAttribute('href'));
    expect(accesos).toEqual(['/zonas', '/mapas', '/imperdibles', '/dormir', '/travesia']);
    expect(el.querySelector('app-site-header')).toBeTruthy();
  });

  it('el buscador navega a /explorar?q= con el texto recortado y valida vacío sin navegar (H02)', async () => {
    const { fixture, el } = await crear();
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const input = el.querySelector<HTMLInputElement>('#buscar-home')!;
    const form = el.querySelector<HTMLFormElement>('form.buscador')!;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(navegar).not.toHaveBeenCalled();
    expect(el.querySelector('#error-busqueda')?.textContent).toContain('Escribí un lugar o una localidad');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    input.value = '  Purmámarca ';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    expect(navegar).toHaveBeenCalledWith(['/explorar'], { queryParams: { q: 'Purmámarca' } });
  });

  it('no monta el mapa Leaflet ni consulta transporte al entrar (H04)', async () => {
    const { el, transporte } = await crear();
    expect(el.querySelector('yapa-mapa')).toBeNull();
    expect(transporte.getComoLlegar).not.toHaveBeenCalled();
    expect(transporte.getParadasRN9).not.toHaveBeenCalled();
    expect(el.querySelector('#origen, #destino')).toBeNull();
    expect(el.textContent).not.toContain('Próximos servicios');
  });

  it('el carrusel solo muestra destinos que existen en el catálogo (H08, H09)', async () => {
    const { el } = await crear();
    const titulos = [...el.querySelectorAll('.destacado strong')].map(s => s.textContent?.trim());
    expect(titulos).toContain('Salinas Grandes');
    expect(titulos).toContain('Tilcara');
    expect(titulos).not.toContain('Lagunas de Yala');
    expect(el.querySelector('a.ver-todos')?.getAttribute('href')).toBe('/imperdibles');
  });

  it('un error de catálogo conserva buscador y accesos y ofrece reintentar (H10)', async () => {
    const { el } = await crear(() => throwError(() => new Error('caído')));
    expect(el.querySelector('.carrusel [role="alert"]')?.textContent).toContain('No pudimos cargar los lugares destacados');
    expect(el.querySelector('#buscar-home')).toBeTruthy();
    expect(el.querySelectorAll('.accesos a').length).toBe(5);
  });

  it('las anclas históricas llevan a los nuevos destinos (H11)', async () => {
    const { el } = await crear();
    for (const id of ['zonas', 'mapa', 'imperdibles', 'hospedajes', 'fotos', 'guias']) {
      expect(el.querySelector(`#${id}`), id).toBeTruthy();
    }
    expect(el.querySelector('#fotos a')?.getAttribute('href')).toBe('/explorar#fotos');
    expect(el.querySelector('#guias a')?.getAttribute('href')).toBe('/zonas#guias');
  });
});
