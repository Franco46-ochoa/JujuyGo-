import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AccesoService, ResumenAcceso } from '../acceso';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { ImperdiblesPage, resolverImperdibles } from './imperdibles';

const lugar = (slug: string, zona = 'quebrada'): Lugar => ({
  id: slug.length, nombre: slug, slug, lat: -23.5, lng: -65.4, altitud_m: null, descripcion: '',
  como_llegar: '', mejor_epoca: '', foto: null, zona, zona_slug: zona, datos_json: {},
});

const catalogo = [lugar('pucara-de-tilcara'), lugar('cerro-siete-colores'), lugar('salinas-grandes', 'puna'), lugar('otro-lugar')];

const resumenPorDefecto: ResumenAcceso = { modo: 'colectivo', texto: 'Colectivo', duracion: '~1 h 50 min', trasladoLocal: false };

async function abrir(url: string, resumen: ResumenAcceso = resumenPorDefecto) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'imperdibles', component: ImperdiblesPage }, { path: '**', children: [] }]),
      { provide: CatalogoService, useValue: { getLugares: () => of(catalogo) } },
      { provide: AccesoService, useValue: { resumen: () => of(resumen) } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, ImperdiblesPage);
  harness.detectChanges();
  return harness.routeNativeElement!;
}

describe('resolverImperdibles', () => {
  it('solo slugs reales, en orden editorial y sin agregar lugares fuera de la selección (I01)', () => {
    expect(resolverImperdibles(catalogo).map(i => i.lugar.slug)).toEqual(['cerro-siete-colores', 'pucara-de-tilcara', 'salinas-grandes']);
  });
});

describe('ImperdiblesPage', () => {
  it('muestra el destacado sin «de la semana» y la duración real del acceso (I08)', async () => {
    const el = await abrir('/imperdibles');
    expect(el.querySelector('#destacado-titulo')?.textContent).toContain('pucara-de-tilcara');
    expect(el.textContent).toContain('Yapa destacada');
    expect(el.textContent).not.toContain('de la semana');
    expect(el.querySelectorAll('app-imperdible-card')).toHaveLength(3);
    expect(el.textContent).toContain('~1 h 50 min');
  });

  it('categoría y región se intersectan; el destacado respeta el filtro (I06, I08)', async () => {
    const el = await abrir('/imperdibles?categoria=naturaleza&zona=puna');
    expect(el.querySelectorAll('app-imperdible-card')).toHaveLength(1);
    expect(el.querySelector('#destacado-titulo')).toBeNull();
  });

  it('gastronomía queda deshabilitada con motivo y un filtro desconocido ofrece limpiar', async () => {
    let el = await abrir('/imperdibles');
    expect(el.querySelector('.deshabilitada')?.textContent).toContain('Gastronomía');
    TestBed.resetTestingModule();
    el = await abrir('/imperdibles?categoria=gastronomia');
    expect(el.textContent).toContain('Ese filtro no existe');
  });

  it('respeta las mayúsculas del nombre de la parada en la tarjeta', async () => {
    const el = await abrir('/imperdibles?categoria=naturaleza&zona=puna', {
      modo: 'colectivo',
      texto: 'Colectivo hasta Purmamarca Cruce + traslado aparte',
      duracion: null,
      trasladoLocal: true,
    });
    const acceso = el.querySelector('app-imperdible-card .acceso')?.textContent ?? '';
    expect(acceso).toContain('Cómo llegar: colectivo hasta Purmamarca Cruce + traslado aparte');
    expect(acceso).not.toContain('purmamarca cruce');
    expect(el.querySelector('app-imperdible-card .duracion')).toBeNull();
  });
});
