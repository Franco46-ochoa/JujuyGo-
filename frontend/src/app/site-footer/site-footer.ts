import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Footer verde de la maqueta. Los enlaces institucionales apuntan a páginas
 * reales; las redes sociales se agregan recién cuando existan cuentas oficiales.
 */
@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  template: `
    <footer class="pie">
      <div class="pie-contenido">
        <a class="pie-marca" routerLink="/" aria-label="JujuyGo, inicio">
          <img src="/editorial/logo-jujuygo-claro.webp" width="640" height="275" alt="" loading="lazy" decoding="async">
        </a>
        <p class="pie-frase serif">Turismo de Jujuy, con identidad.</p>
        <nav class="pie-nav" aria-label="Institucional">
          <ul>
            <li><a routerLink="/sobre">Sobre JujuyGo</a></li>
            <li><a routerLink="/sobre" fragment="contacto">Contacto</a></li>
            <li><a routerLink="/preguntas-frecuentes">Preguntas frecuentes</a></li>
          </ul>
        </nav>
        <nav class="pie-secciones" aria-label="Secciones">
          <ul>
            <li><a routerLink="/zonas">Zonas</a></li>
            <li><a routerLink="/mapas">Mapa</a></li>
            <li><a routerLink="/imperdibles">Imperdibles</a></li>
            <li><a routerLink="/dormir">Dormir</a></li>
            <li><a routerLink="/travesia">Travesía</a></li>
            <li><a routerLink="/como-llegar">Cómo llegar</a></li>
          </ul>
        </nav>
      </div>
      <p class="pie-nota">Fotos con autor y licencia indicados en cada imagen. Horarios sujetos a verificación de la fuente.</p>
      <svg class="pie-cerros" viewBox="0 0 420 120" aria-hidden="true" focusable="false">
        <path d="M0 118 C40 96 70 70 104 72 C130 74 142 92 164 88 C196 82 214 40 246 32 C272 26 288 48 306 60 C322 70 330 62 346 50 C368 34 392 44 420 64" />
        <path d="M60 120 C96 104 124 96 150 100 C176 104 196 84 222 72 C250 60 268 78 292 92 C318 108 350 96 380 92 C398 90 410 96 420 100" />
      </svg>
    </footer>
  `,
  styles: `
    :host { display: block; }
    .pie { position: relative; overflow: hidden; padding: 40px max(5%, calc(50% - 600px)) 28px; background: var(--verde-logo); color: var(--papel); }
    .pie-contenido { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 20px 48px; }
    .pie-marca { display: inline-flex; min-height: 44px; align-items: center; }
    .pie-marca img { display: block; width: 136px; height: auto; }
    .pie-frase { font-size: 18px; }
    ul { display: flex; flex-wrap: wrap; align-items: center; margin: 0; padding: 0; list-style: none; }
    .pie-nav li + li::before { content: ''; display: inline-block; width: 1px; height: 14px; margin: 0 14px; background: rgba(244, 237, 227, .5); vertical-align: middle; }
    .pie-nav a, .pie-secciones a { display: inline-flex; min-height: 44px; align-items: center; color: inherit; font-size: 15px; text-decoration: none; text-underline-offset: 3px; }
    .pie-nav a:hover, .pie-secciones a:hover { text-decoration: underline; }
    .pie-secciones { flex-basis: 100%; }
    .pie-secciones ul { gap: 0 22px; }
    .pie-secciones a { color: rgba(244, 237, 227, .82); font-size: 14px; }
    a:focus-visible { outline-color: var(--ocre); }
    .pie-nota { position: relative; z-index: 1; margin-top: 12px; color: rgba(244, 237, 227, .78); font-size: 14px; }
    .pie-cerros { position: absolute; right: -10px; bottom: -6px; width: min(46%, 440px); height: auto; fill: none; stroke: var(--oxido); stroke-width: 3; stroke-linecap: round; opacity: .9; }
    @media (max-width: 700px) {
      .pie-cerros { width: 70%; opacity: .5; }
    }
  `,
})
export class SiteFooterComponent {}
