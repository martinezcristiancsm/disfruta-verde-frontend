import { Platform } from 'react-native';
import * as Calendar from 'expo-calendar';

const NOMBRE_CALENDARIO = 'Gestión Emprendimiento';

let calendarioAppPromesa: Promise<Calendar.ExpoCalendar | null> | null = null;

function soportado(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

async function obtenerCalendarioApp(): Promise<Calendar.ExpoCalendar | null> {
  if (!soportado()) return null;
  if (!calendarioAppPromesa) {
    calendarioAppPromesa = (async () => {
      const permiso = await Calendar.requestCalendarPermissions();
      if (permiso.status !== 'granted') return null;

      const calendarios = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
      const existente = calendarios.find((c) => c.title === NOMBRE_CALENDARIO);
      if (existente) return existente;

      if (Platform.OS === 'android') {
        // Android requiere una "source" propia (cuenta local) y campos que iOS no usa
        // (name, ownerAccount, accessLevel); sourceId/entityType son exclusivos de iOS.
        return Calendar.createCalendar({
          title: NOMBRE_CALENDARIO,
          color: '#4f46e5',
          name: NOMBRE_CALENDARIO,
          ownerAccount: NOMBRE_CALENDARIO,
          accessLevel: Calendar.CalendarAccessLevel.OWNER,
          source: { isLocalAccount: true, name: NOMBRE_CALENDARIO, type: Calendar.SourceType.LOCAL },
        });
      }

      return Calendar.createCalendar({
        title: NOMBRE_CALENDARIO,
        color: '#4f46e5',
        entityType: Calendar.EntityTypes.EVENT,
        sourceId: calendarios[0]?.sourceId,
      });
    })();
  }
  return calendarioAppPromesa;
}

interface DatosEvento {
  titulo: string;
  descripcion?: string | null;
  fechaProgramada: string; // ISO local, sin zona (YYYY-MM-DDTHH:mm:ss)
}

/**
 * Crea o actualiza el evento de calendario asociado a una tarea.
 * Devuelve el id del evento (para guardarlo en la tarea) o null si no se pudo sincronizar
 * (sin permiso, sin soporte en la plataforma, o el evento anterior fue borrado a mano).
 */
export async function sincronizarEvento(
  datos: DatosEvento,
  eventIdActual: string | null
): Promise<string | null> {
  if (!soportado()) return null;

  const inicio = new Date(datos.fechaProgramada);
  const fin = new Date(inicio.getTime() + 60 * 60 * 1000);
  const detalles = {
    title: datos.titulo,
    notes: datos.descripcion ?? undefined,
    startDate: inicio,
    endDate: fin,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };

  try {
    if (eventIdActual) {
      const evento = await Calendar.ExpoCalendarEvent.get(eventIdActual);
      await evento.update(detalles);
      return eventIdActual;
    }
  } catch {
    // El evento fue borrado desde la app de Calendario; se crea uno nuevo abajo.
  }

  try {
    const calendario = await obtenerCalendarioApp();
    if (!calendario) return null;
    const nuevoEvento = await calendario.createEvent(detalles);
    return nuevoEvento.id;
  } catch {
    return null;
  }
}

/** Borra el evento de calendario asociado a una tarea, si existe. Falla en silencio. */
export async function eliminarEventoCalendario(eventId: string | null): Promise<void> {
  if (!soportado() || !eventId) return;
  try {
    const evento = await Calendar.ExpoCalendarEvent.get(eventId);
    await evento.delete();
  } catch {
    // Ya no existe o no hay permiso; no hay nada más que hacer.
  }
}
