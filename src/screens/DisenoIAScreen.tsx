import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Modal, Platform,
  Pressable, StyleSheet, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeftIcon, CameraIcon, PaperAirplaneIcon, PencilSquareIcon, SparklesIcon, TrashIcon, XMarkIcon,
} from 'react-native-heroicons/solid';
import {
  crearSesionDiseno, eliminarSesionDiseno, enviarMensajeDiseno,
  getSesionDiseno, getSesionesDiseno, renombrarSesionDiseno, urlImagenMensajeDiseno,
} from '../api';
import Alert from '../alerta';
import { MensajeDiseno, SesionDiseno } from '../types';
import FAB from '../components/FAB';
import Text from '../components/Text';
import TextInput from '../components/TextInput';
import { colors, radius, shadowCard, typography } from '../theme';

function formatearFecha(fecha?: string): string {
  if (!fecha) return '';
  const d = new Date(fecha);
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function BurbujaMensaje({ mensaje }: { mensaje: MensajeDiseno }) {
  const [errorImagen, setErrorImagen] = useState(false);
  const esUsuario = mensaje.rol === 'USUARIO';
  return (
    <View style={[styles.burbujaFila, esUsuario ? styles.filaUsuario : styles.filaIa]}>
      <View style={[styles.burbuja, esUsuario ? styles.burbujaUsuario : styles.burbujaIa]}>
        {mensaje.tieneImagen && !errorImagen && (
          <Image
            source={{ uri: urlImagenMensajeDiseno(mensaje.id) }}
            style={styles.imagenMensaje}
            onError={() => setErrorImagen(true)}
          />
        )}
        {!!mensaje.texto && (
          <Text style={[styles.textoMensaje, esUsuario && styles.textoMensajeUsuario]}>{mensaje.texto}</Text>
        )}
        {mensaje.rol === 'IA' && !mensaje.texto && !mensaje.tieneImagen && (
          <Text style={styles.textoMensaje}>No se pudo generar la imagen.</Text>
        )}
      </View>
    </View>
  );
}

function ModalRenombrar({
  visible, valorInicial, onCancelar, onConfirmar,
}: { visible: boolean; valorInicial: string; onCancelar: () => void; onConfirmar: (titulo: string) => void }) {
  const [titulo, setTitulo] = useState(valorInicial);

  useEffect(() => {
    if (visible) setTitulo(valorInicial);
  }, [visible, valorInicial]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
      <Pressable style={styles.fondoRenombrar} onPress={onCancelar} />
      <View style={styles.cajaRenombrar}>
        <View style={styles.cabeceraRenombrar}>
          <Text style={styles.tituloRenombrar}>Renombrar conversación</Text>
          <Pressable onPress={onCancelar} hitSlop={8}>
            <XMarkIcon size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        <TextInput
          style={styles.inputRenombrar}
          value={titulo}
          onChangeText={setTitulo}
          placeholder="Nombre de la conversación"
          placeholderTextColor={colors.textPlaceholder}
          autoFocus
        />
        <Pressable
          style={[styles.botonGuardarRenombrar, !titulo.trim() && { opacity: 0.5 }]}
          disabled={!titulo.trim()}
          onPress={() => onConfirmar(titulo.trim())}
        >
          <Text style={styles.textoGuardarRenombrar}>Guardar</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function VistaChat({ sesionId, onVolver }: { sesionId: number; onVolver: () => void }) {
  const [sesion, setSesion] = useState<SesionDiseno | null>(null);
  const [mensajes, setMensajes] = useState<MensajeDiseno[]>([]);
  const [texto, setTexto] = useState('');
  const [imagenPendiente, setImagenPendiente] = useState<{ uri: string; tipo: string; nombre: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [renombrando, setRenombrando] = useState(false);
  const listaRef = useRef<FlatList<MensajeDiseno>>(null);

  const cargar = useCallback(async () => {
    try {
      const detalle = await getSesionDiseno(sesionId);
      setSesion(detalle.sesion);
      setMensajes(detalle.mensajes);
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo cargar la conversación.\n' + e.message);
    }
  }, [sesionId]);

  useEffect(() => { cargar(); }, [cargar]);

  const elegirImagen = async (desdeCamara: boolean) => {
    const permiso = desdeCamara
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permiso.status !== 'granted') {
      Alert.alert('Permiso necesario', desdeCamara
        ? 'Habilitá el acceso a la cámara para tomar una foto.'
        : 'Habilitá el acceso a tus fotos para elegir una imagen.');
      return;
    }
    const resultado = desdeCamara
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (resultado.canceled || resultado.assets.length === 0) return;
    const asset = resultado.assets[0];
    setImagenPendiente({
      uri: asset.uri,
      tipo: asset.mimeType ?? 'image/jpeg',
      nombre: asset.fileName ?? `foto_${Date.now()}.jpg`,
    });
  };

  const abrirOpcionesFoto = () => {
    Alert.alert('Agregar foto', undefined, [
      { text: 'Tomar foto', onPress: () => elegirImagen(true) },
      { text: 'Elegir de la galería', onPress: () => elegirImagen(false) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const enviar = async () => {
    const hayImagenPrevia = mensajes.some((m) => m.tieneImagen);
    if (!imagenPendiente && !hayImagenPrevia) {
      Alert.alert('Falta una foto', 'Subí una foto del espacio para empezar el diseño.');
      return;
    }
    if (!texto.trim()) {
      Alert.alert('Falta la instrucción', 'Escribí qué querés que la IA diseñe o cambie.');
      return;
    }
    setEnviando(true);
    const textoEnviado = texto.trim();
    const imagenEnviada = imagenPendiente;
    setTexto('');
    setImagenPendiente(null);
    try {
      await enviarMensajeDiseno(sesionId, textoEnviado, imagenEnviada);
      await cargar();
      requestAnimationFrame(() => listaRef.current?.scrollToEnd({ animated: true }));
    } catch (e: any) {
      Alert.alert('Error', e.message);
      setTexto(textoEnviado);
      setImagenPendiente(imagenEnviada);
    } finally {
      setEnviando(false);
    }
  };

  const renombrar = async (nuevoTitulo: string) => {
    try {
      const actualizada = await renombrarSesionDiseno(sesionId, nuevoTitulo);
      setSesion(actualizada);
      setRenombrando(false);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
      <View style={styles.cabeceraChat}>
        <Pressable onPress={onVolver} hitSlop={8}>
          <ArrowLeftIcon size={22} color={colors.textPrimary} />
        </Pressable>
        <Pressable style={styles.tituloChatBoton} onPress={() => setRenombrando(true)}>
          <Text style={styles.tituloChat} numberOfLines={1}>{sesion?.titulo || 'Diseño IA'}</Text>
          <PencilSquareIcon size={15} color={colors.textSecondary} />
        </Pressable>
        <View style={{ width: 22 }} />
      </View>

      <ModalRenombrar
        visible={renombrando}
        valorInicial={sesion?.titulo ?? ''}
        onCancelar={() => setRenombrando(false)}
        onConfirmar={renombrar}
      />

      <FlatList
        ref={listaRef}
        data={mensajes}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => <BurbujaMensaje mensaje={item} />}
        ListEmptyComponent={
          <Text style={styles.vacio}>Sacá o elegí una foto del espacio y contale a la IA qué querés diseñar.</Text>
        }
        onContentSizeChange={() => listaRef.current?.scrollToEnd({ animated: false })}
      />

      {imagenPendiente && (
        <View style={styles.previaImagen}>
          <Image source={{ uri: imagenPendiente.uri }} style={styles.previaMiniatura} />
          <Text style={styles.previaTexto}>Foto lista para enviar</Text>
          <Pressable onPress={() => setImagenPendiente(null)} hitSlop={8}>
            <Text style={styles.previaQuitar}>Quitar</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.barraInferior}>
        <Pressable style={styles.botonFoto} onPress={abrirOpcionesFoto} disabled={enviando}>
          <CameraIcon size={22} color={colors.textSecondary} />
        </Pressable>
        <TextInput
          style={styles.inputTexto}
          value={texto}
          onChangeText={setTexto}
          placeholder="Ej: agregá un cantero con lavandas acá"
          placeholderTextColor={colors.textPlaceholder}
          multiline
          editable={!enviando}
        />
        <Pressable style={[styles.botonEnviar, enviando && { opacity: 0.6 }]} onPress={enviar} disabled={enviando}>
          {enviando ? <ActivityIndicator color={colors.textOnPrimary} /> : <PaperAirplaneIcon size={18} color={colors.textOnPrimary} />}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function DisenoIAScreen() {
  const [sesiones, setSesiones] = useState<SesionDiseno[]>([]);
  const [sesionActivaId, setSesionActivaId] = useState<number | null>(null);
  const [renombrando, setRenombrando] = useState<SesionDiseno | null>(null);

  const cargarSesiones = useCallback(async () => {
    try {
      setSesiones(await getSesionesDiseno());
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.\n' + e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    if (sesionActivaId === null) cargarSesiones();
  }, [cargarSesiones, sesionActivaId]));

  const nuevaSesion = async () => {
    try {
      const sesion = await crearSesionDiseno({ titulo: 'Diseño sin título' });
      setSesiones((s) => [sesion, ...s]);
      setSesionActivaId(sesion.id);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const confirmarEliminar = (sesion: SesionDiseno) => {
    Alert.alert('Eliminar conversación', `¿Eliminar "${sesion.titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try {
            await eliminarSesionDiseno(sesion.id);
            await cargarSesiones();
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const renombrarDesdeLista = async (nuevoTitulo: string) => {
    if (!renombrando) return;
    try {
      const actualizada = await renombrarSesionDiseno(renombrando.id, nuevoTitulo);
      setSesiones((s) => s.map((x) => (x.id === actualizada.id ? actualizada : x)));
      setRenombrando(null);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  if (sesionActivaId !== null) {
    return (
      <View style={styles.contenedor}>
        <VistaChat sesionId={sesionActivaId} onVolver={() => { setSesionActivaId(null); cargarSesiones(); }} />
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.cabecera}>
        <Text style={styles.tituloPantalla}>Diseño IA</Text>
        <Text style={styles.subtitulo}>Rediseñá espacios a partir de una foto</Text>
      </View>

      <FlatList
        data={sesiones}
        keyExtractor={(s) => String(s.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 90, gap: 10 }}
        ListEmptyComponent={<Text style={styles.vacio}>Todavía no hay conversaciones. Tocá + para empezar un diseño nuevo.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.tarjeta} onPress={() => setSesionActivaId(item.id)} onLongPress={() => confirmarEliminar(item)}>
            <View style={styles.iconoTarjeta}>
              <SparklesIcon size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nombreSesion} numberOfLines={1}>{item.titulo || 'Diseño sin título'}</Text>
              {!!item.clienteNombre && (
                <Text style={styles.clienteSesion}>{item.clienteNombre} {item.clienteApellido}</Text>
              )}
              <Text style={styles.fechaSesion}>{formatearFecha(item.fechaCreacion)}</Text>
            </View>
            <Pressable onPress={() => setRenombrando(item)} hitSlop={8}>
              <PencilSquareIcon size={18} color={colors.textPlaceholder} />
            </Pressable>
            <Pressable onPress={() => confirmarEliminar(item)} hitSlop={8}>
              <TrashIcon size={18} color={colors.textPlaceholder} />
            </Pressable>
          </Pressable>
        )}
      />

      <FAB onPress={nuevaSesion} />

      <ModalRenombrar
        visible={!!renombrando}
        valorInicial={renombrando?.titulo ?? ''}
        onCancelar={() => setRenombrando(null)}
        onConfirmar={renombrarDesdeLista}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.bg },
  cabecera: { backgroundColor: colors.cream, padding: 16, paddingTop: 20, gap: 4 },
  tituloPantalla: { fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight, color: colors.textPrimary },
  subtitulo: { fontSize: typography.body.fontSize, color: colors.textSecondary },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 60, paddingHorizontal: 30, fontSize: 15 },

  tarjeta: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    padding: 14, borderRadius: radius.md, gap: 12, ...shadowCard,
  },
  iconoTarjeta: {
    width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.primaryTint,
    alignItems: 'center', justifyContent: 'center',
  },
  nombreSesion: { fontSize: typography.headline.fontSize, fontWeight: typography.headline.fontWeight, color: colors.textPrimary },
  clienteSesion: { fontSize: typography.callout.fontSize, color: colors.textSecondary, marginTop: 2 },
  fechaSesion: { fontSize: typography.caption.fontSize, color: colors.textPlaceholder, marginTop: 2 },

  cabeceraChat: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    height: 52, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  tituloChatBoton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  tituloChat: { fontSize: typography.headline.fontSize, fontWeight: '600', color: colors.textPrimary, flexShrink: 1 },

  burbujaFila: { flexDirection: 'row' },
  filaUsuario: { justifyContent: 'flex-end' },
  filaIa: { justifyContent: 'flex-start' },
  burbuja: { maxWidth: '78%', borderRadius: radius.md, padding: 10, gap: 6 },
  burbujaUsuario: { backgroundColor: colors.primary },
  burbujaIa: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  imagenMensaje: { width: 220, height: 220, borderRadius: radius.sm, backgroundColor: colors.border },
  textoMensaje: { fontSize: typography.body.fontSize, color: colors.textPrimary },
  textoMensajeUsuario: { color: colors.textOnPrimary },

  previaImagen: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8,
    backgroundColor: colors.primaryTint, borderTopWidth: 1, borderTopColor: colors.border,
  },
  previaMiniatura: { width: 36, height: 36, borderRadius: radius.sm },
  previaTexto: { flex: 1, fontSize: typography.callout.fontSize, color: colors.textSecondary },
  previaQuitar: { fontSize: typography.callout.fontSize, color: colors.error, fontWeight: '600' },

  barraInferior: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10,
    borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface,
  },
  botonFoto: {
    width: 42, height: 42, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg,
  },
  inputTexto: {
    flex: 1, minWidth: 0, maxHeight: 100, backgroundColor: colors.bg, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: typography.body.fontSize, color: colors.textPrimary,
  },
  botonEnviar: {
    width: 42, height: 42, borderRadius: radius.sm, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },

  fondoRenombrar: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  cajaRenombrar: {
    position: 'absolute', left: 24, right: 24, top: '35%', backgroundColor: colors.surface,
    borderRadius: radius.md, padding: 16, ...shadowCard,
  },
  cabeceraRenombrar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  tituloRenombrar: { fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.textPrimary },
  inputRenombrar: {
    backgroundColor: colors.bg, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    padding: 13, fontSize: typography.body.fontSize, color: colors.textPrimary, marginBottom: 14,
  },
  botonGuardarRenombrar: {
    backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center',
  },
  textoGuardarRenombrar: { color: colors.textOnPrimary, fontWeight: '700', fontSize: typography.body.fontSize },
});
