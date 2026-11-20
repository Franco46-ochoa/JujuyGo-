import { describe, expect, it } from 'vitest';
import { Lugar } from '../catalogo.types';
import { PuntoTransporte } from '../como-llegar/como-llegar.types';
import { escaparHtml, lugaresUbicables, ordenConexion, paradasParaMapa } from './yapa-mapa.paradas';

const parada = (over: Partial<PuntoTransporte>): PuntoTransporte => ({
  nombre: 'Parada', slug: 'parada', tipo: 'parada', lat: -23.7, lng: -65.4, ...over,
});

describe('paradasParaMapa', () => {
  it('separa paradas ubicables de las que no tienen coordenadas o identidad', () => {
    const { ubicadas, sinUbicacion } = paradasParaMapa([
      parada({ slug: 'purmamarca-cruce', nombre: 'Purmamarca Cruce (RN9)', orden_en_linea: 3 }),
      parada({ slug: 'purmamarca-pueblo', nombre: 'Purmamarca Pueblo', lat: null, lng: null }),
      parada({ slug: undefined, nombre: 'Sin slug' }),
      parada({ slug: 'fuera', lat: 120, lng: -65 }),
      parada({ slug: 'nan', lat: Number.NaN, lng: -65 }),
    ]);

    expect(ubicadas.map(p => p.slug)).toEqual(['purmamarca-cruce']);
    expect(ubicadas[0].orden_en_linea).toBe(3);
    expect(sinUbicacion).toEqual([
      { nombre: 'Purmamarca Pueblo', motivo: 'sin-coordenadas' },
      { nombre: 'Sin slug', motivo: 'sin-identidad' },
      { nombre: 'Parada', motivo: 'sin-coordenadas' },
      { nombre: 'Parada', motivo: 'sin-coordenadas' },
    ]);
  });

  it('no duplica paradas con el mismo slug', () => {
    const { ubicadas } = paradasParaMapa([parada({ slug: 'a' }), parada({ slug: 'a' })]);
    expect(ubicadas.length).toBe(1);
  });
});

describe('ordenConexion', () => {
  it('ordena por orden_en_linea y se niega si falta algún orden', () => {
    const base = { nombre: 'x', tipo: 'parada', lat: -23, lng: -65 };
    expect(ordenConexion([
      { ...base, slug: 'b', orden_en_linea: 2 },
      { ...base, slug: 'a', orden_en_linea: 1 },
    ])?.map(p => p.slug)).toEqual(['a', 'b']);
    expect(ordenConexion([{ ...base, slug: 'a', orden_en_linea: 1 }, { ...base, slug: 'b' }])).toBeNull();
    expect(ordenConexion([{ ...base, slug: 'a', orden_en_linea: 1 }])).toBeNull();
  });
});

describe('lugaresUbicables y escaparHtml', () => {
  it('descarta lugares sin coordenadas válidas', () => {
    const lugar = { slug: 'ok', lat: -23.5, lng: -65.4 } as Lugar;
    const roto = { slug: 'roto', lat: null, lng: null } as unknown as Lugar;
    expect(lugaresUbicables([lugar, roto]).map(l => l.slug)).toEqual(['ok']);
  });

  it('escapa etiquetas y comillas del catálogo antes de entregarlas a Leaflet', () => {
    expect(escaparHtml('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(escaparHtml(null)).toBe('');
  });
});
