import { Lugar } from '../catalogo.types';
import { DiaTravesia, EventoTravesia, Interes, Llegada, PlanTravesia, ResultadoValidacion } from './travesia.types';

/** Estado visible de un día (spec 055): nunca «confirmado» sin validación vigente. */
export type EstadoDia = 'validando' | 'sin-plan' | 'condicional' | 'conflicto' | 'sin-regreso' | 'confirmado' | 'pendiente';

export const TEXTO_ESTADO: Record<EstadoDia, string> = {
  validando: 'Comprobando horarios…',
  'sin-plan': 'Sin visitas',
  condicional: 'Con condiciones',
  conflicto: 'Hay que ajustar',
  'sin-regreso': 'Sin regreso',
  confirmado: 'Cierra con horarios publicados',
  pendiente: 'Sin comprobar',
};

export function estadoDia(
  dia: DiaTravesia,
  numeroDia: number,
  validacion: ResultadoValidacion | null,
  validando: boolean,
): EstadoDia {
  if (!dia.eventos.length) return 'sin-plan';
  if (validando) return 'validando';
  const validado = validacion?.plan.dias[numeroDia - 1];
  if (!validacion || !validado) return 'pendiente';
  const conflictos = validacion.conflictos.filter(c => c.dia === numeroDia);
  if (conflictos.some(c => c.tipo === 'sin-regreso')) return 'sin-regreso';
  if (conflictos.some(c => c.tipo !== 'dia-vacio')) return 'conflicto';
  if (validado.condicional) return 'condicional';
  return validado.validado === true ? 'confirmado' : 'pendiente';
}

function minutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function clonar(plan: PlanTravesia): PlanTravesia {
  return { ...plan, dias: plan.dias.map(dia => ({ ...dia, eventos: [...dia.eventos] })) };
}

/**
 * Sube o baja un evento dentro de su día. Los eventos se ordenan por hora:
 * se intercambian las horas para que el orden visible y el cronológico coincidan.
 */
export function moverEnDia(plan: PlanTravesia, diaIndex: number, eventoIndex: number, direccion: -1 | 1): PlanTravesia {
  const destino = eventoIndex + direccion;
  const eventos = plan.dias[diaIndex]?.eventos ?? [];
  if (destino < 0 || destino >= eventos.length) return plan;
  const nuevo = clonar(plan);
  const lista = nuevo.dias[diaIndex].eventos;
  const a = { ...lista[eventoIndex] };
  const b = { ...lista[destino] };
  [a.hora, b.hora] = [b.hora, a.hora];
  lista[eventoIndex] = b;
  lista[destino] = a;
  return nuevo;
}

export interface EventoQuitado {
  diaIndex: number;
  eventoIndex: number;
  evento: EventoTravesia;
}

export function quitarEvento(plan: PlanTravesia, diaIndex: number, eventoIndex: number): { plan: PlanTravesia; quitado: EventoQuitado } | null {
  const evento = plan.dias[diaIndex]?.eventos[eventoIndex];
  if (!evento) return null;
  const nuevo = clonar(plan);
  nuevo.dias[diaIndex].eventos.splice(eventoIndex, 1);
  return { plan: nuevo, quitado: { diaIndex, eventoIndex, evento } };
}

/** Deshacer: repone el evento con su ID en el día y la posición originales. */
export function reponerEvento(plan: PlanTravesia, quitado: EventoQuitado): PlanTravesia {
  if (!plan.dias[quitado.diaIndex]) return plan;
  const nuevo = clonar(plan);
  const lista = nuevo.dias[quitado.diaIndex].eventos;
  lista.splice(Math.min(quitado.eventoIndex, lista.length), 0, quitado.evento);
  return nuevo;
}

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** «Agregar día»: un día más al final, sin eventos, con el mismo origen y cierre. */
export function agregarDia(plan: PlanTravesia): PlanTravesia {
  const ultimo = plan.dias.at(-1);
  if (!ultimo) return plan;
  const nuevo = clonar(plan);
  nuevo.dias.push({
    fecha: sumarDias(ultimo.fecha, 1),
    origen: ultimo.cierre || ultimo.origen,
    cierre: ultimo.cierre || ultimo.origen,
    hora_inicio: ultimo.hora_inicio,
    hora_cierre: ultimo.hora_cierre,
    eventos: [],
  });
  return nuevo;
}

/** Agrega un lugar al final del día indicado; avisa si ya está en ese día. */
export function agregarLugar(plan: PlanTravesia, diaIndex: number, lugar: Lugar): { plan: PlanTravesia; duplicado: boolean } {
  const dia = plan.dias[diaIndex];
  if (!dia) return { plan, duplicado: false };
  if (dia.eventos.some(e => e.lugar === lugar.slug)) return { plan, duplicado: true };
  const nuevo = clonar(plan);
  const eventos = nuevo.dias[diaIndex].eventos;
  const fin = eventos.reduce((ultimo, e) => Math.max(ultimo, minutos(e.hora) + e.duracion_minutos), 8 * 60);
  const inicio = Math.min(fin + 30, 22 * 60);
  eventos.push({
    id: `${dia.fecha}-${lugar.slug}-${Date.now().toString(36)}`,
    lugar: lugar.slug,
    nombre: lugar.nombre,
    hora: `${String(Math.floor(inicio / 60)).padStart(2, '0')}:${String(inicio % 60).padStart(2, '0')}`,
    duracion_minutos: 120,
  });
  return { plan: nuevo, duplicado: false };
}

/** Coordenadas de los destinos del plan en orden, para medir la distancia por ruta. */
export function puntosDelPlan(plan: PlanTravesia, lugares: readonly Lugar[]): [number, number][] {
  const porSlug = new Map(lugares.map(l => [l.slug, l]));
  const puntos: [number, number][] = [];
  for (const dia of plan.dias) {
    for (const evento of dia.eventos) {
      const l = porSlug.get(evento.lugar);
      if (!l || !Number.isFinite(l.lat) || !Number.isFinite(l.lng)) continue;
      const ultimo = puntos.at(-1);
      if (!ultimo || ultimo[0] !== l.lat || ultimo[1] !== l.lng) puntos.push([l.lat, l.lng]);
    }
  }
  return puntos.slice(0, 25);
}

/** Texto plano del itinerario para «Compartir»: no crea un enlace público. */
export function textoCompartir(plan: PlanTravesia, nombreLugar: (slug: string) => string): string {
  const lineas = ['Mi travesía por Jujuy (JujuyGo)'];
  plan.dias.forEach((dia, i) => {
    const lugares = dia.eventos.map(e => `${e.hora} ${e.nombre || nombreLugar(e.lugar)}`);
    lineas.push(`Día ${i + 1} (${dia.fecha}): ${lugares.length ? lugares.join(' · ') : 'sin visitas'}`);
  });
  lineas.push('Horarios sujetos a confirmación con la fuente.');
  return lineas.join('\n');
}

export const CLAVE_PENDIENTE = 'jujuygo.travesia.pendiente.v1';

export interface BorradorPendiente {
  plan: PlanTravesia | null;
  lugaresElegidos: string[];
  fechaInicio: string;
  fechaFin: string;
  llegada: Llegada;
  intereses: Interes[];
}

/** Guarda el borrador antes del redirect a Google. Devuelve false si el storage no está disponible. */
export function guardarPendiente(storage: Storage | null, borrador: BorradorPendiente): boolean {
  try {
    if (!storage) return false;
    storage.setItem(CLAVE_PENDIENTE, JSON.stringify(borrador));
    return true;
  } catch {
    return false;
  }
}

/** Recupera y valida el borrador; JSON inválido o storage denegado devuelven null. */
export function leerPendiente(storage: Storage | null): BorradorPendiente | null {
  try {
    const crudo = storage?.getItem(CLAVE_PENDIENTE);
    if (!crudo) return null;
    const datos = JSON.parse(crudo) as Partial<BorradorPendiente>;
    const planValido = datos.plan === null || (Boolean(datos.plan) && Array.isArray(datos.plan!.dias)
      && datos.plan!.dias.every(d => typeof d.fecha === 'string' && Array.isArray(d.eventos)));
    if (!planValido || !Array.isArray(datos.lugaresElegidos)) return null;
    return {
      plan: datos.plan ?? null,
      lugaresElegidos: datos.lugaresElegidos.filter((s): s is string => typeof s === 'string'),
      fechaInicio: typeof datos.fechaInicio === 'string' ? datos.fechaInicio : '',
      fechaFin: typeof datos.fechaFin === 'string' ? datos.fechaFin : '',
      llegada: datos.llegada === 'avion' || datos.llegada === 'auto' ? datos.llegada : 'terminal',
      intereses: Array.isArray(datos.intereses) ? datos.intereses : ['paisaje'],
    };
  } catch {
    return null;
  }
}

export function borrarPendiente(storage: Storage | null): void {
  try { storage?.removeItem(CLAVE_PENDIENTE); } catch { /* storage denegado: nada que limpiar */ }
}
