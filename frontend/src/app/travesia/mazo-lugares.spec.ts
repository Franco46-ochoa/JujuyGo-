import { TestBed } from '@angular/core/testing';
import { Lugar } from '../catalogo.types';
import { DecisionLugar, MazoLugaresComponent } from './mazo-lugares';

const lugar = (slug: string): Lugar => ({
  id: slug.length, nombre: `Lugar ${slug}`, slug, lat: -23.5, lng: -65.4, altitud_m: null,
  descripcion: `Descripción de ${slug}`, como_llegar: '', mejor_epoca: '', foto: null,
  zona: 'Quebrada', zona_slug: 'quebrada', datos_json: { localidad: 'Tilcara' },
});

function crear(favoritos: string[] = []) {
  const fixture = TestBed.createComponent(MazoLugaresComponent);
  const decisiones: DecisionLugar[] = [];
  fixture.componentRef.setInput('lugares', [lugar('a'), lugar('b'), lugar('c')]);
  fixture.componentRef.setInput('favoritos', favoritos);
  fixture.componentInstance.elegir.subscribe(d => decisiones.push(d));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const titulo = () => el.querySelector('.frente h3')?.textContent?.trim();
  const tocar = (selector: string) => {
    (el.querySelector(selector) as HTMLElement).click();
    fixture.detectChanges();
  };
  return { fixture, el, decisiones, titulo, tocar };
}

describe('MazoLugaresComponent', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('♥ suma, ✕ pasa y cada decisión avanza a la tarjeta siguiente', () => {
    const { fixture, decisiones, titulo, tocar } = crear();
    expect(titulo()).toBe('Lugar a');
    tocar('.mazo-si');
    vi.runAllTimers();
    fixture.detectChanges();
    expect(titulo()).toBe('Lugar b');
    tocar('.mazo-no');
    vi.runAllTimers();
    fixture.detectChanges();
    expect(decisiones).toEqual([{ slug: 'a', elegido: true }, { slug: 'b', elegido: false }]);
  });

  it('las flechas del teclado deciden y deshacer vuelve atrás quitando lo sumado', () => {
    const { fixture, el, decisiones, titulo, tocar } = crear();
    const tarjeta = el.querySelector('.frente') as HTMLElement;
    tarjeta.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    vi.runAllTimers();
    fixture.detectChanges();
    expect(titulo()).toBe('Lugar b');
    tocar('.deshacer');
    expect(titulo()).toBe('Lugar a');
    expect(decisiones.at(-1)).toEqual({ slug: 'a', elegido: false });
  });

  it('al terminar muestra el resumen y marca los favoritos en la tarjeta', () => {
    const { fixture, el, tocar } = crear(['a']);
    expect(el.querySelector('.favorito')?.textContent).toContain('En tus favoritos');
    fixture.componentRef.setInput('elegidos', ['a']);
    tocar('.saltar');
    expect(el.querySelector('.resumen')?.textContent).toContain('Lugar a');
    tocar('.volver-mazo');
    expect(el.querySelector('.frente')).toBeTruthy();
  });
});
