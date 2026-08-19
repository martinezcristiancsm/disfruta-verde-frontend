import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { Bars3Icon } from 'react-native-heroicons/solid';
import { navigationRef } from '../navigationRef';
import { colors, radius, shadowCard } from '../theme';

/**
 * Barra angosta con el botón que abre el menú lateral (Presupuestos, Items).
 * Se renderiza como header real de cada pantalla del Drawer (no flotando encima del
 * contenido), así empuja hacia abajo la cabecera propia de cada pantalla en vez de taparla.
 */
export default function MenuButton() {
  const insets = useSafeAreaInsets();

  const abrir = () => {
    if (navigationRef.isReady()) {
      navigationRef.dispatch(DrawerActions.openDrawer());
    }
  };

  return (
    <View style={[styles.barra, { paddingTop: insets.top, height: insets.top + 60 }]}>
      <Pressable style={styles.boton} onPress={abrir} hitSlop={8}>
        <Bars3Icon size={20} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    backgroundColor: colors.bg, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 12,
  },
  boton: {
    width: 38, height: 38, borderRadius: radius.sm, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center', ...shadowCard,
  },
});
