import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, typography } from '../theme';
import Text from './Text';
import TextInput from './TextInput';

interface Props {
  label?: string;
  valor: number; // en pesos, ej 1200.5
  onCambiarValor: (valor: number) => void;
  placeholder?: string;
  /** Versión chica sin etiqueta ni símbolo "$", para usar en columnas angostas (ej. filas de una tabla). */
  compacto?: boolean;
}

function formatearCentavos(centavos: number): string {
  return centavos === 0 ? '' : (centavos / 100).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Campo de dinero enmascarado: solo se pueden tipear dígitos, que se acumulan como centavos
 * (los últimos 2 dígitos siempre son los centavos), igual que un cajero o una app de banco.
 * Esto elimina de raíz la ambigüedad de si el usuario tipeó "," o "." como separador decimal
 * o de miles — nunca lo escribe, el campo lo arma solo.
 *
 * El texto mostrado se guarda en estado LOCAL (centavos), no se deriva de `valor` en cada
 * render. Si se derivara siempre de `valor`, un padre que recalcula ese valor a partir de otro
 * campo relacionado (ej. Total <-> Cantidad en una línea de presupuesto) puede reconstruirlo con
 * un redondeo levemente distinto al que se tipeó, y el dígito que aparece no es el que se apretó
 * ("aprieto 5 y aparece 6"). Por eso solo se resincroniza con `valor` cuando el campo NO tiene el
 * foco — mientras se está escribiendo, se muestra exactamente lo tipeado.
 */
export default function CampoMoneda({ label, valor, onCambiarValor, placeholder, compacto }: Props) {
  const [enfocado, setEnfocado] = useState(false);
  const [centavos, setCentavos] = useState(() => Math.round(valor * 100));

  useEffect(() => {
    if (!enfocado) {
      setCentavos(Math.round(valor * 100));
    }
  }, [valor, enfocado]);

  const texto = formatearCentavos(centavos);
  const [selection, setSelection] = useState({ start: texto.length, end: texto.length });

  useEffect(() => {
    setSelection({ start: texto.length, end: texto.length });
  }, [texto]);

  const alCambiar = (v: string) => {
    const soloDigitos = v.replace(/\D/g, '');
    const nuevosCentavos = soloDigitos === '' ? 0 : parseInt(soloDigitos, 10);
    setCentavos(nuevosCentavos);
    onCambiarValor(nuevosCentavos / 100);
  };

  return (
    <View style={compacto ? undefined : styles.contenedor}>
      {label && <Text style={styles.etiqueta}>{label}</Text>}
      <View style={[styles.campo, compacto && styles.campoCompacto]}>
        {!compacto && <Text style={styles.simbolo}>$</Text>}
        <TextInput
          style={[styles.input, compacto && styles.inputCompacto]}
          value={texto}
          selection={selection}
          onSelectionChange={() => {}}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          placeholder={placeholder ?? '0,00'}
          placeholderTextColor={colors.textPlaceholder}
          keyboardType="number-pad"
          onChangeText={alCambiar}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { marginBottom: 14 },
  etiqueta: { fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  campo: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    paddingHorizontal: 13, paddingVertical: 13,
  },
  campoCompacto: {
    borderWidth: 0, backgroundColor: colors.bg, borderRadius: radius.sm,
    paddingHorizontal: 4, paddingVertical: 6, width: 104, minWidth: 0,
  },
  simbolo: { fontSize: typography.body.fontSize, color: colors.textSecondary },
  input: { flex: 1, minWidth: 0, fontSize: typography.body.fontSize, color: colors.textPrimary },
  inputCompacto: { fontSize: typography.caption.fontSize, fontWeight: '700', textAlign: 'center' },
});
