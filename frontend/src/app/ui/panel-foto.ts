import { Component, input } from '@angular/core';
import { FotoEditorial } from '../editorial/fotos';
import { IconoComponent } from './icono';

/**
 * Panel lateral de Zonas y Dormir (revisión 2026-11): la foto ocupa el
 * fondo y se funde en cielo claro arriba, donde van el chip, el título y
 * la bajada. Debajo se proyectan filas de datos y acciones. El crédito de
 * la foto queda abajo, sobre la propia foto.
 */
@Component({
  selector: 'app-panel-foto',
  imports: [IconoComponent],
  template: `
    <div class="panel">
      @if (foto(); as foto) {
        <img class="panel-foto" [src]="foto.src" [attr.srcset]="foto.srcset || null" sizes="(max-width: 900px) 100vw, 420px"
          [width]="foto.ancho" [height]="foto.alto" [alt]="foto.alt" decoding="async">
      }
      <div class="panel-velo" aria-hidden="true"></div>
      <div class="panel-contenido">
        @if (chip()) {
          <p class="chip"><app-icono [nombre]="iconoChip()" [tamano]="18" [trazo]="2.2" /> {{ chip() }}</p>
        }
        @if (nivel() === 1) {
          <h1 class="serif titulo" [id]="tituloId()" tabindex="-1">{{ titulo() }}</h1>
        } @else {
          <h2 class="serif titulo" [id]="tituloId()" tabindex="-1">{{ titulo() }}</h2>
        }
        @if (bajada()) {
          <p class="bajada">{{ bajada() }}</p>
        }
        <ng-content />
      </div>
      @if (foto(); as foto) {
        <p class="credito">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.4" /></svg>
          {{ rotuloFoto() }}Foto: {{ foto.autor }} · {{ foto.licencia }} ·
          <a [href]="foto.fuente" target="_blank" rel="noopener noreferrer">ver original<span class="solo-lector"> (se abre en otra pestaña)</span></a>
        </p>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .panel {
      position: relative;
      display: flex;
      min-height: 100%;
      flex-direction: column;
      overflow: hidden;
      border-radius: 22px;
      background: linear-gradient(180deg, #E4EEF6 0%, #F1ECE3 60%, #E9DCCB 100%);
      box-shadow: 0 14px 36px rgba(36, 22, 16, .12);
    }
    .panel-foto { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 62%; object-fit: cover; object-position: center 70%; }
    .panel-velo {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(180deg, rgba(232, 240, 247, 1) 0%, rgba(236, 240, 242, .97) 40%, rgba(240, 238, 234, .55) 62%, rgba(240, 238, 234, 0) 80%),
        linear-gradient(0deg, rgba(20, 28, 30, .55) 0%, rgba(20, 28, 30, 0) 22%);
    }
    .panel-contenido { position: relative; z-index: 1; display: flex; flex: 1; flex-direction: column; align-items: flex-start; padding: 26px 26px 90px; }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px 8px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, .78);
      color: var(--tinta);
      font: 600 15px/1.2 var(--sans);
      box-shadow: 0 2px 10px rgba(36, 22, 16, .08);
      backdrop-filter: blur(6px);
    }
    .chip app-icono { color: var(--oxido); }
    .titulo { margin-top: 16px; font-size: clamp(36px, 3.6vw, 50px); font-weight: 600; line-height: 1.02; outline: none; }
    .bajada { max-width: 34ch; margin-top: 12px; color: #3a3f44; font-size: 17px; line-height: 1.5; }
    .credito {
      position: relative;
      z-index: 1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      margin: 0;
      padding: 0 22px 16px;
      color: rgba(255, 255, 255, .92);
      font-size: 14px;
      text-shadow: 0 1px 6px rgba(0, 0, 0, .5);
    }
    .credito svg { fill: none; stroke: currentColor; stroke-width: 1.8; }
    .credito a { display: inline-flex; min-height: 24px; align-items: center; color: inherit; text-underline-offset: 2px; }
    .credito a:focus-visible { outline-color: #fff; }
  `,
})
export class PanelFotoComponent {
  readonly foto = input<FotoEditorial | null>(null);
  readonly chip = input('');
  readonly iconoChip = input<'pin' | 'cama'>('pin');
  readonly titulo = input.required<string>();
  readonly tituloId = input('panel-titulo');
  readonly nivel = input<1 | 2>(2);
  readonly bajada = input('');
  /** Aclaración antes del crédito, p. ej. «La foto muestra Purmamarca; no es un alojamiento. ». */
  readonly rotuloFoto = input('');
}
