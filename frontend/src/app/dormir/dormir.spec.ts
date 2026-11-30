import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { HospedajeService } from '../hospedaje.service';
import { Hospedaje } from '../hospedaje.types';
import { DormirPage, contactoSeguro } from './dormir';

const h = (slug: string, localidad: string, tipo: Hospedaje['tipo'] = 'hotel', contacto_url: string | null = null): Hospedaje => ({
  id: slug.length, nombre: slug, slug, tipo, localidad, zona_slug: 'quebrada', descripcion: null,
  contacto_url, fuente: 'por verificar', verificado: false,
});

const seed = [
  h('hotel-huacalera', 'Huacalera'), h('las-terrazas', 'Purmamarca'), h('la-comarca', 'Purmamarca'),
  h('el-reposo', 'Tilcara'), h('con-los-angeles', 'Tilcara', 'posada'), h('vientonorte', 'Tilcara', 'hotel', 'javascript:alert(1)'),
];

let getHospedajes: () => Observable<Hospedaje[]>;

async function abrir(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'dormir', component: DormirPage }, { path: '**', children: [] }]),
      { provide: HospedajeService, useValue: { getHospedajes: () => getHospedajes() } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, DormirPage);
  harness.detectChanges();
  return harness.routeNativeElement!;
}

describe('contactoSeguro', () => {
  it('solo acepta http/https (D04)', () => {
    expect(contactoSeguro('https://hotel.example')).toBe('https://hotel.example/');
    expect(contactoSeguro('javascript:alert(1)')).toBeNull();
    expect(contactoSeguro('no es url')).toBeNull();
  });
});

describe('DormirPage', () => {
  beforeEach(() => { getHospedajes = () => of(seed); });

  it('lista los seis del seed como datos por verificar, sin reservas ni enlaces ficticios (D01, D03, D08)', async () => {
    const el = await abrir('/dormir');
    expect(el.querySelectorAll('.tarjeta')).toHaveLength(6);
    expect(el.querySelectorAll('.verificacion:not(.verificado)')).toHaveLength(6);
    expect(el.querySelectorAll('a[href^="javascript"]')).toHaveLength(0);
    expect(el.textContent).not.toMatch(/Reservar|reseñas|★/);
    expect(el.querySelectorAll('button[disabled]').length).toBeGreaterThanOrEqual(6);
  });

  it('Tilcara encuentra sus tres alojamientos y Puna queda vacía (D02)', async () => {
    let el = await abrir('/dormir?localidad=Tilcara');
    expect(el.querySelectorAll('.tarjeta')).toHaveLength(3);
    TestBed.resetTestingModule();
    el = await abrir('/dormir?zona=puna');
    expect(el.querySelectorAll('.tarjeta')).toHaveLength(0);
    expect(el.textContent).toContain('No hay alojamientos cargados con esos filtros');
  });

  it('la foto del hero se rotula como localidad y cercanía queda deshabilitada con motivo (D05, D08)', async () => {
    const el = await abrir('/dormir');
    expect(el.textContent).toContain('no es un alojamiento');
    expect((el.querySelector('select[disabled]') as HTMLSelectElement).getAttribute('aria-describedby')).toBe('motivo-cercania');
  });

  it('un error de la API ofrece reintentar (D10)', async () => {
    getHospedajes = () => throwError(() => new Error('red'));
    const el = await abrir('/dormir');
    expect(el.textContent).toContain('No pudimos cargar los alojamientos');
  });
});
