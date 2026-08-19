import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  CalendarIcon, ClipboardDocumentCheckIcon, HomeIcon, SparklesIcon, UsersIcon,
} from 'react-native-heroicons/solid';
import {
  CalendarIcon as CalendarOutline, ClipboardDocumentCheckIcon as ClipboardOutline,
  HomeIcon as HomeOutline, UsersIcon as UsersOutline,
} from 'react-native-heroicons/outline';
import Text from './Text';
import { colors, shadowFab } from '../theme';
import { IconComponent } from './icon';

const ICONOS_ACTIVOS: Record<string, IconComponent> = {
  Home: HomeIcon,
  Calendario: CalendarIcon,
  Tareas: ClipboardDocumentCheckIcon,
  Clientes: UsersIcon,
};

const ICONOS_INACTIVOS: Record<string, IconComponent> = {
  Home: HomeOutline,
  Calendario: CalendarOutline,
  Tareas: ClipboardOutline,
  Clientes: UsersOutline,
};

export default function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.contenedor, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const activo = state.index === index;

        if (route.name === 'DisenoIA') {
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!event.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <View key={route.key} style={styles.tab}>
              <Pressable style={styles.botonIa} onPress={onPress}>
                <SparklesIcon size={26} color={colors.textOnPrimary} />
              </Pressable>
            </View>
          );
        }

        const label = (options.title ?? route.name) as string;
        const Icon = activo ? ICONOS_ACTIVOS[route.name] : ICONOS_INACTIVOS[route.name];

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!activo && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable key={route.key} onPress={onPress} style={styles.tab}>
            <Icon size={24} color={activo ? colors.primary : colors.textSecondary} />
            <Text style={[styles.etiqueta, activo && styles.etiquetaActiva]} numberOfLines={1}>{label}</Text>
            {activo && <View style={styles.indicador} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingTop: 2 },
  etiqueta: { fontSize: 11, color: colors.textSecondary, fontWeight: '500' },
  etiquetaActiva: { color: colors.primary, fontWeight: '700' },
  indicador: { position: 'absolute', top: -8, width: 28, height: 3, borderRadius: 2, backgroundColor: colors.primary },
  botonIa: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', marginTop: -26,
    ...shadowFab,
  },
});
