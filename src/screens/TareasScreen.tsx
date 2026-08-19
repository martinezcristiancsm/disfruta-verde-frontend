import React, { useCallback, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { CalendarIcon, CheckIcon, DocumentTextIcon, UserIcon } from 'react-native-heroicons/solid';
import { Calendar } from 'react-native-calendars';
import {
  actualizarTarea, crearTarea, eliminarImagenTarea, eliminarTarea,
  getClientes, getPresupuestos, getTareas, listarImagenesTarea, subirImagenTarea, urlImagenTarea,
} from '../api';
import Alert from '../alerta';
import { eliminarEventoCalendario, sincronizarEvento } from '../calendario';
import { Cliente, ESTADOS, EstadoTarea, Presupuesto, Tarea } from '../types';
import GaleriaImagenes from '../components/GaleriaImagenes';
import FilterChip from '../components/FilterChip';
import SelectField from '../components/SelectField';
import StatusBadge from '../components/StatusBadge';
import FAB from '../components/FAB';
import ModalHeader from '../components/ModalHeader';
import FormField from '../components/FormField';
import SelectorHora from '../components/SelectorHora';
import Text from '../components/Text';
import { calendarTheme, colors, radius, shadowCard, typography } from '../theme';

interface FormTarea {
  titulo: string;
  descripcion: string;
  estado: EstadoTarea;
  fecha: string;   // YYYY-MM-DD
  hora: string;    // HH:MM
  clienteId: number | null;
  presupuestoId: number | null;
  imagenIds: number[];
}

const formVacio: FormTarea = {
  titulo: '', descripcion: '', estado: 'PENDIENTE', fecha: '', hora: '', clienteId: null,
  presupuestoId: null, imagenIds: [],
};

export function formatearFecha(iso?: string | null): string {
  if (!iso) return 'Sin fecha';
  const d = new Date(iso);
  const fecha = d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  const hora = d.getHours() !== 0 || d.getMinutes() !== 0
    ? ' · ' + d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
    : '';
  return fecha + hora;
}

export default function TareasScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<EstadoTarea | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState<Tarea | null>(null);
  const [form, setForm] = useState<FormTarea>(formVacio);
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [ts, cs, ps] = await Promise.all([getTareas(), getClientes(), getPresupuestos()]);
      setTareas(ts);
      setClientes(cs);
      setPresupuestos(ps);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.\n' + e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    cargar();
    const inicial = route.params?.filtroInicial as EstadoTarea | undefined;
    if (inicial) {
      setFiltroEstado(inicial);
      navigation.setParams({ filtroInicial: undefined });
    }
  }, [cargar, route.params?.filtroInicial]));

  const abrirNuevo = () => {
    setEditando(null);
    setForm(formVacio);
    setMostrarCalendario(false);
    setModalVisible(true);
  };

  const abrirEdicion = async (t: Tarea) => {
    setEditando(t);
    const fecha = t.fechaProgramada ? t.fechaProgramada.slice(0, 10) : '';
    const hora = t.fechaProgramada ? t.fechaProgramada.slice(11, 16) : '';
    setForm({
      titulo: t.titulo, descripcion: t.descripcion ?? '', estado: t.estado,
      fecha, hora: hora === '00:00' ? '' : hora, clienteId: t.cliente?.id ?? null,
      presupuestoId: t.presupuestoId ?? null, imagenIds: [],
    });
    setMostrarCalendario(false);
    setModalVisible(true);
    try {
      const imagenIds = await listarImagenesTarea(t.id);
      setForm((f) => ({ ...f, imagenIds }));
    } catch {}
  };

  const guardar = async () => {
    if (!form.titulo.trim()) {
      Alert.alert('Faltan datos', 'El título es obligatorio.');
      return;
    }
    if (form.hora && !/^\d{1,2}:\d{2}$/.test(form.hora)) {
      Alert.alert('Hora inválida', 'Usá el formato HH:MM, por ejemplo 14:30.');
      return;
    }
    let fechaProgramada: string | null = null;
    if (form.fecha) {
      fechaProgramada = `${form.fecha}T${form.hora ? form.hora.padStart(5, '0') : '00:00'}:00`;
    }
    setCargando(true);
    try {
      const eventIdActual = editando?.calendarEventId ?? null;
      let calendarEventId: string | null = null;
      if (fechaProgramada) {
        calendarEventId = await sincronizarEvento(
          { titulo: form.titulo, descripcion: form.descripcion, fechaProgramada }, eventIdActual
        );
      } else {
        await eliminarEventoCalendario(eventIdActual);
      }

      const datos = {
        titulo: form.titulo, descripcion: form.descripcion || null,
        estado: form.estado, fechaProgramada, clienteId: form.clienteId, calendarEventId,
        presupuestoId: form.presupuestoId,
      };
      if (editando) await actualizarTarea(editando.id, datos);
      else await crearTarea(datos);

      setModalVisible(false);
      await cargar();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setCargando(false);
    }
  };

  const confirmarEliminar = (t: Tarea) => {
    Alert.alert('Eliminar tarea', `¿Eliminar "${t.titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try {
            await eliminarTarea(t.id);
            await eliminarEventoCalendario(t.calendarEventId ?? null);
            await cargar();
          }
          catch (e: any) { Alert.alert('Error', e.message); }
        },
      },
    ]);
  };

  const completarRapido = async (t: Tarea) => {
    try {
      await actualizarTarea(t.id, {
        titulo: t.titulo, descripcion: t.descripcion, fechaProgramada: t.fechaProgramada,
        clienteId: t.cliente?.id ?? null, calendarEventId: t.calendarEventId,
        presupuestoId: t.presupuestoId ?? null,
        estado: t.estado === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA',
      });
      await cargar();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const tareasFiltradas = filtroEstado ? tareas.filter((t) => t.estado === filtroEstado) : tareas;

  return (
    <View style={styles.contenedor}>
      <View style={styles.cabecera}>
        <Text style={styles.tituloPantalla}>Tareas</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <FilterChip label="Todas" selected={!filtroEstado} onPress={() => setFiltroEstado(null)} />
          {ESTADOS.map((e) => (
            <FilterChip key={e.valor} label={e.etiqueta} selected={filtroEstado === e.valor}
              onPress={() => setFiltroEstado(filtroEstado === e.valor ? null : e.valor)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={tareasFiltradas}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 90, gap: 10 }}
        ListEmptyComponent={<Text style={styles.vacio}>No hay tareas. Tocá + para crear la primera.</Text>}
        renderItem={({ item }) => {
          const completada = item.estado === 'COMPLETADA';
          return (
            <Pressable style={styles.tarjeta} onPress={() => abrirEdicion(item)} onLongPress={() => confirmarEliminar(item)}>
              <Pressable
                style={[styles.toggle, completada ? styles.toggleActivo : styles.toggleInactivo]}
                onPress={() => completarRapido(item)} hitSlop={8}
              >
                {completada && <CheckIcon size={16} color={colors.textOnPrimary} />}
              </Pressable>
              <View style={{ flex: 1 }}>
                <View style={styles.filaTitulo}>
                  <Text style={[styles.titulo, completada && styles.tituloCompletado]}>{item.titulo}</Text>
                  <StatusBadge estado={item.estado} tamano="sm" />
                </View>
                {!!item.descripcion && (
                  <Text style={styles.descripcion} numberOfLines={2}>{item.descripcion}</Text>
                )}
                <View style={styles.fila}>
                  <View style={styles.detalleItem}>
                    <CalendarIcon size={14} color={colors.textSecondary} />
                    <Text style={styles.detalle}>{formatearFecha(item.fechaProgramada)}</Text>
                  </View>
                  {item.cliente && (
                    <View style={styles.detalleItem}>
                      <UserIcon size={14} color={colors.textSecondary} />
                      <Text style={styles.detalle}>{item.cliente.nombre} {item.cliente.apellido}</Text>
                    </View>
                  )}
                  {item.presupuestoTitulo && (
                    <View style={styles.detalleItem}>
                      <DocumentTextIcon size={14} color={colors.textSecondary} />
                      <Text style={styles.detalle} numberOfLines={1}>{item.presupuestoTitulo}</Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      <FAB onPress={abrirNuevo} />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modal}>
          <ModalHeader
            title={editando ? 'Editar tarea' : 'Nueva tarea'}
            onCancel={() => setModalVisible(false)}
            onSave={guardar}
            saveEnabled={!cargando}
          />

          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            <View style={styles.filaImagen}>
              <GaleriaImagenes
                imagenIds={form.imagenIds}
                deshabilitado={!editando}
                urlImagen={(imagenId) => urlImagenTarea(editando!.id, imagenId)}
                onAgregar={async (uri, tipo, nombre) => {
                  const nuevoId = await subirImagenTarea(editando!.id, uri, tipo, nombre);
                  setForm((f) => ({ ...f, imagenIds: [...f.imagenIds, nuevoId] }));
                }}
                onEliminar={async (imagenId) => {
                  await eliminarImagenTarea(editando!.id, imagenId);
                  setForm((f) => ({ ...f, imagenIds: f.imagenIds.filter((id) => id !== imagenId) }));
                }}
              />
            </View>

            <FormField label="Título" required value={form.titulo} placeholder="Ej: Podar seto"
              onChangeText={(v) => setForm({ ...form, titulo: v })} />
            <FormField label="Descripción" value={form.descripcion} placeholder="Detalles, materiales…" multiline
              onChangeText={(v) => setForm({ ...form, descripcion: v })} />

            <Text style={styles.etiqueta}>Estado</Text>
            <View style={styles.filaChips}>
              {ESTADOS.map((e) => (
                <FilterChip key={e.valor} label={e.etiqueta} variant="select"
                  selected={form.estado === e.valor} onPress={() => setForm({ ...form, estado: e.valor })} />
              ))}
            </View>

            <Text style={styles.etiqueta}>Fecha en el calendario</Text>
            <Pressable style={styles.campoFecha} onPress={() => setMostrarCalendario(!mostrarCalendario)}>
              <CalendarIcon size={18} color={colors.textSecondary} />
              <Text style={{ fontSize: 16, color: form.fecha ? colors.textPrimary : colors.textPlaceholder }}>
                {form.fecha ? form.fecha.split('-').reverse().join('/') : 'Elegir fecha (opcional)'}
              </Text>
            </Pressable>
            {mostrarCalendario && (
              <View style={styles.tarjetaCalendario}>
                <Calendar
                  firstDay={1}
                  onDayPress={(d) => { setForm({ ...form, fecha: d.dateString }); setMostrarCalendario(false); }}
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

            <SelectField
              label="Cliente"
              nullable
              nullLabel="Sin cliente"
              seleccionadoId={form.clienteId}
              onSeleccionar={(id) => setForm({ ...form, clienteId: id })}
              opciones={clientes.map((c) => ({ id: c.id, label: `${c.nombre} ${c.apellido}` }))}
            />

            <SelectField
              label="Presupuesto (opcional)"
              nullable
              nullLabel="Sin presupuesto"
              seleccionadoId={form.presupuestoId}
              onSeleccionar={(id) => setForm({ ...form, presupuestoId: id })}
              ayuda="Este presupuesto ya está asociado a este cliente."
              opciones={presupuestos.map((p) => ({
                id: p.id, label: p.titulo, resaltado: !!form.clienteId && p.clienteId === form.clienteId,
              }))}
            />

            {editando && (
              <Pressable style={styles.botonEliminar} onPress={() => { setModalVisible(false); confirmarEliminar(editando); }}>
                <Text style={styles.textoEliminar}>Eliminar tarea</Text>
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
  cabecera: { backgroundColor: colors.cream, padding: 16, paddingTop: 20, gap: 12 },
  tituloPantalla: { fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight, color: colors.textPrimary },
  tarjeta: {
    flexDirection: 'row', backgroundColor: colors.surface,
    padding: 14, borderRadius: radius.md, gap: 12, alignItems: 'flex-start', ...shadowCard,
  },
  toggle: {
    width: 28, height: 28, borderRadius: radius.sm, marginTop: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  toggleActivo: { backgroundColor: colors.status.COMPLETADA.color },
  toggleInactivo: { borderWidth: 2, borderColor: colors.border },
  filaTitulo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  titulo: { fontSize: typography.headline.fontSize, fontWeight: typography.headline.fontWeight, color: colors.textPrimary, flexShrink: 1 },
  tituloCompletado: { textDecorationLine: 'line-through', color: colors.textSecondary },
  descripcion: { fontSize: typography.body.fontSize, color: colors.textSecondary, marginTop: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6, flexWrap: 'wrap' },
  detalleItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detalle: { fontSize: typography.callout.fontSize, color: colors.textSecondary },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 60, paddingHorizontal: 30, fontSize: 15 },
  modal: { flex: 1, backgroundColor: colors.bg },
  filaImagen: { alignItems: 'center', marginBottom: 20 },
  etiqueta: { fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4, textTransform: 'uppercase' },
  filaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  campoFecha: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, padding: 13, marginBottom: 10,
  },
  tarjetaCalendario: { backgroundColor: colors.surface, borderRadius: radius.md, marginBottom: 10, ...shadowCard },
  calendarioPicker: { borderRadius: radius.md, overflow: 'hidden' },
  botonQuitarFecha: { justifyContent: 'center', paddingHorizontal: 14 },
  botonEliminar: { marginTop: 16, alignItems: 'center', padding: 14 },
  textoEliminar: { color: colors.error, fontSize: 16, fontWeight: '600' },
});
