import { ComponentType } from 'react';

/** react-native-heroicons no exporta un tipo de componente público; replicamos la forma mínima que usamos. */
export type IconComponent = ComponentType<{ size?: number; color?: string }>;
