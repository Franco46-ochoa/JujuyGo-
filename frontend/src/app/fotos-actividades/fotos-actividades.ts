import { Component, computed, signal } from '@angular/core';
import { FOTOS_ACTIVIDADES, RegionFoto } from './fotos-actividades.data';

@Component({
  selector: 'app-fotos-actividades',
  templateUrl: './fotos-actividades.html',
  styleUrl: './fotos-actividades.css',
})
export class FotosActividadesComponent {
  protected readonly regiones: { slug: RegionFoto; nombre: string }[] = [
    { slug: 'quebrada', nombre: 'Quebrada de Humahuaca' },
    { slug: 'valles', nombre: 'Valles' },
    { slug: 'yungas', nombre: 'Yungas' },
    { slug: 'puna', nombre: 'Puna' },
  ];
  protected readonly region = signal<RegionFoto>('quebrada');
  protected readonly fotos = computed(() =>
    FOTOS_ACTIVIDADES.filter(foto => foto.region === this.region()),
  );
  protected readonly nombreRegion = computed(() =>
    this.regiones.find(region => region.slug === this.region())!.nombre,
  );
}
