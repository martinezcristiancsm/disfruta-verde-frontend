import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { CameraIcon, XMarkIcon } from 'react-native-heroicons/solid';
import * as ImagePicker from 'expo-image-picker';
import Alert from '../alerta';
import { colors, radius } from '../theme';
import Text from './Text';

const TAMANO = 76;

interface Props {
  imagenIds: number[];
  urlImagen: (imagenId: number) => string;
  onAgregar: (uri: string, tipo: string, nombre: string) => Promise<void>;
  onEliminar: (imagenId: number) => Promise<void>;
  /** true cuando la entidad todavía no fue guardada y por lo tanto no tiene id para asociar fotos. */
  deshabilitado?: boolean;
}

function Miniatura({ uri, onEliminar }: { uri: string; onEliminar: () => void }) {
  const [error, setError] = useState(false);
  const confirmarEliminar = () => {
    Alert.alert('Quitar foto', '¿Quitar esta foto?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: onEliminar },
    ]);
  };
  if (error) return null;
  return (
    <Pressable onLongPress={confirmarEliminar} style={styles.miniaturaContenedor}>
      <Image source={{ uri }} style={styles.miniatura} onError={() => setError(true)} />
      <Pressable onPress={confirmarEliminar} hitSlop={8} style={styles.botonQuitar}>
        <XMarkIcon size={13} color="#fff" />
      </Pressable>
    </Pressable>
  );
}

export default function GaleriaImagenes({ imagenIds, urlImagen, onAgregar, onEliminar, deshabilitado }: Props) {
  const [subiendo, setSubiendo] = useState(false);
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);

  const elegir = async (desdeCamara: boolean) => {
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
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true });
    if (resultado.canceled || resultado.assets.length === 0) return;
    setSubiendo(true);
    try {
      for (const asset of resultado.assets) {
        const nombre = asset.fileName ?? `imagen_${Date.now()}.jpg`;
        const tipo = asset.mimeType ?? 'image/jpeg';
        await onAgregar(asset.uri, tipo, nombre);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubiendo(false);
    }
  };

  const eliminar = async (imagenId: number) => {
    setEliminandoId(imagenId);
    try {
      await onEliminar(imagenId);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setEliminandoId(null);
    }
  };

  const abrirOpciones = () => {
    Alert.alert('Agregar foto', undefined, [
      { text: 'Tomar foto', onPress: () => elegir(true) },
      { text: 'Elegir de la galería', onPress: () => elegir(false) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  if (deshabilitado) {
    return <Text style={styles.aviso}>Guardá primero para poder agregar fotos.</Text>;
  }

  return (
    <View style={styles.fila}>
      {imagenIds.map((id) => (
        eliminandoId === id ? (
          <View key={id} style={[styles.miniaturaContenedor, styles.cargando]}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <Miniatura key={id} uri={urlImagen(id)} onEliminar={() => eliminar(id)} />
        )
      ))}
      <Pressable style={styles.botonAgregar} onPress={abrirOpciones} disabled={subiendo}>
        {subiendo ? <ActivityIndicator color={colors.textSecondary} /> : <CameraIcon size={26} color={colors.textSecondary} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  miniaturaContenedor: { width: TAMANO, height: TAMANO },
  miniatura: { width: TAMANO, height: TAMANO, borderRadius: radius.sm, backgroundColor: colors.border },
  botonQuitar: {
    position: 'absolute', right: -6, top: -6, width: 20, height: 20, borderRadius: 4,
    backgroundColor: colors.error, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.surface,
  },
  cargando: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border, borderRadius: radius.sm },
  botonAgregar: {
    width: TAMANO, height: TAMANO, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface,
  },
  aviso: { fontSize: 13, color: colors.textPlaceholder, fontStyle: 'italic' },
});
