import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  CheckIcon, ChevronRightIcon, ClipboardDocumentCheckIcon,
  ClockIcon, DocumentTextIcon, UserIcon, UsersIcon,
} from 'react-native-heroicons/solid';
import { actualizarTarea, getClientes, getEventosCalendario, getPresupuestos, getTareas } from '../api';
import Alert from '../alerta';
import { Cliente, Evento, Presupuesto, Tarea } from '../types';
import StatusBadge from '../components/StatusBadge';
import Text from '../components/Text';
import { colors, radius, shadowCard, typography } from '../theme';

function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function sumarDias(iso: string, dias: number): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buen día';
  if (hora < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

function fechaLarga(): string {
  const texto = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

type ItemProximo =
  | { key: string; tipo: 'tarea'; fecha: string; data: Tarea }
  | { key: string; tipo: 'evento'; fecha: string; data: Evento };

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const [cargando, setCargando] = useState(true);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([]);
  const [proximos, setProximos] = useState<ItemProximo[]>([]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const hoy = hoyISO();
      const en7dias = sumarDias(hoy, 7);
      const [cs, ts, ps, eventosRango] = await Promise.all([
        getClientes(), getTareas(), getPresupuestos(), getEventosCalendario(hoy, en7dias),
      ]);
      setClientes(cs);
      setTareas(ts);
      setPresupuestos(ps);

      const items: ItemProximo[] = [
        ...ts
          .filter((t) => t.fechaProgramada && t.fechaProgramada.slice(0, 10) > hoy && t.fechaProgramada.slice(0, 10) <= en7dias)
          .map((t): ItemProximo => ({ key: `t${t.id}`, tipo: 'tarea', fecha: t.fechaProgramada!, data: t })),
        ...eventosRango
          .filter((e) => e.fecha && e.fecha.slice(0, 10) > hoy)
          .map((e): ItemProximo => ({ key: `e${e.id}`, tipo: 'evento', fecha: e.fecha!, data: e })),
      ].sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 5);
      setProximos(items);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.\n' + e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const hoy = hoyISO();
  const tareasHoy = tareas
    .filter((t) => t.fechaProgramada?.slice(0, 10) === hoy)
    .sort((a, b) => a.fechaProgramada!.localeCompare(b.fechaProgramada!));
  const tareasPendientes = tareas.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'EN_PROGRESO');

  const completarRapido = async (t: Tarea) => {
    try {
      await actualizarTarea(t.id, {
        titulo: t.titulo, descripcion: t.descripcion, fechaProgramada: t.fechaProgramada,
        clienteId: t.cliente?.id ?? null, calendarEventId: t.calendarEventId,
        estado: t.estado === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA',
      });
      await cargar();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  if (cargando) {
    return (
      <View style={[styles.contenedor, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}>
        <View style={styles.cabecera}>
          <Text style={styles.saludo}>{saludo()} 👋</Text>
          <Text style={styles.fecha}>{fechaLarga()}</Text>
        </View>

        <View style={styles.filaStats}>
          <Pressable style={styles.stat} onPress={() => navigation.navigate('Clientes')}>
            <UsersIcon size={20} color={colors.primary} />
            <Text style={styles.statValor}>{clientes.length}</Text>
            <Text style={styles.statEtiqueta}>Clientes</Text>
          </Pressable>
          <Pressable style={styles.stat} onPress={() => navigation.navigate('Tareas', { filtroInicial: 'PENDIENTE' })}>
            <ClipboardDocumentCheckIcon size={20} color={colors.primary} />
            <Text style={styles.statValor}>{tareasPendientes.length}</Text>
            <Text style={styles.statEtiqueta}>Tareas pendientes</Text>
          </Pressable>
          <Pressable style={styles.stat} onPress={() => navigation.navigate('Presupuestos')}>
            <DocumentTextIcon size={20} color={colors.primary} />
            <Text style={styles.statValor}>{presupuestos.length}</Text>
            <Text style={styles.statEtiqueta}>Presupuestos</Text>
          </Pressable>
        </View>

        <View style={styles.widget}>
          <View style={styles.filaTituloWidget}>
            <Text style={styles.tituloWidget}>Tareas de hoy</Text>
            <Pressable onPress={() => navigation.navigate('Tareas')} style={styles.verTodas}>
              <Text style={styles.verTodasTexto}>Ver todas</Text>
              <ChevronRightIcon size={14} color={colors.primary} />
            </Pressable>
          </View>
          {tareasHoy.length === 0 ? (
            <Text style={styles.vacio}>No tenés tareas programadas para hoy.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {tareasHoy.map((t) => {
                const completada = t.estado === 'COMPLETADA';
                const hora = t.fechaProgramada!.slice(11, 16);
                return (
                  <Pressable key={t.id} style={styles.tarjetaTarea} onPress={() => navigation.navigate('Tareas')}>
                    <Pressable
                      style={[styles.toggle, completada ? styles.toggleActivo : styles.toggleInactivo]}
                      onPress={() => completarRapido(t)} hitSlop={8}
                    >
                      {completada && <CheckIcon size={14} color={colors.textOnPrimary} />}
                    </Pressable>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.tareaTitulo, completada && styles.tareaTituloCompletada]}>{t.titulo}</Text>
                      <View style={styles.filaDetalle}>
                        {hora !== '00:00' && (
                          <View style={styles.detalleItem}>
                            <ClockIcon size={12} color={colors.textSecondary} />
                            <Text style={styles.detalle}>{hora}</Text>
                          </View>
                        )}
                        {t.cliente && (
                          <View style={styles.detalleItem}>
                            <UserIcon size={12} color={colors.textSecondary} />
                            <Text style={styles.detalle}>{t.cliente.nombre} {t.cliente.apellido}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <StatusBadge estado={t.estado} tamano="sm" />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.widget}>
          <View style={styles.filaTituloWidget}>
            <Text style={styles.tituloWidget}>Próximos 7 días</Text>
            <Pressable onPress={() => navigation.navigate('Calendario')} style={styles.verTodas}>
              <Text style={styles.verTodasTexto}>Ver calendario</Text>
              <ChevronRightIcon size={14} color={colors.primary} />
            </Pressable>
          </View>
          {proximos.length === 0 ? (
            <Text style={styles.vacio}>No hay tareas ni eventos programados esta semana.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {proximos.map((item) => {
                const fechaCorta = new Date(item.fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
                const hora = item.fecha.slice(11, 16);
                const titulo = item.tipo === 'tarea' ? item.data.titulo : (item.data.titulo || 'Evento sin título');
                return (
                  <Pressable
                    key={item.key} style={styles.tarjetaProximo}
                    onPress={() => navigation.navigate('Calendario')}
                  >
                    <View style={styles.fechaBox}>
                      <Text style={styles.fechaBoxTexto}>{fechaCorta}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tareaTitulo}>{titulo}</Text>
                      {hora !== '00:00' && (
                        <Text style={styles.detalle}>{hora}</Text>
                      )}
                    </View>
                    <View style={[styles.puntoTipo, { backgroundColor: item.tipo === 'tarea' ? colors.primary : colors.secondary }]} />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.bg },
  cabecera: { backgroundColor: colors.cream, padding: 16, borderRadius: radius.lg },
  saludo: { fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight, color: colors.textPrimary },
  fecha: { fontSize: typography.body.fontSize, color: colors.textSecondary, marginTop: 4 },
  filaStats: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1, alignItems: 'center', gap: 4, backgroundColor: colors.surface,
    borderRadius: radius.md, padding: 12, ...shadowCard,
  },
  statValor: { fontSize: typography.title.fontSize, fontWeight: '700', color: colors.textPrimary },
  statEtiqueta: { fontSize: typography.caption.fontSize, color: colors.textSecondary, textAlign: 'center' },
  widget: {
    backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, ...shadowCard,
  },
  filaTituloWidget: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  tituloWidget: { fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.textPrimary },
  verTodas: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  verTodasTexto: { fontSize: typography.callout.fontSize, color: colors.primary, fontWeight: '600' },
  vacio: { fontSize: typography.body.fontSize, color: colors.textPlaceholder, fontStyle: 'italic', paddingVertical: 8 },
  tarjetaTarea: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg,
    borderRadius: radius.sm, padding: 10, gap: 10,
  },
  toggle: { width: 24, height: 24, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  toggleActivo: { backgroundColor: colors.status.COMPLETADA.color },
  toggleInactivo: { borderWidth: 2, borderColor: colors.border },
  tareaTitulo: { fontSize: typography.body.fontSize, fontWeight: '600', color: colors.textPrimary },
  tareaTituloCompletada: { textDecorationLine: 'line-through', color: colors.textSecondary },
  filaDetalle: { flexDirection: 'row', gap: 12, marginTop: 3 },
  detalleItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detalle: { fontSize: typography.caption.fontSize, color: colors.textSecondary },
  tarjetaProximo: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg,
    borderRadius: radius.sm, padding: 10, gap: 12,
  },
  fechaBox: {
    width: 56, alignItems: 'center', justifyContent: 'center', paddingVertical: 6,
    backgroundColor: colors.primaryTint, borderRadius: radius.sm,
  },
  fechaBoxTexto: { fontSize: typography.caption.fontSize, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  puntoTipo: { width: 8, height: 8, borderRadius: 4 },
});
