import React, { useCallback, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CalendarIcon, ClockIcon, UserIcon } from 'react-native-heroicons/solid';
import { Calendar, DateData } from 'react-native-calendars';
import {
  actualizarEvento, crearEvento, eliminarEvento, getCalendario,
  getEventosCalendario, getEventosSinFecha,
} from '../api';
import Alert from '../alerta';
import { eliminarEventoCalendario, sincronizarEvento } from '../calendario';
import { Evento, Tarea } from '../types';
import StatusBadge from '../components/StatusBadge';
import FAB from '../components/FAB';
import ModalHeader from '../components/ModalHeader';
import FormField from '../components/FormField';
import SelectorHora from '../components/SelectorHora';
import Text from '../components/Text';
import { calendarTheme, colors, radius, shadowCard, typography } from '../theme';

const COLOR_EVENTO = colors.secondary;

interface FormEvento {
  titulo: string;
  descripcion: string;
  fecha: string; // YYYY-MM-DD
  hora: string;  // HH:MM
}

const formVacio: FormEvento = { titulo: '', descripcion: '', fecha: '', hora: '' };

function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function rangoDelMes(anio: number, mes: number): { desde: string; hasta: string } {
  const m = String(mes).padStart(2, '0');
  const ultimo = new Date(anio, mes, 0).getDate();
  return { desde: `${anio}-${m}-01`, hasta: `${anio}-${m}-${ultimo}` };
}

export default function CalendarioScreen() {
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [eventosSinFecha, setEventosSinFecha] = useState<Evento[]>([]);
  const [diaSeleccionado, setDiaSeleccionado] = useState(hoyISO());
  const [mesVisible, setMesVisible] = useState(() => {
    const hoy = new Date();
    return { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 };
  });
  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState<Evento | null>(null);
  const [form, setForm] = useState<FormEvento>(formVacio);
  const [mostrarCalendarioForm, setMostrarCalendarioForm] = useState(false);
  const [cargando, setCargando] = useState(false);

  const cargarMes = useCallback(async (anio: number, mes: number) => {
    try {
      const { desde, hasta } = rangoDelMes(anio, mes);
      const [ts, es, sinFecha] = await Promise.all([
        getCalendario(desde, hasta),
        getEventosCalendario(desde, hasta),
        getEventosSinFecha(),
      ]);
      setTareas(ts);
      setEventos(es);
      setEventosSinFecha(sinFecha);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.\n' + e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    cargarMes(mesVisible.anio, mesVisible.mes);
  }, [cargarMes, mesVisible]));

  const marcadas: Record<string, any> = {};
  for (const t of tareas) {
    if (!t.fechaProgramada) continue;
    const dia = t.fechaProgramada.slice(0, 10);
    const color = colors.status[t.estado].color;
    if (!marcadas[dia]) marcadas[dia] = { dots: [] };
    if (marcadas[dia].dots.length < 3) marcadas[dia].dots.push({ key: 't' + t.id, color });
  }
  for (const e of eventos) {
    if (!e.fecha) continue;
    const dia = e.fecha.slice(0, 10);
    if (!marcadas[dia]) marcadas[dia] = { dots: [] };
    if (marcadas[dia].dots.length < 3) marcadas[dia].dots.push({ key: 'e' + e.id, color: COLOR_EVENTO });
  }
  marcadas[diaSeleccionado] = { ...(marcadas[diaSeleccionado] ?? { dots: [] }), selected: true, selectedColor: colors.primary };

  type ItemDia =
    | { tipo: 'tarea'; key: string; hora: string | null; data: Tarea }
    | { tipo: 'evento'; key: string; hora: string | null; data: Evento };

  const itemsDelDia: ItemDia[] = [
    ...tareas
      .filter((t) => t.fechaProgramada?.slice(0, 10) === diaSeleccionado)
      .map((t): ItemDia => ({ tipo: 'tarea', key: 't' + t.id, hora: t.fechaProgramada!.slice(11, 16), data: t })),
    ...eventos
      .filter((e) => e.fecha?.slice(0, 10) === diaSeleccionado)
      .map((e): ItemDia => ({ tipo: 'evento', key: 'e' + e.id, hora: e.fecha!.slice(11, 16), data: e })),
  ].sort((a, b) => (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99'));

  const abrirNuevo = () => {
    setEditando(null);
    setForm({ ...formVacio, fecha: diaSeleccionado });
    setMostrarCalendarioForm(false);
    setModalVisible(true);
  };

  const abrirEdicion = (e: Evento) => {
    setEditando(e);
    const fecha = e.fecha ? e.fecha.slice(0, 10) : '';
    const hora = e.fecha ? e.fecha.slice(11, 16) : '';
    setForm({
      titulo: e.titulo ?? '', descripcion: e.descripcion ?? '',
      fecha, hora: hora === '00:00' ? '' : hora,
    });
    setMostrarCalendarioForm(false);
    setModalVisible(true);
  };

  const guardar = async () => {
    if (form.hora && !/^\d{1,2}:\d{2}$/.test(form.hora)) {
      Alert.alert('Hora inválida', 'Usá el formato HH:MM, por ejemplo 14:30.');
      return;
    }
    let fecha: string | null = null;
    if (form.fecha) {
      fecha = `${form.fecha}T${form.hora ? form.hora.padStart(5, '0') : '00:00'}:00`;
    }
    setCargando(true);
    try {
      const eventIdActual = editando?.calendarEventId ?? null;
      let calendarEventId: string | null = null;
      if (fecha) {
        calendarEventId = await sincronizarEvento(
          { titulo: form.titulo || 'Evento', descripcion: form.descripcion, fechaProgramada: fecha }, eventIdActual
        );
      } else {
        await eliminarEventoCalendario(eventIdActual);
      }

      const datos = {
        titulo: form.titulo || null, descripcion: form.descripcion || null, fecha, calendarEventId,
      };
      if (editando) await actualizarEvento(editando.id, datos);
      else await crearEvento(datos);

      setModalVisible(false);
      await cargarMes(mesVisible.anio, mesVisible.mes);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setCargando(false);
    }
  };

  const confirmarEliminar = (e: Evento) => {
    Alert.alert('Eliminar evento', `¿Eliminar "${e.titulo || 'este evento'}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try {
            await eliminarEvento(e.id);
            await eliminarEventoCalendario(e.calendarEventId ?? null);
            await cargarMes(mesVisible.anio, mesVisible.mes);
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.contenedor}>
      <FlatList
        data={itemsDelDia}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 90, gap: 8 }}
        ListHeaderComponent={
          <View>
            <View style={styles.cabecera}>
              <View style={styles.tarjetaCalendario}>
                <Calendar
                  markingType="multi-dot"
                  markedDates={marcadas}
                  firstDay={1}
                  onDayPress={(d: DateData) => setDiaSeleccionado(d.dateString)}
                  onMonthChange={(d: DateData) => setMesVisible({ anio: d.year, mes: d.month })}
                  theme={calendarTheme}
                  style={styles.calendario}
                />
              </View>
            </View>
            <Text style={styles.subtitulo}>
              {diaSeleccionado.split('-').reverse().join('/')}
            </Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.vacio}>No hay tareas ni eventos para este día.</Text>}
        renderItem={({ item }) => {
          if (item.tipo === 'tarea') {
            const t = item.data;
            return (
              <View style={styles.tarjeta}>
                <View style={[styles.barrita, { backgroundColor: colors.status[t.estado].color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.titulo}>{t.titulo}</Text>
                  <View style={styles.filaDetalle}>
                    {item.hora && item.hora !== '00:00' && (
                      <View style={styles.detalleItem}>
                        <ClockIcon size={13} color={colors.textSecondary} />
                        <Text style={styles.detalle}>{item.hora}</Text>
                      </View>
                    )}
                    {t.cliente && (
                      <View style={styles.detalleItem}>
                        <UserIcon size={13} color={colors.textSecondary} />
                        <Text style={styles.detalle}>{t.cliente.nombre} {t.cliente.apellido}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <StatusBadge estado={t.estado} tamano="sm" />
              </View>
            );
          }
          const e = item.data;
          return (
            <Pressable
              style={styles.tarjeta}
              onPress={() => abrirEdicion(e)}
              onLongPress={() => confirmarEliminar(e)}
            >
              <View style={[styles.barrita, { backgroundColor: COLOR_EVENTO }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.titulo}>{e.titulo || 'Evento sin título'}</Text>
                <View style={styles.filaDetalle}>
                  {item.hora && item.hora !== '00:00' && (
                    <View style={styles.detalleItem}>
                      <ClockIcon size={13} color={colors.textSecondary} />
                      <Text style={styles.detalle}>{item.hora}</Text>
                    </View>
                  )}
                  {!!e.descripcion && (
                    <Text style={styles.detalle} numberOfLines={1}>{e.descripcion}</Text>
                  )}
                </View>
              </View>
              <View style={styles.etiquetaEvento}>
                <Text style={styles.etiquetaEventoTexto}>Evento</Text>
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={
          eventosSinFecha.length > 0 ? (
            <View style={styles.seccionSinFecha}>
              <Text style={styles.subtitulo}>Eventos sin fecha</Text>
              {eventosSinFecha.map((e) => (
                <Pressable
                  key={e.id}
                  style={styles.tarjeta}
                  onPress={() => abrirEdicion(e)}
                  onLongPress={() => confirmarEliminar(e)}
                >
                  <View style={[styles.barrita, { backgroundColor: COLOR_EVENTO }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.titulo}>{e.titulo || 'Evento sin título'}</Text>
                    {!!e.descripcion && (
                      <Text style={styles.detalle} numberOfLines={1}>{e.descripcion}</Text>
                    )}
                  </View>
                  <View style={styles.etiquetaEvento}>
                    <Text style={styles.etiquetaEventoTexto}>Evento</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null
        }
      />

      <FAB onPress={abrirNuevo} />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modal}>
          <ModalHeader
            title={editando ? 'Editar evento' : 'Nuevo evento'}
            onCancel={() => setModalVisible(false)}
            onSave={guardar}
            saveEnabled={!cargando}
          />

          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            <FormField label="Título" value={form.titulo} placeholder="Ej: Cumpleaños de un cliente (opcional)"
              onChangeText={(v) => setForm({ ...form, titulo: v })} />
            <FormField label="Descripción" value={form.descripcion} placeholder="Detalles (opcional)" multiline
              onChangeText={(v) => setForm({ ...form, descripcion: v })} />

            <Text style={styles.etiqueta}>Fecha (opcional)</Text>
            <Pressable style={styles.campoFecha} onPress={() => setMostrarCalendarioForm(!mostrarCalendarioForm)}>
              <CalendarIcon size={18} color={colors.textSecondary} />
              <Text style={{ fontSize: 16, color: form.fecha ? colors.textPrimary : colors.textPlaceholder }}>
                {form.fecha ? form.fecha.split('-').reverse().join('/') : 'Elegir fecha'}
              </Text>
            </Pressable>
            {mostrarCalendarioForm && (
              <View style={styles.tarjetaCalendario}>
                <Calendar
                  firstDay={1}
                  onDayPress={(d) => { setForm({ ...form, fecha: d.dateString }); setMostrarCalendarioForm(false); }}
                  markedDates={form.fecha ? { [form.fecha]: { selected: true, selectedColor: colors.primary } } : {}}
                  theme={calendarTheme}
                  style={styles.calendarioPicker}
                />
              </View>
            )}
            {!!form.fecha && (
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.etiqueta}>Hora (opcional)</Text>
                  <SelectorHora value={form.hora} onChangeValue={(v) => setForm({ ...form, hora: v })} />
                </View>
                <Pressable style={styles.botonQuitarFecha} onPress={() => setForm({ ...form, fecha: '', hora: '' })}>
                  <Text style={{ color: colors.error }}>Quitar fecha</Text>
                </Pressable>
              </View>
            )}

            {editando && (
              <Pressable style={styles.botonEliminar} onPress={() => { setModalVisible(false); confirmarEliminar(editando); }}>
                <Text style={styles.textoEliminar}>Eliminar evento</Text>
              </Pressable>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.bg },
  cabecera: { backgroundColor: colors.bg, paddingTop: 12, paddingBottom: 4, paddingHorizontal: 16 },
  tarjetaCalendario: { backgroundColor: colors.surface, borderRadius: radius.md, ...shadowCard },
  calendario: { borderRadius: radius.md, overflow: 'hidden' },
  subtitulo: {
    fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.textPrimary,
    marginTop: 12, marginBottom: 8,
  },
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    padding: 14, borderRadius: radius.md, gap: 12, ...shadowCard,
  },
  barrita: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  titulo: { fontSize: typography.body.fontSize, fontWeight: '600', color: colors.textPrimary },
  filaDetalle: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4, flexShrink: 1 },
  detalleItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detalle: { fontSize: typography.callout.fontSize, color: colors.textSecondary, flexShrink: 1 },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 30, fontSize: 14 },
  etiquetaEvento: { backgroundColor: colors.secondaryTint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  etiquetaEventoTexto: { color: colors.secondary, fontSize: typography.caption.fontSize, fontWeight: '700' },
  seccionSinFecha: { marginTop: 16, gap: 8 },
  modal: { flex: 1, backgroundColor: colors.bg },
  etiqueta: { fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4, textTransform: 'uppercase' },
  campoFecha: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, padding: 13, marginBottom: 10,
  },
  calendarioPicker: { borderRadius: radius.md, marginBottom: 10, overflow: 'hidden' },
  botonQuitarFecha: { justifyContent: 'center', paddingHorizontal: 14 },
  botonEliminar: { marginTop: 16, alignItems: 'center', padding: 14 },
  textoEliminar: { color: colors.error, fontSize: 16, fontWeight: '600' },
});
