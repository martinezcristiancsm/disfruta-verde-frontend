import Constants from 'expo-constants';
import {
  Cliente, Evento, EventoRequest, Item, ItemRequest, MensajeDiseno,
  PresupuestoDetalle, PresupuestoRequest, Presupuesto, SesionDiseno, SesionDisenoDetalle, Tarea, TareaRequest,
} from './types';

/**
 * En desarrollo con Expo Go, la app corre en el teléfono y el backend en la PC.
 * Derivamos la IP de la PC automáticamente del host de Expo (hostUri),
 * así no hay que configurar nada mientras ambos estén en la misma red WiFi.
 * Si se necesita fijar manualmente, reemplazar BASE_URL por "http://<IP-de-la-PC>:8080".
 */
function resolverBaseUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:8080`;
  }
  return 'http://localhost:8080';
}

export const BASE_URL = resolverBaseUrl();

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let mensaje = `Error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) mensaje = body.message;
    } catch {}
    throw new Error(mensaje);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// --- Clientes ---
export const getClientes = (busqueda?: string) =>
  request<Cliente[]>(`/api/clientes${busqueda ? `?busqueda=${encodeURIComponent(busqueda)}` : ''}`);

export const crearCliente = (c: Omit<Cliente, 'id'>) =>
  request<Cliente>('/api/clientes', { method: 'POST', body: JSON.stringify(c) });

export const actualizarCliente = (id: number, c: Omit<Cliente, 'id'>) =>
  request<Cliente>(`/api/clientes/${id}`, { method: 'PUT', body: JSON.stringify(c) });

export const eliminarCliente = (id: number) =>
  request<void>(`/api/clientes/${id}`, { method: 'DELETE' });

// --- Tareas ---
export const getTareas = (clienteId?: number) =>
  request<Tarea[]>(`/api/tareas${clienteId ? `?clienteId=${clienteId}` : ''}`);

export const crearTarea = (t: TareaRequest) =>
  request<Tarea>('/api/tareas', { method: 'POST', body: JSON.stringify(t) });

export const actualizarTarea = (id: number, t: TareaRequest) =>
  request<Tarea>(`/api/tareas/${id}`, { method: 'PUT', body: JSON.stringify(t) });

export const eliminarTarea = (id: number) =>
  request<void>(`/api/tareas/${id}`, { method: 'DELETE' });

export const getCalendario = (desde: string, hasta: string) =>
  request<Tarea[]>(`/api/tareas/calendario?desde=${desde}&hasta=${hasta}`);

// --- Eventos ---
export const crearEvento = (e: EventoRequest) =>
  request<Evento>('/api/eventos', { method: 'POST', body: JSON.stringify(e) });

export const actualizarEvento = (id: number, e: EventoRequest) =>
  request<Evento>(`/api/eventos/${id}`, { method: 'PUT', body: JSON.stringify(e) });

export const eliminarEvento = (id: number) =>
  request<void>(`/api/eventos/${id}`, { method: 'DELETE' });

export const getEventosCalendario = (desde: string, hasta: string) =>
  request<Evento[]>(`/api/eventos/calendario?desde=${desde}&hasta=${hasta}`);

export const getEventosSinFecha = () =>
  request<Evento[]>('/api/eventos/sin-fecha');

// --- Items (catálogo para presupuestos) ---
export const getItems = (busqueda?: string) =>
  request<Item[]>(`/api/items${busqueda ? `?busqueda=${encodeURIComponent(busqueda)}` : ''}`);

export const crearItem = (i: ItemRequest) =>
  request<Item>('/api/items', { method: 'POST', body: JSON.stringify(i) });

export const actualizarItem = (id: number, i: ItemRequest) =>
  request<Item>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(i) });

export const eliminarItem = (id: number) =>
  request<void>(`/api/items/${id}`, { method: 'DELETE' });

// --- Presupuestos ---
export const getPresupuestos = (clienteId?: number) =>
  request<Presupuesto[]>(`/api/presupuestos${clienteId ? `?clienteId=${clienteId}` : ''}`);

export const getPresupuesto = (id: number) =>
  request<PresupuestoDetalle>(`/api/presupuestos/${id}`);

export const crearPresupuesto = (p: PresupuestoRequest) =>
  request<PresupuestoDetalle>('/api/presupuestos', { method: 'POST', body: JSON.stringify(p) });

export const actualizarPresupuesto = (id: number, p: PresupuestoRequest) =>
  request<PresupuestoDetalle>(`/api/presupuestos/${id}`, { method: 'PUT', body: JSON.stringify(p) });

export const eliminarPresupuesto = (id: number) =>
  request<void>(`/api/presupuestos/${id}`, { method: 'DELETE' });

// --- Imágenes (múltiples por cliente/tarea) ---
export const listarImagenesCliente = (id: number) =>
  request<number[]>(`/api/clientes/${id}/imagenes`);

export const listarImagenesTarea = (id: number) =>
  request<number[]>(`/api/tareas/${id}/imagenes`);

export const urlImagenCliente = (id: number, imagenId: number) =>
  `${BASE_URL}/api/clientes/${id}/imagenes/${imagenId}`;

export const urlImagenTarea = (id: number, imagenId: number) =>
  `${BASE_URL}/api/tareas/${id}/imagenes/${imagenId}`;

async function subirImagen(path: string, uri: string, tipo: string, nombre: string): Promise<number> {
  const formData = new FormData();
  // @ts-expect-error React Native acepta este formato de objeto para archivos en FormData
  formData.append('archivo', { uri, name: nombre, type: tipo });
  const res = await fetch(`${BASE_URL}${path}`, { method: 'POST', body: formData });
  if (!res.ok) {
    let mensaje = `Error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) mensaje = body.message;
    } catch {}
    throw new Error(mensaje);
  }
  const body = await res.json();
  return body.id;
}

export const subirImagenCliente = (id: number, uri: string, tipo: string, nombre: string) =>
  subirImagen(`/api/clientes/${id}/imagenes`, uri, tipo, nombre);

export const subirImagenTarea = (id: number, uri: string, tipo: string, nombre: string) =>
  subirImagen(`/api/tareas/${id}/imagenes`, uri, tipo, nombre);

export const eliminarImagenCliente = (id: number, imagenId: number) =>
  request<void>(`/api/clientes/${id}/imagenes/${imagenId}`, { method: 'DELETE' });

export const eliminarImagenTarea = (id: number, imagenId: number) =>
  request<void>(`/api/tareas/${id}/imagenes/${imagenId}`, { method: 'DELETE' });

// --- Diseño IA (chat de edición de imágenes) ---
export const getSesionesDiseno = () =>
  request<SesionDiseno[]>('/api/diseno/sesiones');

export const getSesionDiseno = (id: number) =>
  request<SesionDisenoDetalle>(`/api/diseno/sesiones/${id}`);

export const crearSesionDiseno = (datos: { titulo?: string | null; clienteId?: number | null }) =>
  request<SesionDiseno>('/api/diseno/sesiones', { method: 'POST', body: JSON.stringify(datos) });

export const eliminarSesionDiseno = (id: number) =>
  request<void>(`/api/diseno/sesiones/${id}`, { method: 'DELETE' });

export const renombrarSesionDiseno = (id: number, titulo: string) =>
  request<SesionDiseno>(`/api/diseno/sesiones/${id}`, { method: 'PUT', body: JSON.stringify({ titulo }) });

export const urlImagenMensajeDiseno = (mensajeId: number) =>
  `${BASE_URL}/api/diseno/mensajes/${mensajeId}/imagen`;

export async function enviarMensajeDiseno(
  sesionId: number,
  texto: string,
  imagen?: { uri: string; tipo: string; nombre: string } | null
): Promise<{ usuario: MensajeDiseno; ia: MensajeDiseno }> {
  const formData = new FormData();
  formData.append('texto', texto);
  if (imagen) {
    // @ts-expect-error React Native acepta este formato de objeto para archivos en FormData
    formData.append('imagen', { uri: imagen.uri, name: imagen.nombre, type: imagen.tipo });
  }
  const res = await fetch(`${BASE_URL}/api/diseno/sesiones/${sesionId}/mensajes`, { method: 'POST', body: formData });
  if (!res.ok) {
    let mensaje = `Error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) mensaje = body.message;
    } catch {}
    throw new Error(mensaje);
  }
  return res.json();
}
