import { describe, expect, it } from 'vitest';
import { clasesServicio, motivoPendiente } from './transporte-presentacion';

const publicado = {
  procedencia: 'dataset' as const,
  salida: { hora: '07:00', estado: 'publicado' as const },
  llegada: { hora: '09:00', estado: 'estimada' as const },
  cobertura: 'confirmada' as const,
};

describe('presentación de transporte', () => {
  it('separa una salida publicada de una llegada estimada', () => {
    const clases = clasesServicio(publicado);
    expect(clases.salida).toEqual({ texto: 'Salida publicada', clase: 'badge-publicado' });
    expect(clases.llegada).toEqual({ texto: 'Llegada estimada', clase: 'badge-estimado' });
    expect(clases.pendiente).toBeNull();
  });

  it('distingue el dato manual, la cobertura pendiente y el seed sin conciliación', () => {
    expect(clasesServicio({
      ...publicado,
      procedencia: 'manual-verificado',
      salida: { hora: '07:00', estado: 'manual-verificado' },
    }).salida).toEqual({ texto: 'Dato verificado', clase: 'badge-manual' });
    expect(clasesServicio({ ...publicado, procedencia: 'manual-verificado', salida: undefined }).salida)
      .toEqual({ texto: 'Dato verificado', clase: 'badge-manual' });
    expect(clasesServicio({
      ...publicado,
      cobertura: 'pendiente',
    }).pendiente).toEqual({ texto: 'Cobertura de parada pendiente', clase: 'badge-pendiente' });
    expect(clasesServicio({
      ...publicado,
      procedencia: 'seed-sin-conciliar',
      salida: { hora: '07:00', estado: 'pendiente-verificacion' },
      cobertura: 'pendiente',
    }).salida).toEqual({ texto: 'Sin conciliación con la fuente', clase: 'badge-sin-conciliar' });
  });

  it('no muestra llegada ni la califica como publicada cuando la hora falta', () => {
    const clases = clasesServicio({
      ...publicado,
      llegada: { hora: null, estado: null },
    });
    expect(clases.llegada).toBeNull();
    expect(JSON.stringify(clases)).not.toMatch(/llegada publicada/i);
  });

  it.each([
    ['parada-intermedia', 'Pasa por esta localidad; falta confirmar la parada'],
    ['destino-final-distinto', 'Sigue hasta Humahuaca; falta confirmar si sube/baja acá'],
    ['destino-final-ambiguo', 'Destino informado de forma ambigua'],
    ['sentido-ambiguo', 'Sentido del servicio sin confirmar'],
    ['seed-sin-conciliar', 'Sin conciliación con la fuente'],
    ['horario-a-confirmar', 'Horario a confirmar: el dato publicado no es confiable'],
  ])('explica %s sin mostrar códigos internos', (motivo, esperado) => {
    const texto = motivoPendiente({ motivo, pregunta: 'Q3' }, 'Humahuaca');
    expect(texto).toBe(esperado);
    expect(texto).not.toContain('Q3');
  });
});
