import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
} from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../auth.service';
import { CatalogoService } from '../catalogo.service';
import { Lugar, Zona } from '../catalogo.types';
import { ComoLlegarPage } from '../como-llegar/como-llegar';
import { HomePage } from '../home/home';
import { HospedajeService } from '../hospedaje.service';
import { LugarDetallePage } from '../lugar-detalle/lugar-detalle';
import { NoEncontradoPage } from '../no-encontrado/no-encontrado';
import { routes } from '../app.routes';
import { TransporteService } from '../transporte.service';
import { TravesiaPage } from '../travesia/travesia';
import { TravesiaService } from '../travesia/travesia.service';
import { TravesiasGuardadasService } from '../travesia/travesias-guardadas.service';
import { UrbanoService } from '../urbano.service';
import { SiteHeaderComponent } from './site-header';

const zonas: Zona[] = [{
  id: 1,
  nombre: 'Quebrada',
  slug: 'quebrada',
  descripcion: 'Descripción de quebrada',
  orden: 1,
  lugar_destacado: {
    nombre: 'Purmamarca',
    slug: 'purmamarca',
    altitud_m: 2324,
    foto: 'purmamarca.jpg',
    como_llegar: 'Consultá los horarios vigentes.',
  },
}];

const lugar: Lugar = {
  id: 1,
  nombre: 'Cerro de los Siete Colores',
  slug: 'cerro-siete-colores',
  lat: -23.7448,
  lng: -65.4995,
  altitud_m: 2324,
  descripcion: 'Formaciones de distintos tonos rodean Purmamarca.',
  como_llegar: 'Hay servicios regulares hasta Purmamarca.',
  mejor_epoca: 'Todo el año.',
  foto: 'purmamarca.jpg',
  zona: 'Quebrada',
  zona_slug: 'quebrada',
  datos_json: { localidad: 'Purmamarca' },
};

async function crearHeader(variante: 'sobre-foto' | 'papel' = 'papel'): Promise<ComponentFixture<SiteHeaderComponent>> {
  await TestBed.configureTestingModule({
    imports: [SiteHeaderComponent],
    providers: [provideRouter([{ path: '**', component: NoEncontradoPage }])],
  }).compileComponents();
  const fixture = TestBed.createComponent(SiteHeaderComponent);
  fixture.componentRef.setInput('variante', variante);
  fixture.detectChanges();
  return fixture;
}

function marcaDe(el: HTMLElement): HTMLElement {
  const marca = el.querySelector('app-site-header .marca') ?? el.querySelector('.marca');
  expect(marca).toBeTruthy();
  return marca as HTMLElement;
}

function providersPaginas(auth: unknown) {
  return [
    provideRouter([]),
    { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug: lugar.slug })) } },
    { provide: AuthService, useValue: auth },
    {
      provide: CatalogoService,
      useValue: { getZonas: () => of(zonas), getLugares: () => of([lugar]), getLugar: () => of(lugar) },
    },
    { provide: HospedajeService, useValue: { getHospedajes: () => of([]), getGuias: () => of([]) } },
    {
      provide: TravesiaService,
      useValue: {
        validar: (plan: unknown) => of({ plan, validado: true, tramos: [], conflictos: [] }),
        getContexto: () => of({ paradas: [], horarios: [], margenes: { base_minutos: 15, acceso_local_minutos: 30, accesos_locales: [] } }),
        redactarYapas: () => of({ mensajes: [] }),
        getProximos: () => of({ origen: {}, destino: {}, direccion: 'ida', servicios: [] }),
      },
    },
    { provide: TravesiasGuardadasService, useValue: { listar: vi.fn().mockResolvedValue([]), guardar: vi.fn(), borrar: vi.fn() } },
    { provide: TransporteService, useValue: { getParadasRN9: () => of([]), getComoLlegar: () => of(null) } },
    { provide: UrbanoService, useValue: { getRed: () => of(null), getLineas: () => of({ lines: [] }), getLinea: () => of(null), getFlota: () => of([]) } },
  ];
}

function authMock(sesion: unknown = null) {
  return {
    configurado: true,
    inicializado: signal(true),
    sesion: signal(sesion),
    error: signal(''),
    entrarConGoogle: vi.fn(),
    salir: vi.fn(),
  };
}

async function renderizarTravesia(sesion: unknown = null) {
  const auth = authMock(sesion);
  await TestBed.configureTestingModule({
    imports: [TravesiaPage],
    providers: providersPaginas(auth),
  }).compileComponents();
  const fixture = TestBed.createComponent(TravesiaPage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { el: fixture.nativeElement as HTMLElement, auth, fixture };
}

describe('SiteHeaderComponent', () => {
  it('muestra «JujuyGo» y no «Yapa» como marca en las cinco rutas', async () => {
    await TestBed.configureTestingModule({
      imports: [HomePage, LugarDetallePage, ComoLlegarPage, TravesiaPage, NoEncontradoPage],
      providers: providersPaginas(authMock()),
    }).compileComponents();

    const paginas = [HomePage, LugarDetallePage, ComoLlegarPage, TravesiaPage, NoEncontradoPage]
      .map(pagina => {
        const fixture = TestBed.createComponent(pagina);
        fixture.detectChanges();
        return fixture.nativeElement as HTMLElement;
      });

    for (const el of paginas) {
      const header = el.querySelector('app-site-header') as HTMLElement;
      expect(header).toBeTruthy();
      const marca = marcaDe(el);
      expect(marca.getAttribute('aria-label')).toBe('JujuyGo, inicio');
      expect(marca.querySelector('img')?.getAttribute('src')).toBe('/editorial/logo-jujuygo.webp');
      expect(header.textContent).not.toMatch(/\byapa\b/i);
    }
  }, 60_000);

  it('tiene las cinco secciones de la maqueta, la lupa a Explorar y el CTA, sin «Yapas» (H03)', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;

    const etiquetas = Array.from(el.querySelectorAll('.nav-items > li > .nav-enlace'))
      .map(a => a.textContent?.trim());
    expect(etiquetas).toEqual(['Zonas', 'Mapa', 'Imperdibles', 'Dormir', 'Travesía']);

    const cta = el.querySelector('.nav-cta') as HTMLAnchorElement;
    expect(cta.textContent).toContain('Planificá tu viaje');
    expect(cta.getAttribute('href')).toBe('/travesia');

    const lupa = el.querySelector('.nav-buscar') as HTMLAnchorElement;
    expect(lupa.getAttribute('href')).toBe('/explorar');
    expect(lupa.getAttribute('aria-label')).toBe('Buscar lugares');
    expect(el.textContent).not.toContain('Yapas');
    expect(el.textContent).not.toContain('Cómo llegar');
  });

  it('los desplegables de Zonas, Imperdibles y Dormir abren con click, cierran con Escape y devuelven el foco', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    try {
      const disparadores = Array.from(el.querySelectorAll<HTMLButtonElement>('.desplegable > button'));
      expect(disparadores.map(b => b.textContent?.trim())).toEqual(['Zonas', 'Imperdibles', 'Dormir']);
      const zonas = disparadores[0];
      expect(zonas.getAttribute('aria-expanded')).toBe('false');
      expect((el.querySelector('#submenu-zonas') as HTMLElement).hidden).toBe(true);

      zonas.click();
      fixture.detectChanges();
      expect(zonas.getAttribute('aria-expanded')).toBe('true');
      const enlaces = Array.from(el.querySelectorAll<HTMLAnchorElement>('#submenu-zonas a'));
      expect(enlaces[0].getAttribute('href')).toBe('/zonas');
      expect(enlaces.map(a => a.getAttribute('href'))).toContain('/zonas?zona=puna');

      enlaces[0].focus();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();
      expect(zonas.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(zonas);

      const imperdibles = Array.from(el.querySelectorAll<HTMLAnchorElement>('#submenu-imperdibles a')).map(a => a.getAttribute('href'));
      expect(imperdibles).toContain('/imperdibles?categoria=naturaleza');
      expect(imperdibles).not.toContain('/imperdibles?categoria=gastronomia');
    } finally {
      el.remove();
    }
  });

  it('abre el menú móvil, lo cierra con Escape devolviendo el foco y lo cierra al navegar', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    try {
      const boton = el.querySelector('.menu-boton') as HTMLButtonElement;
      expect(boton.getAttribute('aria-expanded')).toBe('false');
      expect(boton.getAttribute('aria-controls')).toBe('menu-movil');

      boton.click();
      fixture.detectChanges();
      expect(boton.getAttribute('aria-expanded')).toBe('true');
      const panel = el.querySelector('#menu-movil') as HTMLElement;
      expect(panel).toBeTruthy();
      expect(panel.querySelectorAll('.menu-items > li > a').length).toBe(6);
      expect(panel.querySelector('.menu-cta')).toBeTruthy();
      expect(document.body.style.overflow).toBe('hidden');

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();
      expect(el.querySelector('#menu-movil')).toBeNull();
      expect(boton.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(boton);
      expect(document.body.style.overflow).toBe('');

      boton.click();
      fixture.detectChanges();
      const enlace = el.querySelector('#menu-movil .menu-items a') as HTMLAnchorElement;
      enlace.click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(el.querySelector('#menu-movil')).toBeNull();
      expect(document.body.style.overflow).toBe('');
    } finally {
      el.remove();
      document.body.style.overflow = '';
    }
  });

  it('marca aria-current="page" en el ítem de la ruta activa', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    try {
      const enlaceTravesia = Array.from(el.querySelectorAll('.nav-items > li > a'))
        .find(a => a.textContent?.trim() === 'Travesía') as HTMLAnchorElement;
      enlaceTravesia.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(enlaceTravesia.getAttribute('aria-current')).toBe('page');
      const conCurrent = el.querySelectorAll('.nav-items .nav-enlace[aria-current="page"]');
      expect(conCurrent.length).toBe(1);
    } finally {
      el.remove();
    }
  });

  it('los títulos de las rutas terminan en «— JujuyGo»', () => {
    for (const ruta of routes) {
      expect(typeof ruta.title).toBe('string');
      expect(ruta.title as string).toMatch(/— JujuyGo$/);
    }
  });

  it('cada submenú empieza con la pestaña completa y todas las rutas existen', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;
    const primeros = ['zonas', 'imperdibles', 'dormir'].map(id => el.querySelector(`#submenu-${id} a`)?.getAttribute('href'));
    expect(primeros).toEqual(['/zonas', '/imperdibles', '/dormir']);
    const directos = Array.from(el.querySelectorAll<HTMLAnchorElement>('.nav-items > li > a')).map(a => a.getAttribute('href'));
    expect(directos).toEqual(['/mapas', '/travesia']);
    const rutas = routes.map(r => `/${r.path}`);
    for (const href of [...primeros, ...directos, '/explorar']) {
      expect(rutas, href!).toContain(href);
    }
  });

  it('marca la sección activa aunque la URL tenga query', async () => {
    const fixture = await crearHeader();
    await TestBed.inject(Router).navigateByUrl('/zonas?zona=puna');
    fixture.detectChanges();
    const activos = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.nav-items .nav-enlace[aria-current="page"]'),
    );
    expect(activos.map(a => a.textContent?.trim())).toEqual(['Zonas']);
  });

  it('en Travesía conserva «Entrar con Google» y el avatar según la sesión', async () => {
    const { el, auth, fixture } = await renderizarTravesia();
    const header = el.querySelector('app-site-header') as HTMLElement;
    expect(header).toBeTruthy();

    const entrar = header.querySelector('.auth-entrar') as HTMLButtonElement;
    expect(entrar).toBeTruthy();
    expect(entrar.textContent).toContain('Entrar con Google');
    expect(header.querySelector('.auth-avatar')).toBeNull();

    auth.sesion.set({
      id: 'user-1',
      email: 'viajera@example.com',
      user_metadata: { avatar_url: 'https://example.com/avatar.png' },
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const avatar = header.querySelector('.auth-avatar') as HTMLImageElement;
    expect(avatar).toBeTruthy();
    expect(avatar.getAttribute('src')).toBe('https://example.com/avatar.png');
    expect(header.querySelector('.auth-entrar')).toBeNull();
  });
});
