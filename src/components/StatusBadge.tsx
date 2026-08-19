import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EstadoTarea } from '../types';
import { colors, radius, typography } from '../theme';
import Text from './Text';

interface Props {
  estado: EstadoTarea;
  tamano?: 'sm' | 'md';
}

export default function StatusBadge({ estado, tamano = 'md' }: Props) {
  const s = colors.status[estado];
  const compacto = tamano === 'sm';
  return (
    <View style={[styles.contenedor, { backgroundColor: s.tint, paddingVertical: compacto ? 3 : 5, paddingHorizontal: compacto ? 8 : 12 }]}>
      <View style={[styles.punto, { backgroundColor: s.color }]} />
      <Text style={[styles.texto, { color: s.color, fontSize: compacto ? typography.caption.fontSize : typography.callout.fontSize }]}>
        {s.etiqueta}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, alignSelf: 'flex-start' },
  punto: { width: 6, height: 6, borderRadius: 3 },
  texto: { fontWeight: '600' },
});
