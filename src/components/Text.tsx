import React from 'react';
import { StyleSheet, Text as RNText, TextProps } from 'react-native';

// Dos escalones por debajo del peso pedido: la app se sentía "demasiado bold" en general.
const FUENTE_POR_PESO: Record<string, string> = {
  '100': 'Poppins_100Thin', '200': 'Poppins_100Thin', '300': 'Poppins_100Thin',
  '400': 'Poppins_400Regular', 'normal': 'Poppins_400Regular',
  '500': 'Poppins_400Regular',
  '600': 'Poppins_400Regular',
  '700': 'Poppins_500Medium', 'bold': 'Poppins_500Medium',
  '800': 'Poppins_600SemiBold',
  '900': 'Poppins_700Bold',
};

/**
 * Wrapper de Text que aplica la familia Poppins correspondiente al `fontWeight` pedido en el
 * estilo, ya que las fuentes de Google Fonts vienen como un archivo por peso (no soportan
 * sintetizar bold/light a partir de una sola variable como la fuente del sistema).
 */
export default function Text({ style, ...props }: TextProps) {
  const plano = StyleSheet.flatten(style) ?? {};
  const peso = String(plano.fontWeight ?? '400');
  const fontFamily = FUENTE_POR_PESO[peso] ?? 'Poppins_400Regular';
  return <RNText {...props} style={[style, { fontFamily }]} />;
}
