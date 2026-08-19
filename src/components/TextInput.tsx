import React from 'react';
import { StyleSheet, TextInput as RNTextInput, TextInputProps } from 'react-native';

/** Wrapper de TextInput que aplica Poppins por defecto (los inputs son siempre texto regular). */
export default function TextInput({ style, ...props }: TextInputProps) {
  const plano = StyleSheet.flatten(style) ?? {};
  const negrita = plano.fontWeight === '700' || plano.fontWeight === 'bold';
  return <RNTextInput {...props} style={[style, { fontFamily: negrita ? 'Poppins_500Medium' : 'Poppins_400Regular' }]} />;
}
