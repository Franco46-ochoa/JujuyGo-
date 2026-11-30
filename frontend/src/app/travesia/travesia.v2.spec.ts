import { Lugar } from '../catalogo.types';
import { PlanTravesia, ResultadoValidacion } from './travesia.types';
import {
  CLAVE_PENDIENTE, agregarDia, agregarLugar, estadoDia, guardarPendiente, leerPendiente, moverEnDia,
  puntosDelPlan, quitarEvento, reponerEvento, textoCompartir,
} from './travesia.v2';

const evento = (id: string, lugar: string, hora: string) => ({ id, lugar, hora, duracion_minutos: 60 });
const plan = (): PlanTravesia => ({
  llegada: 'terminal',
  intereses: ['paisaje'],
  dias: [
    { fecha: '2026-11-17', origen: 'terminal-jjs', cierre: 'terminal-jjs', hora_inicio: '06:00', hora_cierre: '21:00',
      eventos: [evento('a', 'pucara-de-tilcara', '09:00'), evento('b', 'garganta-del-diablo-tilcara', '12:00')] },
    { fecha: '2026-11-18', origen: 'terminal-jjs', cierre: 'terminal-jjs', hora_inicio: '06:00', hora_cierre: '21:00', eventos: [] },
  ],
});

const lugar = (slug: string, lat: number, lng: number): Lugar => ({
  id: 1, nombre: slug, slug, lat, lng, altitud_m: null, descripcion: '', como_llegar: '', mejor_epoca: '',
  foto: null, zona: 'Quebrada', zona_slug: 'quebrada', datos_json: {},
});

describe('travesía v2', () => {
  it('subir/bajar intercambia orden y horas solo en el día activo (T02)', () => {
    const p = moverEnDia(plan(), 0, 1, -1);
    expect(p.dias[0].eventos.map(e => [e.id, e.hora])).toEqual([['b', '09:00'], ['a', '12:00']]);
    expect(moverEnDia(p, 0, 0, -1)).toBe(p);
  });

  it('quitar y deshacer repone el evento con su ID en el mismo día y posición (T02)', () => {
    const r = quitarEvento(plan(), 0, 0)!;
    expect(r.plan.dias[0].eventos.map(e => e.id)).toEqual(['b']);
    expect(reponerEvento(r.plan, r.quitado).dias[0].eventos.map(e => e.id)).toEqual(['a', 'b']);
  });

  it('agregar día suma el siguiente sin eventos; agregar lugar repetido avisa (T01)', () => {
    const p = agregarDia(plan());
    expect(p.dias.at(-1)).toMatchObject({ fecha: '2026-11-19', eventos: [] });
    const dup = agregarLugar(plan(), 0, lugar('pucara-de-tilcara', -23.5, -65.4));
    expect(dup.duplicado).toBe(true);
    const nuevo = agregarLugar(plan(), 1, lugar('salinas-grandes', -23.6, -66));
    expect(nuevo.plan.dias[1].eventos[0].lugar).toBe('salinas-grandes');
  });

  it('el estado nunca dice confirmado sin validación vigente y distingue condicional/sin plan (T05, T10)', () => {
    const p = plan();
    expect(estadoDia(p.dias[1], 2, null, false)).toBe('sin-plan');
    expect(estadoDia(p.dias[0], 1, null, false)).toBe('pendiente');
    const validacion = (dia: object, conflictos: ResultadoValidacion['conflictos'] = []): ResultadoValidacion =>
      ({ plan: { ...p, dias: [{ ...p.dias[0], ...dia }, p.dias[1]] }, validado: false, tramos: [], conflictos });
    expect(estadoDia(p.dias[0], 1, validacion({ validado: true }), true)).toBe('validando');
    expect(estadoDia(p.dias[0], 1, validacion({ validado: true }), false)).toBe('confirmado');
    expect(estadoDia(p.dias[0], 1, validacion({ validado: false, condicional: true }), false)).toBe('condicional');
    expect(estadoDia(p.dias[0], 1, validacion({}, [{ dia: 1, tipo: 'sin-regreso', mensaje: '', propuesta: '' }]), false)).toBe('sin-regreso');
  });

  it('los puntos para medir km salen de coordenadas reales en orden (T15)', () => {
    const puntos = puntosDelPlan(plan(), [lugar('pucara-de-tilcara', -23.58, -65.4), lugar('garganta-del-diablo-tilcara', -23.6, -65.37)]);
    expect(puntos).toEqual([[-23.58, -65.4], [-23.6, -65.37]]);
  });

  it('el texto para compartir lista los días sin crear un enlace público', () => {
    const texto = textoCompartir(plan(), s => s);
    expect(texto).toContain('Día 1 (2026-11-17): 09:00 pucara-de-tilcara');
    expect(texto).toContain('Día 2 (2026-11-18): sin visitas');
    expect(texto).not.toMatch(/https?:/);
  });

  it('el borrador se conserva antes de OAuth y JSON inválido o storage denegado tienen salida (T11)', () => {
    const datos = new Map<string, string>();
    const storage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => datos.set(k, v), removeItem: (k: string) => datos.delete(k) } as unknown as Storage;
    expect(guardarPendiente(storage, { plan: plan(), lugaresElegidos: ['x'], fechaInicio: '2026-11-17', fechaFin: '2026-11-18', llegada: 'auto', intereses: ['cultura'] })).toBe(true);
    expect(leerPendiente(storage)?.plan?.dias).toHaveLength(2);
    datos.set(CLAVE_PENDIENTE, '{roto');
    expect(leerPendiente(storage)).toBeNull();
    const denegado = { setItem: () => { throw new Error('denegado'); }, getItem: () => { throw new Error('denegado'); } } as unknown as Storage;
    expect(guardarPendiente(denegado, { plan: null, lugaresElegidos: [], fechaInicio: '', fechaFin: '', llegada: 'terminal', intereses: [] })).toBe(false);
    expect(leerPendiente(denegado)).toBeNull();
  });
});
