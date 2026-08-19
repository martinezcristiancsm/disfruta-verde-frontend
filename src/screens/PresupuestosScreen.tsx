import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { PaperAirplaneIcon, PlusIcon, UserIcon, XCircleIcon } from 'react-native-heroicons/solid';
import {
  crearItem, crearPresupuesto, actualizarPresupuesto, eliminarPresupuesto,
  getClientes, getItems, getPresupuesto, getPresupuestos,
} from '../api';
import Alert from '../alerta';
import { Cliente, Item, LineaPresupuestoRequest, Presupuesto, TIPOS_ITEM, TipoItem, UNIDADES, UnidadItem } from '../types';
import { compartirPresupuestoPdf } from '../presupuestoPdf';
import { parseNumeroAr, redondear2, redondear6 } from '../numero';
import { formatearPrecio } from './ItemsScreen';
import FilterChip from '../components/FilterChip';
import SelectField from '../components/SelectField';
import SearchBar from '../components/SearchBar';
import FAB from '../components/FAB';
import ModalHeader from '../components/ModalHeader';
import FormField from '../components/FormField';
import CampoMoneda from '../components/CampoMoneda';
import Text from '../components/Text';
import TextInput from '../components/TextInput';
import { colors, radius, shadowCard, typography } from '../theme';

interface LineaLocal {
  key: string;
  itemId: number | null;
  nombre: string;
  descripcion: string | null;
  precioUnitario: number;
  unidad: UnidadItem | null;
  cantidad: number;
}

interface FormPresupuesto {
  titulo: string;
  clienteId: number | null;
  notas: string;
  lineas: LineaLocal[];
}

const formVacio: FormPresupuesto = { titulo: '', clienteId: null, notas: '', lineas: [] };

function nuevaKey(): string {
  return `${Date.now()}-${Math.random()}`;
}

interface LineaFormItemProps {
  linea: LineaLocal;
  onCambiarCantidad: (cantidad: number) => void;
  onQuitar: () => void;
}

/**
 * Fila editable de una línea del presupuesto. "Cant." es texto libre (no siempre es dinero:
 * puede ser horas, m2, unidades) parseado con parseNumeroAr, que mantiene un buffer de texto
 * local para no reformatearse mientras se está escribiendo un decimal. "Total" sí es dinero,
 * así que usa CampoMoneda (solo dígitos, sin ambigüedad de coma/punto posible) y se recalcula
 * la cantidad con 6 decimales de precisión interna para que el total reconstruido (precio ×
 * cantidad) coincida exacto con lo tipeado.
 */
function LineaFormItem({ linea, onCambiarCantidad, onQuitar }: LineaFormItemProps) {
  const [textoCantidad, setTextoCantidad] = useState(String(redondear2(linea.cantidad)));

  const handleCantidad = (v: string) => {
    setTextoCantidad(v);
    const cantidad = parseNumeroAr(v);
    if (!Number.isNaN(cantidad)) {
      onCambiarCantidad(cantidad);
    }
  };

  const handleTotal = (total: number) => {
    if (linea.precioUnitario !== 0) {
      // Se guarda con más precisión interna (para que el total reconstruido sea exacto), pero
      // se MUESTRA redondeada a 2 decimales para no llenar el campo de números raros.
      const cantidad = redondear6(total / linea.precioUnitario);
      onCambiarCantidad(cantidad);
      setTextoCantidad(String(redondear2(cantidad)));
    }
  };

  return (
    <View style={styles.lineaTarjeta}>
      <View style={{ flex: 1 }}>
        <Text style={styles.lineaNombre}>{linea.nombre}</Text>
        <Text style={styles.lineaPrecio}>
          {formatearPrecio(linea.precioUnitario)}
          {linea.unidad ? ` por ${UNIDADES.find((u) => u.valor === linea.unidad)?.etiqueta}` : ' c/u'}
        </Text>
      </View>
      <TextInput style={styles.inputCantidad} value={textoCantidad} keyboardType="decimal-pad" onChangeText={handleCantidad} />
      <CampoMoneda compacto valor={redondear2(linea.precioUnitario * linea.cantidad)} onCambiarValor={handleTotal} />
      <Pressable onPress={onQuitar} hitSlop={8}>
        <XCircleIcon size={20} color={colors.textPlaceholder} />
      </Pressable>
    </View>
  );
}

export default function PresupuestosScreen() {
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [busquedaItem, setBusquedaItem] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalLineaVisible, setModalLineaVisible] = useState(false);
  const [modoLinea, setModoLinea] = useState<'catalogo' | 'manual'>('catalogo');
  const [lineaManual, setLineaManual] = useState({
    nombre: '', descripcion: '', precio: 0, cantidad: '1',
    tipo: 'SERVICIO' as TipoItem, unidad: 'UNIDAD' as UnidadItem,
  });
  const [guardandoLineaManual, setGuardandoLineaManual] = useState(false);
  const [editando, setEditando] = useState<Presupuesto | null>(null);
  const [form, setForm] = useState<FormPresupuesto>(formVacio);
  const [cargando, setCargando] = useState(false);
  const [compartiendoId, setCompartiendoId] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [ps, cs, is] = await Promise.all([getPresupuestos(), getClientes(), getItems()]);
      setPresupuestos(ps);
      setClientes(cs);
      setItems(is);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.\n' + e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const total = redondear2(form.lineas.reduce((acc, l) => acc + redondear2(l.precioUnitario * l.cantidad), 0));

  const abrirNuevo = () => {
    setEditando(null);
    setForm(formVacio);
    setModalVisible(true);
  };

  const abrirEdicion = async (p: Presupuesto) => {
    setEditando(p);
    setForm({ titulo: p.titulo, clienteId: p.clienteId ?? null, notas: p.notas ?? '', lineas: [] });
    setModalVisible(true);
    try {
      const detalle = await getPresupuesto(p.id);
      setForm({
        titulo: detalle.presupuesto.titulo,
        clienteId: detalle.presupuesto.clienteId ?? null,
        notas: detalle.presupuesto.notas ?? '',
        lineas: detalle.lineas.map((l) => ({
          key: nuevaKey(), itemId: l.itemId ?? null, nombre: l.nombre,
          descripcion: l.descripcion ?? null, precioUnitario: l.precioUnitario,
          unidad: l.unidad ?? null, cantidad: l.cantidad,
        })),
      });
    } catch (e: any) {
      Alert.alert('Error', 'No se pudieron cargar los items.\n' + e.message);
    }
  };

  const guardar = async () => {
    if (!form.titulo.trim()) {
      Alert.alert('Faltan datos', 'El título es obligatorio.');
      return;
    }
    if (form.lineas.length === 0) {
      Alert.alert('Faltan datos', 'Agregá al menos un item al presupuesto.');
      return;
    }
    setCargando(true);
    try {
      const lineas: LineaPresupuestoRequest[] = form.lineas.map((l) => ({
        itemId: l.itemId, nombre: l.nombre, descripcion: l.descripcion,
        precioUnitario: l.precioUnitario, unidad: l.unidad, cantidad: l.cantidad,
      }));
      const datos = { titulo: form.titulo, clienteId: form.clienteId, notas: form.notas || null, lineas };
      if (editando) await actualizarPresupuesto(editando.id, datos);
      else await crearPresupuesto(datos);
      setModalVisible(false);
      await cargar();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setCargando(false);
    }
  };

  const confirmarEliminar = (p: Presupuesto) => {
    Alert.alert('Eliminar presupuesto', `¿Eliminar "${p.titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try {
            await eliminarPresupuesto(p.id);
            await cargar();
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const compartir = async (p: Presupuesto) => {
    setCompartiendoId(p.id);
    try {
      const detalle = await getPresupuesto(p.id);
      await compartirPresupuestoPdf(detalle);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo generar el PDF.\n' + e.message);
    } finally {
      setCompartiendoId(null);
    }
  };

  const abrirAgregarLinea = () => {
    setModoLinea('catalogo');
    setBusquedaItem('');
    setLineaManual({ nombre: '', descripcion: '', precio: 0, cantidad: '1', tipo: 'SERVICIO', unidad: 'UNIDAD' });
    setModalLineaVisible(true);
  };

  const agregarLineaDesdeItem = (item: Item) => {
    setForm((f) => ({
      ...f,
      lineas: [...f.lineas, {
        key: nuevaKey(), itemId: item.id, nombre: item.nombre,
        descripcion: item.descripcion ?? null, precioUnitario: item.precio,
        unidad: item.unidad, cantidad: 1,
      }],
    }));
    setModalLineaVisible(false);
  };

  /**
   * El item cargado en "Manual" se crea de una en el catálogo (igual que desde la pantalla
   * Items) para que quede guardado y disponible la próxima vez, en vez de perderse como una
   * línea suelta que el cliente tendría que volver a tipear si quiere reusarlo.
   */
  const agregarLineaManual = async () => {
    const cantidad = parseNumeroAr(lineaManual.cantidad);
    if (!lineaManual.nombre.trim()) {
      Alert.alert('Faltan datos', 'El nombre del item es obligatorio.');
      return;
    }
    if (!lineaManual.precio || lineaManual.precio <= 0 || Number.isNaN(cantidad) || cantidad <= 0) {
      Alert.alert('Datos inválidos', 'Revisá el precio y la cantidad.');
      return;
    }
    setGuardandoLineaManual(true);
    try {
      const item = await crearItem({
        nombre: lineaManual.nombre, descripcion: lineaManual.descripcion || null,
        precio: lineaManual.precio, unidad: lineaManual.unidad, tipo: lineaManual.tipo,
      });
      setItems((prev) => [...prev, item]);
      setForm((f) => ({
        ...f,
        lineas: [...f.lineas, {
          key: nuevaKey(), itemId: item.id, nombre: item.nombre,
          descripcion: item.descripcion ?? null, precioUnitario: item.precio,
          unidad: item.unidad, cantidad,
        }],
      }));
      setModalLineaVisible(false);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo guardar el item.\n' + e.message);
    } finally {
      setGuardandoLineaManual(false);
    }
  };

  const quitarLinea = (key: string) => {
    setForm((f) => ({ ...f, lineas: f.lineas.filter((l) => l.key !== key) }));
  };

  const actualizarCantidadLinea = (key: string, cantidad: number) => {
    setForm((f) => ({
      ...f,
      lineas: f.lineas.map((l) => (l.key === key ? { ...l, cantidad } : l)),
    }));
  };

  const itemsFiltrados = busquedaItem
    ? items.filter((i) => i.nombre.toLowerCase().includes(busquedaItem.toLowerCase()))
    : items;

  return (
    <View style={styles.contenedor}>
      <View style={styles.cabecera}>
        <Text style={styles.tituloPantalla}>Presupuestos</Text>
      </View>

      <FlatList
        data={presupuestos}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 90, gap: 10 }}
        ListEmptyComponent={<Text style={styles.vacio}>No hay presupuestos todavía. Tocá + para crear el primero.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.tarjeta} onPress={() => abrirEdicion(item)} onLongPress={() => confirmarEliminar(item)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nombre}>{item.titulo}</Text>
              {!!item.clienteNombre && (
                <View style={styles.filaDetalle}>
                  <UserIcon size={13} color={colors.textSecondary} />
                  <Text style={styles.detalle}>{item.clienteNombre} {item.clienteApellido}</Text>
                </View>
              )}
            </View>
            <View style={{ alignItems: 'flex-end', gap: 8 }}>
              <Text style={styles.total}>{formatearPrecio(item.total)}</Text>
              <Pressable style={styles.botonCompartir} onPress={() => compartir(item)} disabled={compartiendoId === item.id} hitSlop={8}>
                {compartiendoId === item.id
                  ? <ActivityIndicator size="small" color={colors.primary} />
                  : <PaperAirplaneIcon size={18} color={colors.primary} />}
              </Pressable>
            </View>
          </Pressable>
        )}
      />

      <FAB onPress={abrirNuevo} />

      {/* Modal principal: armar/editar presupuesto */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modal}>
          <ModalHeader
            title={editando ? 'Editar presupuesto' : 'Nuevo presupuesto'}
            onCancel={() => setModalVisible(false)}
            onSave={guardar}
            saveEnabled={!cargando}
          />

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
            <FormField label="Título" required value={form.titulo} placeholder="Ej: Trabajo de jardín - julio"
              onChangeText={(v) => setForm({ ...form, titulo: v })} />

            <SelectField
              label="Cliente (opcional)"
              nullable
              nullLabel="Sin cliente"
              seleccionadoId={form.clienteId}
              onSeleccionar={(id) => setForm({ ...form, clienteId: id })}
              opciones={clientes.map((c) => ({ id: c.id, label: `${c.nombre} ${c.apellido}` }))}
            />

            <View style={styles.filaLineasCabecera}>
              <Text style={styles.etiqueta}>Items</Text>
              <Pressable style={styles.botonAgregarLinea} onPress={abrirAgregarLinea}>
                <PlusIcon size={16} color={colors.primary} />
                <Text style={styles.botonAgregarLineaTexto}>Agregar item</Text>
              </Pressable>
            </View>

            {form.lineas.length === 0 && (
              <Text style={styles.vacioLineas}>Todavía no agregaste ningún item.</Text>
            )}
            {form.lineas.length > 0 && (
              <View style={styles.filaEncabezadosLinea}>
                <Text style={[styles.encabezadoLinea, { width: 66 }]}>Cant.</Text>
                <Text style={[styles.encabezadoLinea, { width: 104 }]}>Total</Text>
              </View>
            )}
            {form.lineas.map((l) => (
              <LineaFormItem
                key={l.key}
                linea={l}
                onCambiarCantidad={(cantidad) => actualizarCantidadLinea(l.key, cantidad)}
                onQuitar={() => quitarLinea(l.key)}
              />
            ))}

            <View style={styles.filaTotal}>
              <Text style={styles.totalEtiqueta}>Total</Text>
              <Text style={styles.totalValor}>{formatearPrecio(total)}</Text>
            </View>

            <FormField label="Notas" value={form.notas} placeholder="Condiciones, validez, aclaraciones (opcional)" multiline
              onChangeText={(v) => setForm({ ...form, notas: v })} />

            {editando && (
              <Pressable style={styles.botonEliminar} onPress={() => { setModalVisible(false); confirmarEliminar(editando); }}>
                <Text style={styles.textoEliminar}>Eliminar presupuesto</Text>
              </Pressable>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal secundario: agregar item desde catálogo o manual */}
      <Modal visible={modalLineaVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalLineaVisible(false)}>
        <View style={styles.modal}>
          <ModalHeader
            title="Agregar item"
            onCancel={() => setModalLineaVisible(false)}
            onSave={() => setModalLineaVisible(false)}
            saveLabel="Cerrar"
          />
          <View style={styles.filaModo}>
            <Pressable style={[styles.modoChip, modoLinea === 'catalogo' && styles.modoChipActivo]} onPress={() => setModoLinea('catalogo')}>
              <Text style={[styles.modoChipTexto, modoLinea === 'catalogo' && styles.modoChipTextoActivo]}>Del catálogo</Text>
            </Pressable>
            <Pressable style={[styles.modoChip, modoLinea === 'manual' && styles.modoChipActivo]} onPress={() => setModoLinea('manual')}>
              <Text style={[styles.modoChipTexto, modoLinea === 'manual' && styles.modoChipTextoActivo]}>Manual</Text>
            </Pressable>
          </View>

          {modoLinea === 'catalogo' ? (
            <View style={{ flex: 1, padding: 16 }}>
              <SearchBar value={busquedaItem} onChangeText={setBusquedaItem} placeholder="Buscar en el catálogo" />
              <FlatList
                style={{ marginTop: 12 }}
                data={itemsFiltrados}
                keyExtractor={(i) => String(i.id)}
                contentContainerStyle={{ gap: 8, paddingBottom: 30 }}
                ListEmptyComponent={<Text style={styles.vacio}>No hay items en el catálogo. Agregalos desde la pestaña Items.</Text>}
                renderItem={({ item }) => (
                  <Pressable style={styles.tarjeta} onPress={() => agregarLineaDesdeItem(item)}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.nombre}>{item.nombre}</Text>
                      <Text style={styles.detalle}>por {UNIDADES.find((u) => u.valor === item.unidad)?.etiqueta}</Text>
                    </View>
                    <Text style={styles.total}>{formatearPrecio(item.precio)}</Text>
                  </Pressable>
                )}
              />
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.avisoGuardaCatalogo}>
                Este item se guarda en tu catálogo, así la próxima vez lo tenés a mano.
              </Text>
              <FormField label="Nombre" required value={lineaManual.nombre} placeholder="Ej: Traslado de materiales"
                onChangeText={(v) => setLineaManual({ ...lineaManual, nombre: v })} />
              <FormField label="Descripción" value={lineaManual.descripcion} placeholder="Detalles (opcional)" multiline
                onChangeText={(v) => setLineaManual({ ...lineaManual, descripcion: v })} />

              <Text style={styles.etiqueta}>Tipo</Text>
              <View style={styles.filaChips}>
                {TIPOS_ITEM.map((t) => (
                  <FilterChip key={t.valor} label={t.etiqueta} variant="select"
                    selected={lineaManual.tipo === t.valor} onPress={() => setLineaManual({ ...lineaManual, tipo: t.valor })} />
                ))}
              </View>

              <Text style={styles.etiqueta}>Unidad de medida</Text>
              <View style={styles.filaChips}>
                {UNIDADES.map((u) => (
                  <FilterChip key={u.valor} label={u.etiqueta} variant="select"
                    selected={lineaManual.unidad === u.valor} onPress={() => setLineaManual({ ...lineaManual, unidad: u.valor })} />
                ))}
              </View>

              <CampoMoneda label="Precio unitario *" valor={lineaManual.precio}
                onCambiarValor={(v) => setLineaManual({ ...lineaManual, precio: v })} />
              <FormField label="Cantidad" required value={lineaManual.cantidad} placeholder="1" keyboardType="decimal-pad"
                onChangeText={(v) => setLineaManual({ ...lineaManual, cantidad: v })} />
              <Pressable style={styles.botonConfirmarLinea} onPress={agregarLineaManual} disabled={guardandoLineaManual}>
                <Text style={styles.botonConfirmarLineaTexto}>
                  {guardandoLineaManual ? 'Guardando...' : 'Guardar item y agregar'}
                </Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.bg },
  cabecera: { backgroundColor: colors.cream, padding: 16, paddingTop: 20, gap: 12 },
  tituloPantalla: { fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight, color: colors.textPrimary },
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    padding: 14, borderRadius: radius.md, gap: 12, ...shadowCard,
  },
  nombre: { fontSize: typography.headline.fontSize, fontWeight: typography.headline.fontWeight, color: colors.textPrimary },
  filaDetalle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  detalle: { fontSize: typography.body.fontSize, color: colors.textSecondary },
  total: { fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.primary },
  botonCompartir: {
    width: 30, height: 30, borderRadius: radius.sm, backgroundColor: colors.primaryTint,
    alignItems: 'center', justifyContent: 'center',
  },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 60, paddingHorizontal: 30, fontSize: 15 },
  modal: { flex: 1, backgroundColor: colors.bg },
  etiqueta: { fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4, textTransform: 'uppercase' },
  filaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  filaLineasCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  botonAgregarLinea: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  botonAgregarLineaTexto: { color: colors.primary, fontWeight: '700', fontSize: typography.body.fontSize },
  vacioLineas: { color: colors.textPlaceholder, fontSize: typography.body.fontSize, marginBottom: 10, fontStyle: 'italic' },
  filaEncabezadosLinea: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginBottom: 4, paddingRight: 34 },
  encabezadoLinea: {
    textAlign: 'center', fontSize: typography.caption.fontSize,
    color: colors.textSecondary, textTransform: 'uppercase',
  },
  lineaTarjeta: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.md, padding: 12, gap: 10, marginBottom: 8, ...shadowCard,
  },
  lineaNombre: { fontSize: typography.body.fontSize, fontWeight: '600', color: colors.textPrimary },
  lineaPrecio: { fontSize: typography.caption.fontSize, color: colors.textSecondary, marginTop: 2 },
  inputCantidad: {
    width: 66, textAlign: 'center', backgroundColor: colors.bg, borderRadius: radius.sm,
    paddingVertical: 6, paddingHorizontal: 4, fontSize: typography.callout.fontSize, color: colors.textPrimary,
  },
  filaTotal: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, marginTop: 6, marginBottom: 14, borderTopWidth: 1, borderTopColor: colors.border,
  },
  totalEtiqueta: { fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.textPrimary },
  totalValor: { fontSize: typography.title.fontSize, fontWeight: '700', color: colors.primary },
  botonEliminar: { marginTop: 20, alignItems: 'center', padding: 14 },
  textoEliminar: { color: colors.error, fontSize: 16, fontWeight: '600' },
  filaModo: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 0 },
  modoChip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  modoChipActivo: { backgroundColor: colors.primary, borderColor: 'transparent' },
  modoChipTexto: { color: colors.textPrimary, fontWeight: '600' },
  modoChipTextoActivo: { color: colors.textOnPrimary },
  botonConfirmarLinea: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: 8 },
  botonConfirmarLineaTexto: { color: colors.textOnPrimary, fontWeight: '700', fontSize: 16 },
  avisoGuardaCatalogo: {
    fontSize: typography.callout.fontSize, color: colors.textSecondary, fontStyle: 'italic', marginBottom: 14,
  },
});
