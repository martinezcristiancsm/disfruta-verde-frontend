import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { PlusIcon } from 'react-native-heroicons/solid';
import { colors, radius, shadowFab } from '../theme';
import { IconComponent } from './icon';

interface Props {
  onPress: () => void;
  icon?: IconComponent;
}

export default function FAB({ onPress, icon: Icon = PlusIcon }: Props) {
  return (
    <Pressable style={styles.fab} onPress={onPress}>
      <Icon size={28} color={colors.textOnPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: radius.fab,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    ...shadowFab,
  },
});
