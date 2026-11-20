import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  template: `
    <footer class="pie">
      <svg class="pie-cerros" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M0 80 180 30l120 34 170-52 150 46 140-30 190 44 160-56 150 40 180-26V80Z" />
      </svg>
      <div class="pie-contenido">
        <div>
          <a class="pie-marca serif" routerLink="/">JujuyGo</a>
          <p class="pie-frase serif">Turismo de Jujuy, con identidad.</p>
        </div>
        <nav aria-label="Secciones">
          <ul>
            <li><a routerLink="/zonas">Zonas</a></li>
            <li><a routerLink="/mapas">Mapa</a></li>
            <li><a routerLink="/" fragment="imperdibles">Imperdibles</a></li>
            <li><a routerLink="/" fragment="hospedajes">Dormir</a></li>
            <li><a routerLink="/travesia">Travesía</a></li>
            <li><a routerLink="/como-llegar">Cómo llegar</a></li>
          </ul>
        </nav>
      </div>
      <p class="pie-nota">Fotos con autor y licencia indicados en cada imagen. Horarios sujetos a verificación de la fuente.</p>
    </footer>
  `,
  styles: `
    :host { display: block; margin-top: 64px; }
    .pie { position: relative; padding: 56px max(5%, calc(50% - 576px)) 32px; background: #183C32; color: #F4EDE3; }
    .pie-cerros { position: absolute; left: 0; right: 0; top: -40px; width: 100%; height: 41px; fill: #183C32; }
    .pie-contenido { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 24px 48px; }
    .pie-marca { display: inline-flex; min-height: 44px; align-items: center; color: inherit; font-size: 30px; font-weight: 600; text-decoration: none; }
    .pie-frase { margin-top: 4px; font-size: 18px; }
    ul { display: flex; flex-wrap: wrap; gap: 0 20px; margin: 0; padding: 0; list-style: none; }
    nav a { display: inline-flex; min-height: 44px; align-items: center; color: inherit; font-size: 15px; text-underline-offset: 3px; }
    nav a:focus-visible, .pie-marca:focus-visible { outline-color: #D2B477; }
    .pie-nota { margin-top: 24px; color: rgba(244, 237, 227, .82); font-size: 14px; }
  `,
})
export class SiteFooterComponent {}
