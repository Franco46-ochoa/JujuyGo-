import { TestBed } from '@angular/core/testing';
import { FavoritosService } from './favoritos.service';

describe('FavoritosService', () => {
  beforeEach(() => localStorage.clear());

  it('alterna un favorito y lo recuerda en este navegador', () => {
    const servicio = TestBed.inject(FavoritosService);
    servicio.alternar('pucara-de-tilcara');
    expect(servicio.es('pucara-de-tilcara')).toBe(true);
    expect(JSON.parse(localStorage.getItem('jujuygo:favoritos')!)).toEqual(['pucara-de-tilcara']);
    servicio.alternar('pucara-de-tilcara');
    expect(servicio.cantidad()).toBe(0);
  });

  it('ignora datos guardados inválidos', () => {
    localStorage.setItem('jujuygo:favoritos', '{"no":"es lista"}');
    TestBed.resetTestingModule();
    expect(TestBed.inject(FavoritosService).lista()).toEqual([]);
  });
});
