import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { CheckIcon, ChevronDownIcon, XMarkIcon } from 'react-native-heroicons/solid';
import { colors, radius, shadowCard, typography } from '../theme';
import SearchBar from './SearchBar';
import Text from './Text';

export interface OpcionSelect {
  id: number;
  label: string;
  sublabel?: string;
  resaltado?: boolean;
}

interface Props {
  label: string;
  placeholder?: string;
  opciones: OpcionSelect[];
  seleccionadoId: number | null;
  onSeleccionar: (id: number | null) => void;
  nullable?: boolean;
  nullLabel?: string;
  ayuda?: string;
}

/**
 * Selector desplegable con búsqueda: reemplaza a las listas de FilterChip para campos con muchos
 * registros (clientes, presupuestos), que quedan mal apenas hay más de un puñado de opciones.
 */
export default function SelectField({
  label, placeholder = 'Elegir…', opciones, seleccionadoId, onSeleccionar, nullable, nullLabel = 'Ninguno', ayuda,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const seleccionado = opciones.find((o) => o.id === seleccionadoId) ?? null;

  const opcionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return opciones;
    return opciones.filter((o) => o.label.toLowerCase().includes(q));
  }, [opciones, busqueda]);

  const elegir = (id: number | null) => {
    onSeleccionar(id);
    setAbierto(false);
    setBusqueda('');
  };

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>{label}</Text>
      <Pressable style={styles.campo} onPress={() => setAbierto(true)}>
        <Text style={[styles.textoCampo, !seleccionado && !nullable && styles.placeholder]} numberOfLines={1}>
          {seleccionado ? seleccionado.label : (nullable ? nullLabel : placeholder)}
        </Text>
        <ChevronDownIcon size={16} color={colors.textSecondary} />
      </Pressable>
      {!!ayuda && seleccionado?.resaltado && <Text style={styles.ayuda}>{ayuda}</Text>}

      <Modal visible={abierto} animationType="slide" transparent onRequestClose={() => setAbierto(false)}>
        <Pressable style={styles.fondo} onPress={() => setAbierto(false)} />
        <View style={styles.hoja}>
          <View style={styles.cabeceraHoja}>
            <Text style={styles.tituloHoja}>{label}</Text>
            <Pressable onPress={() => setAbierto(false)} hitSlop={8}>
              <XMarkIcon size={22} color={colors.textSecondary} />
            </Pressable>
          </View>
          <View style={styles.buscador}>
            <SearchBar value={busqueda} onChangeText={setBusqueda} placeholder="Buscar…" />
          </View>
          <FlatList
            data={opcionesFiltradas}
            keyExtractor={(o) => String(o.id)}
            style={{ maxHeight: 380 }}
            contentContainerStyle={{ paddingBottom: 20 }}
            ListHeaderComponent={
              nullable ? (
                <Pressable style={styles.fila} onPress={() => elegir(null)}>
                  <Text style={styles.filaTexto}>{nullLabel}</Text>
                  {seleccionadoId === null && <CheckIcon size={18} color={colors.primary} />}
                </Pressable>
              ) : null
            }
            ListEmptyComponent={<Text style={styles.vacio}>Sin resultados.</Text>}
            renderItem={({ item }) => (
              <Pressable style={styles.fila} onPress={() => elegir(item.id)}>
                <View style={{ flex: 1 }}>
                  <View style={styles.filaTituloFila}>
                    {item.resaltado && <View style={styles.puntoResaltado} />}
                    <Text style={styles.filaTexto} numberOfLines={1}>{item.label}</Text>
                  </View>
                  {!!item.sublabel && <Text style={styles.filaSublabel} numberOfLines={1}>{item.sublabel}</Text>}
                </View>
                {seleccionadoId === item.id && <CheckIcon size={18} color={colors.primary} />}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { marginBottom: 14 },
  etiqueta: {
    fontSize: typography.callout.fontSize, fontWeight: '600', color: colors.textSecondary,
    marginBottom: 6, textTransform: 'uppercase',
  },
  campo: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    paddingHorizontal: 13, paddingVertical: 13,
  },
  textoCampo: { flex: 1, fontSize: typography.body.fontSize, color: colors.textPrimary },
  placeholder: { color: colors.textPlaceholder },
  ayuda: { fontSize: typography.caption.fontSize, color: colors.textSecondary, marginTop: 4, fontStyle: 'italic' },

  fondo: { flex: 1, backgroundColor: colors.overlay },
  hoja: {
    backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, ...shadowCard,
  },
  cabeceraHoja: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12,
  },
  tituloHoja: { fontSize: typography.headline.fontSize, fontWeight: '700', color: colors.textPrimary },
  buscador: { marginBottom: 8 },
  fila: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10,
  },
  filaTituloFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filaTexto: { fontSize: typography.body.fontSize, color: colors.textPrimary, flexShrink: 1 },
  filaSublabel: { fontSize: typography.caption.fontSize, color: colors.textSecondary, marginTop: 2 },
  puntoResaltado: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.secondary },
  vacio: { textAlign: 'center', color: colors.textPlaceholder, marginTop: 30, fontSize: 14 },
});
