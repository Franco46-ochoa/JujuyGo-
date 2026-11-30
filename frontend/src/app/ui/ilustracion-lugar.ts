import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Ilustración de línea para tarjetas sin foto propia: curvas de nivel,
 * cordón de cerros y un motivo (capilla de la Quebrada, casa de adobe o
 * cerro solo). Es decorativa: nunca se presenta como foto del lugar.
 */
@Component({
  selector: 'app-ilustracion-lugar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" focusable="false">
      <g class="nivel">
        <path d="M-10 70 C60 40 120 90 200 60 S330 30 410 70" />
        <path d="M-10 100 C70 72 130 120 210 92 S340 62 410 104" />
        <path d="M-10 132 C80 104 140 150 220 124 S350 96 410 138" />
        <path d="M-10 214 C70 196 160 236 240 210 S360 186 410 220" />
        <path d="M-10 246 C90 228 170 266 250 242 S370 220 410 254" />
      </g>
      <path class="cerros" d="M10 196 L78 124 L112 158 L168 96 L222 160 L250 136 L300 186" />
      @switch (motivo()) {
        @case ('capilla') {
          <g class="motivo" transform="translate(292 70)">
            <path d="M18 160V64h44v96M10 160h60" />
            <path d="M24 64V40l16-14 16 14v24" />
            <path d="M40 26V8M33 15h14" />
            <path d="M34 160v-30a6 6 0 0 1 12 0v30" />
            <path d="M30 84h20v16H30z" />
          </g>
        }
        @case ('casa') {
          <g class="motivo" transform="translate(300 128) scale(.85)">
            <path d="M8 120V54L52 26l44 28v66M0 120h104" />
            <path d="M40 120V88h24v32" />
            <path d="M18 70h14v14H18zM72 70h14v14H72z" />
            <path d="M26 40V14h12v18" />
          </g>
        }
        @default {
          <g class="motivo" transform="translate(286 92)">
            <path d="M0 110 40 40l22 32 18-24 34 62Z" />
            <path d="M30 58l10 8 10-6" />
          </g>
        }
      }
    </svg>
  `,
  styles: `
    :host { display: block; width: 100%; height: 100%; background: radial-gradient(120% 90% at 85% 15%, #FBEBDD 0%, #F4DDCB 55%, #EFD3BE 100%); }
    svg { display: block; width: 100%; height: 100%; }
    .nivel path { fill: none; stroke: rgba(181, 73, 42, .14); stroke-width: 1.5; }
    .cerros { fill: none; stroke: var(--oxido); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .motivo path { fill: none; stroke: rgba(181, 73, 42, .55); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class IlustracionLugarComponent {
  readonly motivo = input<'capilla' | 'casa' | 'cerro'>('cerro');
}
