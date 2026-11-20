import { TestBed } from '@angular/core/testing';
import { FotosActividadesComponent } from './fotos-actividades';

describe('FotosActividadesComponent', () => {
  it('permite recorrer las 33 fotos por región sin depender del catálogo remoto', async () => {
    await TestBed.configureTestingModule({ imports: [FotosActividadesComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FotosActividadesComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('.region-filters button')];
    const ids = new Set<string>();
    let pendientes = 0;

    for (const [index, button] of buttons.entries()) {
      button.focus();
      button.click();
      fixture.detectChanges();
      expect(button.getAttribute('aria-pressed')).toBe('true');
      expect(root.querySelectorAll('button[aria-pressed="true"]').length).toBe(1);
      const figures = [...root.querySelectorAll<HTMLElement>('.activity-photo')];
      expect(figures.length).toBe([13, 10, 5, 5][index]);
      for (const figure of figures) {
        const id = figure.dataset['fotoId']!;
        expect(ids.has(id)).toBe(false);
        ids.add(id);
        const photo = figure.querySelector<HTMLAnchorElement>('.photo-source')!;
        const credit = figure.querySelector<HTMLAnchorElement>('.credit-source')!;
        expect(photo.href).toBe(credit.href);
        expect(photo.href.startsWith('https://')).toBe(true);
        expect(figure.querySelector('.photo-credit')?.textContent?.trim()).toMatch(/^Foto: .+/);
        expect(figure.querySelector('img')?.getAttribute('loading')).toBe('lazy');
        expect(figure.querySelector('img')?.getAttribute('srcset')).toBeTruthy();
        if (figure.querySelector('.photo-permission')) pendientes++;
      }
    }
    expect(ids.size).toBe(33);
    expect(pendientes).toBe(22);
  });
});
