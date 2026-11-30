import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HEROES } from '../editorial/editorial.data';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { PageHeroComponent } from '../ui/page-hero';

/** Preguntas frecuentes: respuestas sobre el comportamiento real de la app. */
@Component({
  selector: 'app-preguntas',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, PageHeroComponent],
  template: `
    <app-site-header variante="sobre-foto" />
    <main id="contenido">
      <app-page-hero titulo="Preguntas frecuentes" bajada="Lo que conviene saber antes de usar JujuyGo para tu viaje."
        [foto]="foto" [migas]="[{ etiqueta: 'Inicio', ruta: '/' }, { etiqueta: 'Preguntas frecuentes' }]" />
      <div class="contenedor-pagina texto preguntas">
        <details open>
          <summary>¿JujuyGo cuesta algo?</summary>
          <p>No. Navegar, buscar lugares y consultar cómo llegar es gratis. Para guardar una travesía entrás con Google.</p>
        </details>
        <details>
          <summary>¿Los horarios de colectivo son oficiales?</summary>
          <p>Salen de un dataset de horarios de la Quebrada autorizado por su titular. La hora de salida es la publicada; la llegada es una estimación. Si un servicio no tiene confirmado que pare en una localidad, lo mostramos como pendiente. Confirmá siempre antes de viajar.</p>
        </details>
        <details>
          <summary>¿Por qué un día de mi travesía dice «con condiciones»?</summary>
          <p>Porque incluye un tramo sin horario fijo, como el traslado local al mirador del Hornocal. El plan no se da por cerrado hasta que confirmes cómo ir y volver.</p>
        </details>
        <details>
          <summary>¿Puedo reservar alojamiento desde la app?</summary>
          <p>No. JujuyGo muestra alojamientos con su fuente y estado de verificación; la consulta y la reserva se hacen directamente con cada uno.</p>
        </details>
        <details>
          <summary>¿Qué significan los kilómetros del resumen de viaje?</summary>
          <p>Son la distancia por ruta entre las paradas de tu plan, calculada sobre el mapa de OpenStreetMap. Es una estimación del camino, no del recorrido exacto del colectivo.</p>
        </details>
        <details>
          <summary>¿Hay colectivos a todas las regiones?</summary>
          <p>Por ahora los horarios cargados cubren el corredor de la RN9 en la Quebrada. Para Yungas, Valles y Puna te indicamos el acceso y avisamos cuando no hay un servicio confirmado.</p>
        </details>
        <p class="nota">¿No encontraste lo que buscabas? <a routerLink="/sobre" fragment="contacto">Contactanos</a>.</p>
      </div>
    </main>
    <app-site-footer />
  `,
  styleUrl: './institucional.css',
})
export class PreguntasPage {
  protected readonly foto = HEROES.institucional;
}
