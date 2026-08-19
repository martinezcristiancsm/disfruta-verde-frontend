import React, { useCallback, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Contacts from 'expo-contacts/legacy';
import { ChevronRightIcon, EnvelopeIcon, PhoneIcon } from 'react-native-heroicons/solid';
import {
  actualizarCliente, crearCliente, eliminarCliente, eliminarImagenCliente,
  getClientes, listarImagenesCliente, subirImagenCliente, urlImagenCliente,
} from '../api';
import Alert from '../alerta';
import { Cliente } from '../types';
import GaleriaImagenes from '../components/GaleriaImagenes';
import SearchBar from '../components/SearchBar';
import FAB from '../components/FAB';
import ModalHeader from '../components/ModalHeader';
import FormField from '../components/FormField';
import Text from '../components/Text';
import { colors, radius, shadowCard, typography } from '../theme';

const formVacio = {
  nombre: '', apellido: '', telefono: '', email: '', notas: '',
  imagenIds: [] as number[],
};

function ClienteAvatarLista({ cliente }: { cliente: Cliente }) {
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarTexto}>{cliente.nombre[0]}{cliente.apellido[0]}</Text>
    </View>
  );
}

export default function ClientesScreen() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState(formVacio);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async (filtro?: string) => {
    try {
      setClientes(await getClientes(filtro));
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

  const abrirEdicion = async (c: Cliente) => {
    setEditando(c);
    setForm({
      nombre: c.nombre, apellido: c.apellido,
      telefono: c.telefono ?? '', email: c.email ?? '', notas: c.notas ?? '',
      imagenIds: [],
    });
    setModalVisible(true);
    try {
      const imagenIds = await listarImagenesCliente(c.id);
      setForm((f) => ({ ...f, imagenIds }));
    } catch {}
  };

  const ofrecerGuardarContacto = (nombre: string, apellido: string, telefono: string, email: string) => {
    Alert.alert(
      'Guardar en contactos',
      `¿Querés agregar a ${nombre} ${apellido} también en los contactos del teléfono?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Guardar',
          onPress: async () => {
            try {
              const permiso = await Contacts.requestPermissionsAsync();
              if (permiso.status !== 'granted') {
                Alert.alert('Permiso necesario', 'Habilitá el acceso a tus contactos para guardarlo ahí.');
                return;
              }
              await Contacts.presentFormAsync(null, {
                contactType: Contacts.ContactTypes.Person,
                name: `${nombre} ${apellido}`,
                firstName: nombre,
                lastName: apellido,
                phoneNumbers: telefono ? [{ label: 'mobile', number: telefono }] : [],
                emails: email ? [{ label: 'work', email }] : [],
              }, { isNew: true });
            } catch (e: any) {
              Alert.alert('Error', 'No se pudo abrir el formulario de contactos.\n' + e.message);
            }
          },
        },
      ]
    );
  };

  const guardar = async () => {
    if (!form.nombre.trim() || !form.apellido.trim()) {
      Alert.alert('Faltan datos', 'El nombre y el apellido son obligatorios.');
      return;
    }
    setCargando(true);
    try {
      const datos = {
        nombre: form.nombre, apellido: form.apellido,
        telefono: form.telefono, email: form.email, notas: form.notas,
      };
      const eraNuevo = !editando;
      if (editando) await actualizarCliente(editando.id, datos);
      else await crearCliente(datos);

      setModalVisible(false);
      await cargar(busqueda || undefined);

      if (eraNuevo) {
        ofrecerGuardarContacto(form.nombre, form.apellido, form.telefono, form.email);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setCargando(false);
    }
  };

  const confirmarEliminar = (c: Cliente) => {
    Alert.alert('Eliminar cliente', `¿Eliminar a ${c.nombre} ${c.apellido}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try {
            await eliminarCliente(c.id);
            await cargar(busqueda || undefined);
          } catch {
            Alert.alert('No se puede eliminar', 'El cliente tiene tareas asociadas. Eliminá o reasigná sus tareas primero.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.contenedor}>
      <View style={styles.cabecera}>
        <Text style={styles.tituloPantalla}>Clientes</Text>
        <SearchBar value={busqueda} onChangeText={(t) => { setBusqueda(t); cargar(t || undefined); }} placeholder="Buscar clientes" />
      </View>

      <FlatList
        data={clientes}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 90, gap: 10 }}
        ListEmptyComponent={<Text style={styles.vacio}>No hay clientes todavía. Tocá + para agregar el primero.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.tarjeta} onPress={() => abrirEdicion(item)} onLongPress={() => confirmarEliminar(item)}>
            <ClienteAvatarLista cliente={item} />
            <View style={{ flex: 1 }}>
              <Text style={styles.nombre}>{item.nombre} {item.apellido}</Text>
              <View style={styles.filaDetalle}>
                {!!item.telefono && (
                  <View style={styles.detalleItem}>
                    <PhoneIcon size={14} color={colors.textSecondary} />
                    <Text style={styles.detalle}>{item.telefono}</Text>
                  </View>
                )}
                {!!item.email && (
                  <View style={styles.detalleItem}>
                    <EnvelopeIcon size={14} color={colors.textSecondary} />
                    <Text style={styles.detalle} numberOfLines={1}>{item.email}</Text>
                  </View>
                )}
              </View>
            </View>
            <ChevronRightIcon size={18} color={colors.textPlaceholder} />
          </Pressable>
        )}
      />

      <FAB onPress={abrirNuevo} />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modal}>
          <ModalHeader
            title={editando ? 'Editar cliente' : 'Nuevo cliente'}
            onCancel={() => setModalVisible(false)}
            onSave={guardar}
            saveEnabled={!cargando}
          />

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
            <View style={styles.filaImagen}>
              <GaleriaImagenes
                imagenIds={form.imagenIds}
                deshabilitado={!editando}
                urlImagen={(imagenId) => urlImagenCliente(editando!.id, imagenId)}
                onAgregar={async (uri, tipo, nombre) => {
                  const nuevoId = await subirImagenCliente(editando!.id, uri, tipo, nombre);
                  setForm((f) => ({ ...f, imagenIds: [...f.imagenIds, nuevoId] }));
                }}
                onEliminar={async (imagenId) => {
                  await eliminarImagenCliente(editando!.id, imagenId);
                  setForm((f) => ({ ...f, imagenIds: f.imagenIds.filter((id) => id !== imagenId) }));
                }}
              />
            </View>

            <FormField label="Nombre" required value={form.nombre} placeholder="Ej: Marina"
              onChangeText={(v) => setForm({ ...form, nombre: v })} />
            <FormField label="Apellido" required value={form.apellido} placeholder="Ej: Torres"
              onChangeText={(v) => setForm({ ...form, apellido: v })} />
            <FormField label="Teléfono" value={form.telefono} placeholder="+54 9 11 ...." keyboardType="phone-pad"
              onChangeText={(v) => setForm({ ...form, telefono: v })} />
            <FormField label="Email" value={form.email} placeholder="nombre@mail.com" keyboardType="email-address" autoCapitalize="none"
              onChangeText={(v) => setForm({ ...form, email: v })} />
            <FormField label="Notas" value={form.notas} placeholder="Preferencias, accesos, alergias…" multiline
              onChangeText={(v) => setForm({ ...form, notas: v })} />

            {editando && (
              <Pressable style={styles.botonEliminar} onPress={() => { setModalVisible(false); confirmarEliminar(editando); }}>
                <Text style={styles.textoEliminar}>Eliminar cliente</Text>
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
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryTint,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarTexto: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  nombre: { fontSize: typography.headline.fontSize, fontWeight: typography.headline.fontWeight, color: colors.textPrimary },
  filaDetalle: { flexDirection: 'row', gap: 12, marginTop: 3 },
  detalleItem: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  detalle: { fontSize: typography.body.fontSize, color: colors.textSecondary },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 60, paddingHorizontal: 30, fontSize: 15 },
  modal: { flex: 1, backgroundColor: colors.bg },
  filaImagen: { alignItems: 'center', marginBottom: 20 },
  botonEliminar: { marginTop: 20, alignItems: 'center', padding: 14 },
  textoEliminar: { color: colors.error, fontSize: 16, fontWeight: '600' },
});
