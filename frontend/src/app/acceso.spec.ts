import { RespuestaComoLlegar } from './como-llegar/como-llegar.types';
import { formatearMinutos, resumirAcceso } from './acceso';

const base = { tiene_servicio_rn9: true, servicios: [], pendientes: [], traslado_final: null } as unknown as RespuestaComoLlegar;

describe('resumirAcceso', () => {
  it('usa la duración real del primer servicio confirmado (llegada estimada de la fuente)', () => {
    const r = resumirAcceso({ ...base, servicios: [{ duracion_minutos: 110 }] } as unknown as RespuestaComoLlegar);
    expect(r).toEqual({ modo: 'colectivo', texto: 'Colectivo', duracion: '~1 h 50 min', trasladoLocal: false });
  });

  it('marca el traslado local y no inventa duración sin servicio confirmado', () => {
    const conTraslado = resumirAcceso({ ...base, servicios: [{ duracion_minutos: 155 }], traslado_final: { tipo: 'traslado-local' } } as unknown as RespuestaComoLlegar);
    expect(conTraslado.texto).toBe('Colectivo + traslado local');
    expect(resumirAcceso({ ...base, pendientes: [{}] } as unknown as RespuestaComoLlegar)).toMatchObject({ modo: 'pendiente', duracion: null });
    expect(resumirAcceso({ ...base, tiene_servicio_rn9: false } as RespuestaComoLlegar)).toMatchObject({ modo: 'sin-servicio', texto: 'Sin colectivo directo' });
  });

  it('formatea minutos', () => {
    expect(formatearMinutos(45)).toBe('~45 min');
    expect(formatearMinutos(120)).toBe('~2 h');
  });
});
