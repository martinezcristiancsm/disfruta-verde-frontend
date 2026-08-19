import React from 'react';
import { KeyboardTypeOptions, StyleSheet, View } from 'react-native';
import { colors, radius, typography } from '../theme';
import Text from './Text';
import TextInput from './TextInput';

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  multiline?: boolean;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

export default function FormField({
  label, value, onChangeText, placeholder, required, multiline, error, keyboardType, autoCapitalize,
}: Props) {
  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>
        {label}
        {required && <Text style={{ color: colors.error }}> *</Text>}
      </Text>
      <TextInput
        style={[styles.campo, multiline && styles.campoMultilinea, !!error && { borderColor: colors.error }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textPlaceholder}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { marginBottom: 14 },
  etiqueta: { fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  campo: {
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    padding: 13, fontSize: typography.body.fontSize, color: colors.textPrimary,
  },
  campoMultilinea: { height: 90 },
  error: { marginTop: 4, fontSize: typography.caption.fontSize, color: colors.error },
});
