import React, { useCallback, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { actualizarItem, crearItem, eliminarItem, getItems } from '../api';
import Alert from '../alerta';
import { Item, TIPOS_ITEM, TipoItem, UNIDADES, UnidadItem } from '../types';
import SearchBar from '../components/SearchBar';
import FAB from '../components/FAB';
import FilterChip from '../components/FilterChip';
import ModalHeader from '../components/ModalHeader';
import FormField from '../components/FormField';
import CampoMoneda from '../components/CampoMoneda';
import Text from '../components/Text';
import { colors, radius, shadowCard, typography } from '../theme';

const formVacio = { nombre: '', descripcion: '', precio: 0, unidad: 'UNIDAD' as UnidadItem, tipo: 'SERVICIO' as TipoItem };

export function formatearPrecio(valor: number): string {
  return valor.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}

export default function ItemsScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState<Item | null>(null);
  const [form, setForm] = useState(formVacio);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async (filtro?: string) => {
    try {
      setItems(await getItems(filtro));
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.\n' + e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const abrirNuevo = () => {
    setEditando(null);
    setForm(formVacio);
    setModalVisible(true);
  };

  const abrirEdicion = (i: Item) => {
    setEditando(i);
    setForm({
      nombre: i.nombre, descripcion: i.descripcion ?? '',
      precio: i.precio, unidad: i.unidad, tipo: i.tipo,
    });
    setModalVisible(true);
  };

  const guardar = async () => {
    if (!form.nombre.trim()) {
      Alert.alert('Faltan datos', 'El nombre es obligatorio.');
      return;
    }
    if (!form.precio || form.precio <= 0) {
      Alert.alert('Precio inválido', 'Ingresá un precio mayor a cero.');
      return;
    }
    setCargando(true);
    try {
      const datos = {
        nombre: form.nombre, descripcion: form.descripcion || null,
        precio: form.precio, unidad: form.unidad, tipo: form.tipo,
      };
      if (editando) await actualizarItem(editando.id, datos);
      else await crearItem(datos);
      setModalVisible(false);
      await cargar(busqueda || undefined);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setCargando(false);
    }
  };

  const confirmarEliminar = (i: Item) => {
    Alert.alert('Eliminar item', `¿Eliminar "${i.nombre}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try {
            await eliminarItem(i.id);
            await cargar(busqueda || undefined);
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.contenedor}>
      <View style={styles.cabecera}>
        <Text style={styles.tituloPantalla}>Items</Text>
        <SearchBar value={busqueda} onChangeText={(t) => { setBusqueda(t); cargar(t || undefined); }} placeholder="Buscar items" />
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 90, gap: 10 }}
        ListEmptyComponent={<Text style={styles.vacio}>No hay items todavía. Tocá + para agregar el primero.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.tarjeta} onPress={() => abrirEdicion(item)} onLongPress={() => confirmarEliminar(item)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nombre}>{item.nombre}</Text>
              <Text style={styles.tipoTexto}>{TIPOS_ITEM.find((t) => t.valor === item.tipo)?.etiqueta}</Text>
              {!!item.descripcion && <Text style={styles.detalle} numberOfLines={1}>{item.descripcion}</Text>}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.precio}>{formatearPrecio(item.precio)}</Text>
              <Text style={styles.unidad}>por {UNIDADES.find((u) => u.valor === item.unidad)?.etiqueta}</Text>
            </View>
          </Pressable>
        )}
      />

      <FAB onPress={abrirNuevo} />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modal}>
          <ModalHeader
            title={editando ? 'Editar item' : 'Nuevo item'}
            onCancel={() => setModalVisible(false)}
            onSave={guardar}
            saveEnabled={!cargando}
          />

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
            <FormField label="Nombre" required value={form.nombre} placeholder="Ej: Hora de trabajo"
              onChangeText={(v) => setForm({ ...form, nombre: v })} />
            <FormField label="Descripción" value={form.descripcion} placeholder="Detalles (opcional)" multiline
              onChangeText={(v) => setForm({ ...form, descripcion: v })} />
            <CampoMoneda label="Precio *" valor={form.precio}
              onCambiarValor={(v) => setForm({ ...form, precio: v })} />

            <Text style={styles.etiqueta}>Tipo</Text>
            <View style={styles.filaChips}>
              {TIPOS_ITEM.map((t) => (
                <FilterChip key={t.valor} label={t.etiqueta} variant="select"
                  selected={form.tipo === t.valor} onPress={() => setForm({ ...form, tipo: t.valor })} />
              ))}
            </View>

            <Text style={styles.etiqueta}>Unidad de medida</Text>
            <View style={styles.filaChips}>
              {UNIDADES.map((u) => (
                <FilterChip key={u.valor} label={u.etiqueta} variant="select"
                  selected={form.unidad === u.valor} onPress={() => setForm({ ...form, unidad: u.valor })} />
              ))}
            </View>

            {editando && (
              <Pressable style={styles.botonEliminar} onPress={() => { setModalVisible(false); confirmarEliminar(editando); }}>
                <Text style={styles.textoEliminar}>Eliminar item</Text>
              </Pressable>
            )}
            <View style={{ height: 30 }} />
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
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    padding: 14, borderRadius: radius.md, gap: 12, ...shadowCard,
  },
  nombre: { fontSize: typography.headline.fontSize, fontWeight: typography.headline.fontWeight, color: colors.textPrimary },
  tipoTexto: { fontSize: typography.caption.fontSize, color: colors.secondary, fontWeight: '700', marginTop: 2 },
  detalle: { fontSize: typography.body.fontSize, color: colors.textSecondary, marginTop: 2 },
  precio: { fontSize: typography.body.fontSize, fontWeight: '700', color: colors.primary },
  unidad: { fontSize: typography.caption.fontSize, color: colors.textSecondary, marginTop: 2 },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 60, paddingHorizontal: 30, fontSize: 15 },
  etiqueta: { fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4, textTransform: 'uppercase' },
  filaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  modal: { flex: 1, backgroundColor: colors.bg },
  botonEliminar: { marginTop: 20, alignItems: 'center', padding: 14 },
  textoEliminar: { color: colors.error, fontSize: 16, fontWeight: '600' },
});
