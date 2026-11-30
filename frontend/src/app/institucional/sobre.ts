import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HEROES } from '../editorial/editorial.data';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { PageHeroComponent } from '../ui/page-hero';

/** Sobre JujuyGo: qué es, de dónde salen los datos y cómo contactarnos. */
@Component({
  selector: 'app-sobre',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, PageHeroComponent],
  template: `
    <app-site-header variante="sobre-foto" />
    <main id="contenido">
      <app-page-hero titulo="Sobre JujuyGo" bajada="Jujuy se descubre. Jujuy se recorre."
        [foto]="foto" [migas]="[{ etiqueta: 'Inicio', ruta: '/' }, { etiqueta: 'Sobre JujuyGo' }]" />
      <article class="contenedor-pagina texto">
        <section>
          <h2 class="serif">Qué es</h2>
          <p>JujuyGo es una guía para recorrer Jujuy sin auto. Reúne lugares de las cuatro regiones, cómo llegar a cada uno en colectivo y un planificador que ordena tu viaje por días sobre los horarios publicados.</p>
          <p>Navegar es libre y gratuito. Para guardar tus travesías entrás con tu cuenta de Google.</p>
        </section>
        <section>
          <h2 class="serif">De dónde salen los datos</h2>
          <ul>
            <li><strong>Horarios de colectivos:</strong> dataset de horarios de la Quebrada autorizado por su titular. Mostramos la salida publicada y marcamos la llegada como estimada; lo que no está confirmado aparece como pendiente.</li>
            <li><strong>Lugares:</strong> catálogo propio con descripción, altitud, mejor época y acceso de cada lugar.</li>
            <li><strong>Alojamientos y guías:</strong> cada registro indica su fuente y si está verificado. No publicamos precios, puntajes ni disponibilidad que no podamos sostener.</li>
            <li><strong>Mapas:</strong> © colaboradores de OpenStreetMap. Las rutas siguen el camino con OSRM y se aclaran como ruta, no como seguimiento del colectivo.</li>
            <li><strong>Fotos:</strong> cada imagen muestra su autor, licencia y enlace al original.</li>
          </ul>
        </section>
        <section id="contacto">
          <h2 class="serif">Contacto</h2>
          <p>¿Encontraste un horario desactualizado, un dato mal cargado o querés sumar tu alojamiento? Escribinos abriendo un aviso en el repositorio del proyecto.</p>
          <a class="pildora pildora-verde" href="https://github.com/Franco46-ochoa/JujuyGo-/issues" target="_blank" rel="noopener noreferrer">Escribir un aviso<span class="solo-lector"> (GitHub, se abre en otra pestaña)</span></a>
          <p class="nota">También podés revisar las <a routerLink="/preguntas-frecuentes">preguntas frecuentes</a>.</p>
        </section>
      </article>
    </main>
    <app-site-footer />
  `,
  styleUrl: './institucional.css',
})
export class SobrePage {
  protected readonly foto = HEROES.institucional;
}
