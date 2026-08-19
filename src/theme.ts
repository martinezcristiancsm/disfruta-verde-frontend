export const colors = {
  primary: '#5B7553',
  primaryActive: '#465C40',
  primaryTint: '#E7EDE3',
  secondary: '#FF6F59',
  secondaryTint: '#FFE6E0',
  sand: '#FFD166',
  cream: '#F1F3EC',

  bg: '#F6F7F3',
  surface: '#FFFFFF',
  overlay: 'rgba(31, 33, 51, 0.45)',

  textPrimary: '#1F2133',
  textSecondary: '#6B7280',
  textPlaceholder: '#A0A3B1',
  textOnPrimary: '#FFFFFF',

  border: '#DEE3D9',
  borderStrong: '#C7CFC0',

  error: '#EF4444',

  status: {
    PENDIENTE: { color: '#F5A524', tint: 'rgba(245, 165, 36, 0.14)', etiqueta: 'Pendiente' },
    EN_PROGRESO: { color: '#3B82F6', tint: 'rgba(59, 130, 246, 0.14)', etiqueta: 'En progreso' },
    COMPLETADA: { color: '#22C55E', tint: 'rgba(34, 197, 94, 0.14)', etiqueta: 'Completada' },
    CANCELADA: { color: '#94A3B8', tint: 'rgba(148, 163, 184, 0.16)', etiqueta: 'Cancelada' },
  },
} as const;

export const typography = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800' as const },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 20, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  callout: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  caption: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const },
  button: { fontSize: 16, fontWeight: '700' as const },
};

export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40, 9: 48 };

/** Radios chicos y consistentes: nada de píldoras ni botones "redondeados". */
export const radius = { sm: 6, md: 8, lg: 10, pill: 8, fab: 14 };

/** Sombra dura sin blur + borde marcado: look más gráfico/moderno que una sombra difusa. */
export const shadowCard = {
  borderWidth: 1.5,
  borderColor: colors.textPrimary,
  shadowColor: colors.textPrimary, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 3, height: 3 }, elevation: 3,
};

export const shadowFab = {
  borderWidth: 1.5,
  borderColor: colors.textPrimary,
  shadowColor: colors.textPrimary, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 3, height: 3 }, elevation: 4,
};

/** Tema compartido para <Calendar> de react-native-calendars, acorde a la paleta y tipografía de la app. */
export const calendarTheme = {
  backgroundColor: colors.surface,
  calendarBackground: colors.surface,
  textSectionTitleColor: colors.textSecondary,
  textSectionTitleFontFamily: 'Poppins_600SemiBold',
  todayTextColor: colors.primary,
  todayBackgroundColor: colors.primaryTint,
  dayTextColor: colors.textPrimary,
  textDisabledColor: colors.textPlaceholder,
  selectedDayBackgroundColor: colors.primary,
  selectedDayTextColor: colors.textOnPrimary,
  monthTextColor: colors.textPrimary,
  arrowColor: colors.primary,
  textDayFontFamily: 'Poppins_400Regular',
  textMonthFontFamily: 'Poppins_600SemiBold',
  textDayHeaderFontFamily: 'Poppins_500Medium',
  textDayFontSize: 14,
  textMonthFontSize: 16,
  textDayHeaderFontSize: 12,
  'stylesheet.calendar.header': {
    week: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between' },
  },
} as const;
