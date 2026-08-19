import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { ClockIcon } from 'react-native-heroicons/solid';
import Text from './Text';
import TextInput from './TextInput';
import { colors, radius, typography } from '../theme';

interface Props {
  value: string; // 'HH:MM' o ''
  onChangeValue: (hora: string) => void;
  placeholder?: string;
}

function horaADate(hora: string): Date {
  const d = new Date();
  d.setSeconds(0, 0);
  if (/^\d{1,2}:\d{2}$/.test(hora)) {
    const [h, m] = hora.split(':').map(Number);
    d.setHours(h, m);
  }
  return d;
}

function dateAHora(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * @react-native-community/datetimepicker no tiene soporte web (es un módulo nativo puro),
 * así que en web se usa un campo de texto libre HH:MM como antes; en iPhone/iPad y Android
 * se abre el selector de hora nativo del sistema.
 */
export default function SelectorHora({ value, onChangeValue, placeholder = 'Elegir hora' }: Props) {
  const [mostrarIOS, setMostrarIOS] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <TextInput
        style={styles.campoWeb}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={colors.textPlaceholder}
        keyboardType="numbers-and-punctuation"
        onChangeText={onChangeValue}
      />
    );
  }

  const abrir = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: horaADate(value),
        mode: 'time',
        is24Hour: true,
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChangeValue(dateAHora(date));
        },
      });
    } else {
      setMostrarIOS((v) => !v);
    }
  };

  return (
    <View>
      <Pressable style={styles.campo} onPress={abrir}>
        <ClockIcon size={18} color={colors.textSecondary} />
        <Text style={{ fontSize: 16, color: value ? colors.textPrimary : colors.textPlaceholder }}>
          {value || placeholder}
        </Text>
      </Pressable>
      {Platform.OS === 'ios' && mostrarIOS && (
        <View>
          <DateTimePicker
            mode="time"
            display="spinner"
            value={horaADate(value)}
            is24Hour
            onChange={(_, date) => { if (date) onChangeValue(dateAHora(date)); }}
          />
          <Pressable style={styles.botonListo} onPress={() => setMostrarIOS(false)}>
            <Text style={styles.botonListoTexto}>Listo</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  campo: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, padding: 13, marginBottom: 10,
  },
  campoWeb: {
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    padding: 13, fontSize: typography.body.fontSize, color: colors.textPrimary, marginBottom: 10,
  },
  botonListo: { alignItems: 'center', paddingVertical: 10, marginBottom: 10 },
  botonListoTexto: { color: colors.primary, fontWeight: '700', fontSize: 16 },
});
