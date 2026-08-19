import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, typography } from '../theme';
import Text from './Text';

interface Props {
  title: string;
  onCancel: () => void;
  onSave: () => void;
  saveEnabled?: boolean;
  saveLabel?: string;
}

export default function ModalHeader({ title, onCancel, onSave, saveEnabled = true, saveLabel = 'Guardar' }: Props) {
  return (
    <View style={styles.contenedor}>
      <Pressable onPress={onCancel} hitSlop={8}>
        <Text style={styles.cancelar}>Cancelar</Text>
      </Pressable>
      <Text style={styles.titulo}>{title}</Text>
      <Pressable onPress={onSave} disabled={!saveEnabled} hitSlop={8}>
        <Text style={[styles.guardar, !saveEnabled && { color: colors.textPlaceholder }]}>{saveLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    height: 52, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancelar: { color: colors.textSecondary, fontSize: typography.body.fontSize, padding: 8 },
  titulo: { fontSize: typography.headline.fontSize, fontWeight: '600', color: colors.textPrimary },
  guardar: { color: colors.primary, fontSize: typography.body.fontSize, fontWeight: '700', padding: 8 },
});
