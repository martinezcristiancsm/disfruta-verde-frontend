import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, radius, typography } from '../theme';
import { IconComponent } from './icon';
import Text from './Text';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconComponent;
  /** "filter": chip neutro para filtrar listas. "select": chip con tinte de marca para selección en formularios. */
  variant?: 'filter' | 'select';
  /** Marca el chip con un borde distinto para señalar que se relaciona con el contexto actual (ej: mismo cliente), sin afectar si está seleccionado o no. */
  resaltado?: boolean;
}

export default function FilterChip({ label, selected, onPress, icon: Icon, variant = 'filter', resaltado }: Props) {
  const tintedSelect = variant === 'select';
  const fondo = selected ? (tintedSelect ? colors.primaryTint : colors.primary) : colors.surface;
  const texto = selected ? (tintedSelect ? colors.primary : colors.textOnPrimary) : colors.textPrimary;
  const borde = resaltado ? colors.secondary : (selected ? 'transparent' : colors.border);
  return (
    <Pressable
      style={[styles.chip, { backgroundColor: fondo, borderColor: borde }]}
      onPress={onPress}
    >
      {Icon && <Icon size={15} color={texto} />}
      <Text style={[styles.texto, { color: texto, fontWeight: selected ? '700' : '600' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, height: 38,
    paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1,
  },
  texto: { fontSize: typography.body.fontSize },
});
