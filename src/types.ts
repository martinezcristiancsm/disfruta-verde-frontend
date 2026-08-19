export interface Cliente {
  id: number;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  email?: string | null;
  notas?: string | null;
  fechaCreacion?: string;
}

export type EstadoTarea = 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADA' | 'CANCELADA';

export interface Tarea {
  id: number;
  titulo: string;
  descripcion?: string | null;
  estado: EstadoTarea;
  fechaProgramada?: string | null;
  cliente?: Cliente | null;
  fechaCreacion?: string;
  calendarEventId?: string | null;
  presupuestoId?: number | null;
  presupuestoTitulo?: string | null;
}

export interface TareaRequest {
  titulo: string;
  descripcion?: string | null;
  estado?: EstadoTarea;
  fechaProgramada?: string | null;
  clienteId?: number | null;
  calendarEventId?: string | null;
  presupuestoId?: number | null;
}

export interface Evento {
  id: number;
  titulo?: string | null;
  descripcion?: string | null;
  fecha?: string | null;
  fechaCreacion?: string;
  calendarEventId?: string | null;
}

export interface EventoRequest {
  titulo?: string | null;
  descripcion?: string | null;
  fecha?: string | null;
  calendarEventId?: string | null;
}

export type UnidadItem = 'HORA' | 'M2' | 'UNIDAD';
export type TipoItem = 'SERVICIO' | 'PRODUCTO';

export interface Item {
  id: number;
  nombre: string;
  descripcion?: string | null;
  precio: number;
  unidad: UnidadItem;
  tipo: TipoItem;
  fechaCreacion?: string;
}

export interface ItemRequest {
  nombre: string;
  descripcion?: string | null;
  precio: number;
  unidad: UnidadItem;
  tipo: TipoItem;
}

export const UNIDADES: { valor: UnidadItem; etiqueta: string }[] = [
  { valor: 'HORA', etiqueta: 'Hora' },
  { valor: 'M2', etiqueta: 'M2' },
  { valor: 'UNIDAD', etiqueta: 'Unidad' },
];

export const TIPOS_ITEM: { valor: TipoItem; etiqueta: string }[] = [
  { valor: 'SERVICIO', etiqueta: 'Servicio' },
  { valor: 'PRODUCTO', etiqueta: 'Producto' },
];

export interface LineaPresupuesto {
  id: number;
  presupuestoId: number;
  itemId?: number | null;
  nombre: string;
  descripcion?: string | null;
  precioUnitario: number;
  unidad?: UnidadItem | null;
  cantidad: number;
  subtotal: number;
}

export interface LineaPresupuestoRequest {
  itemId?: number | null;
  nombre: string;
  descripcion?: string | null;
  precioUnitario: number;
  unidad?: UnidadItem | null;
  cantidad: number;
}

export interface Presupuesto {
  id: number;
  titulo: string;
  clienteId?: number | null;
  clienteNombre?: string | null;
  clienteApellido?: string | null;
  notas?: string | null;
  total: number;
  fechaCreacion?: string;
}

export interface PresupuestoRequest {
  titulo: string;
  clienteId?: number | null;
  notas?: string | null;
  lineas: LineaPresupuestoRequest[];
}

export interface PresupuestoDetalle {
  presupuesto: Presupuesto;
  lineas: LineaPresupuesto[];
}

export type RolMensajeDiseno = 'USUARIO' | 'IA';

export interface SesionDiseno {
  id: number;
  titulo?: string | null;
  clienteId?: number | null;
  clienteNombre?: string | null;
  clienteApellido?: string | null;
  fechaCreacion?: string;
}

export interface MensajeDiseno {
  id: number;
  sesionId: number;
  rol: RolMensajeDiseno;
  texto?: string | null;
  tieneImagen: boolean;
  fechaCreacion?: string;
}

export interface SesionDisenoDetalle {
  sesion: SesionDiseno;
  mensajes: MensajeDiseno[];
}

export const ESTADOS: { valor: EstadoTarea; etiqueta: string; color: string }[] = [
  { valor: 'PENDIENTE', etiqueta: 'Pendiente', color: '#f59e0b' },
  { valor: 'EN_PROGRESO', etiqueta: 'En progreso', color: '#3b82f6' },
  { valor: 'COMPLETADA', etiqueta: 'Completada', color: '#22c55e' },
  { valor: 'CANCELADA', etiqueta: 'Cancelada', color: '#9ca3af' },
];
