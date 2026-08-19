import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MagnifyingGlassIcon, XCircleIcon } from 'react-native-heroicons/solid';
import { colors, radius, typography } from '../theme';
import TextInput from './TextInput';

interface Props {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}

export default function SearchBar({ value, onChangeText, placeholder = 'Buscar' }: Props) {
  return (
    <View style={styles.contenedor}>
      <MagnifyingGlassIcon size={17} color={colors.textSecondary} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        autoCorrect={false}
      />
      {!!value && (
        <Pressable onPress={() => onChangeText('')} hitSlop={8}>
          <XCircleIcon size={17} color={colors.textPlaceholder} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row', alignItems: 'center', gap: 8, height: 44,
    paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
  },
  input: { flex: 1, fontSize: typography.body.fontSize, color: colors.textPrimary },
});
