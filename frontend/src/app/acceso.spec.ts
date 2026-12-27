import { RespuestaComoLlegar } from './como-llegar/como-llegar.types';
import { formatearMinutos, resumirAcceso } from './acceso';

const base = { tiene_servicio_rn9: true, servicios: [], pendientes: [], traslado_final: null } as unknown as RespuestaComoLlegar;

describe('resumirAcceso', () => {
  it('usa la duración real del primer servicio confirmado (llegada estimada de la fuente)', () => {
    const r = resumirAcceso({ ...base, servicios: [{ duracion_minutos: 110 }] } as unknown as RespuestaComoLlegar);
    expect(r).toEqual({ modo: 'colectivo', texto: 'Colectivo', duracion: '~1 h 50 min', trasladoLocal: false });
  });

  it('no promete colectivo hasta el destino cuando tiene_servicio_rn9 es false (forma de Salinas)', () => {
    const r = resumirAcceso({
      ...base,
      tiene_servicio_rn9: false,
      paradaDestino: { nombre: 'Purmamarca Cruce' },
      servicios: [{ duracion_minutos: 75 }],
    } as unknown as RespuestaComoLlegar);
    expect(r).toEqual({
      modo: 'colectivo',
      texto: 'Colectivo hasta Purmamarca Cruce + traslado aparte',
      duracion: null,
      trasladoLocal: true,
    });

    const sinParada = resumirAcceso({
      ...base,
      tiene_servicio_rn9: false,
      paradaDestino: null,
      servicios: [{ duracion_minutos: 75 }],
    } as unknown as RespuestaComoLlegar);
    expect(sinParada).toEqual({
      modo: 'colectivo',
      texto: 'Colectivo + traslado aparte',
      duracion: null,
      trasladoLocal: true,
    });
  });

  it('no promete colectivo hasta el destino cuando hay alternativa_honesta (forma de Calilegua)', () => {
    const r = resumirAcceso({
      ...base,
      tiene_servicio_rn9: true,
      alternativa_honesta: 'Bajá en Calilegua y seguí en remise hasta la entrada del parque.',
      paradaDestino: { nombre: 'Calilegua' },
      servicios: [{ duracion_minutos: 130 }],
    } as unknown as RespuestaComoLlegar);
    expect(r).toEqual({
      modo: 'colectivo',
      texto: 'Colectivo hasta Calilegua + traslado aparte',
      duracion: null,
      trasladoLocal: true,
    });

    const vacia = resumirAcceso({
      ...base,
      tiene_servicio_rn9: true,
      alternativa_honesta: '   ',
      servicios: [{ duracion_minutos: 110 }],
    } as unknown as RespuestaComoLlegar);
    expect(vacia).toEqual({ modo: 'colectivo', texto: 'Colectivo', duracion: '~1 h 50 min', trasladoLocal: false });
  });

  it('mantiene Colectivo y duración para un destino normal (Tilcara)', () => {
    const tilcara = resumirAcceso({
      ...base,
      tiene_servicio_rn9: true,
      alternativa_honesta: null,
      paradaDestino: { nombre: 'Tilcara' },
      servicios: [{ duracion_minutos: 120 }],
    } as unknown as RespuestaComoLlegar);
    expect(tilcara).toEqual({ modo: 'colectivo', texto: 'Colectivo', duracion: '~2 h', trasladoLocal: false });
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
