import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SiteHeaderComponent } from './site-header';

@Component({ template: '' })
class VaciaPage {}

async function crearHeader(): Promise<ComponentFixture<SiteHeaderComponent>> {
  await TestBed.configureTestingModule({
    imports: [SiteHeaderComponent],
    providers: [provideRouter([{ path: '**', component: VaciaPage }])],
  }).compileComponents();
  const fixture = TestBed.createComponent(SiteHeaderComponent);
  fixture.detectChanges();
  return fixture;
}

describe('SiteHeaderComponent', () => {
  it('muestra la marca JujuyGo, cinco secciones, la lupa y el CTA', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;

    const marca = el.querySelector('.marca') as HTMLAnchorElement;
    expect(marca.getAttribute('aria-label')).toBe('JujuyGo, inicio');
    expect(el.textContent).not.toMatch(/\byapa\b/i);

    const items = Array.from(el.querySelectorAll<HTMLAnchorElement>('.nav-items a'));
    expect(items.map(a => a.textContent?.trim())).toEqual(['Zonas', 'Mapa', 'Imperdibles', 'Dormir', 'Travesía']);
    expect(items.map(a => a.getAttribute('href'))).toEqual(['/zonas', '/mapas', '/imperdibles', '/dormir', '/travesia']);

    const lupa = el.querySelector('.nav-buscar') as HTMLAnchorElement;
    expect(lupa.getAttribute('href')).toBe('/explorar');
    expect(lupa.getAttribute('aria-label')).toBe('Buscar lugares');

    const cta = el.querySelector('.nav-cta') as HTMLAnchorElement;
    expect(cta.textContent).toContain('Planificá tu viaje');
    expect(cta.getAttribute('href')).toBe('/travesia');
    expect(el.querySelector('[aria-haspopup]')).toBeNull();
  });

  it('abre el menú móvil, lo cierra con Escape devolviendo el foco y lo cierra al navegar', async () => {
    const fixture = await crearHeader();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    try {
      const boton = el.querySelector('.menu-boton') as HTMLButtonElement;
      expect(boton.getAttribute('aria-expanded')).toBe('false');

      boton.click();
      fixture.detectChanges();
      expect(boton.getAttribute('aria-expanded')).toBe('true');
      const panel = el.querySelector('#menu-movil') as HTMLElement;
      expect(panel.querySelectorAll('.menu-items a').length).toBe(5);
      expect(panel.querySelector('.menu-buscar')?.getAttribute('href')).toBe('/explorar');
      expect(document.body.style.overflow).toBe('hidden');

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();
      expect(el.querySelector('#menu-movil')).toBeNull();
      expect(document.activeElement).toBe(boton);
      expect(document.body.style.overflow).toBe('');

      boton.click();
      fixture.detectChanges();
      (el.querySelector('#menu-movil .menu-items a') as HTMLAnchorElement).click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(el.querySelector('#menu-movil')).toBeNull();
    } finally {
      el.remove();
      document.body.style.overflow = '';
    }
  });

  it('marca la sección activa aunque la URL tenga query', async () => {
    const fixture = await crearHeader();
    await TestBed.inject(Router).navigateByUrl('/zonas?zona=puna');
    fixture.detectChanges();
    const activos = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.nav-items a[aria-current="page"]'));
    expect(activos.map(a => a.textContent?.trim())).toEqual(['Zonas']);
  });
});
