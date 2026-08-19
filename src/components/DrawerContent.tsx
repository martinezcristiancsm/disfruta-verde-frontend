import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import { DocumentTextIcon, HomeIcon, SparklesIcon, TagIcon, XMarkIcon } from 'react-native-heroicons/solid';
import Text from './Text';
import { colors, radius, typography } from '../theme';

const OPCIONES = [
  { name: 'Tabs', label: 'Inicio', icon: HomeIcon },
  { name: 'Presupuestos', label: 'Presupuestos', icon: DocumentTextIcon },
  { name: 'Items', label: 'Items', icon: TagIcon },
];

export default function DrawerContent({ navigation }: DrawerContentComponentProps) {
  return (
    <View style={styles.contenedor}>
      <View style={styles.cabecera}>
        <View style={styles.logo}>
          <SparklesIcon size={18} color={colors.primary} />
          <Text style={styles.marca}>Disfruta Verde</Text>
        </View>
        <Pressable onPress={() => navigation.closeDrawer()} hitSlop={8}>
          <XMarkIcon size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <Text style={styles.seccion}>Más</Text>
      {OPCIONES.map((op) => (
        <Pressable
          key={op.name}
          style={styles.item}
          onPress={() => navigation.navigate(op.name)}
        >
          <View style={styles.iconoItem}>
            <op.icon size={19} color={colors.primary} />
          </View>
          <Text style={styles.itemTexto}>{op.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.bg, paddingTop: 60, paddingHorizontal: 16 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  marca: { fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.textPrimary },
  seccion: {
    fontSize: typography.caption.fontSize, fontWeight: '700', color: colors.textPlaceholder,
    textTransform: 'uppercase', marginBottom: 10, letterSpacing: 0.5,
  },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, padding: 14, marginBottom: 10,
  },
  iconoItem: {
    width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.primaryTint,
    alignItems: 'center', justifyContent: 'center',
  },
  itemTexto: { fontSize: typography.body.fontSize, fontWeight: '600', color: colors.textPrimary },
});
