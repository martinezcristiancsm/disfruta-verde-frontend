/**
 * Convierte texto numérico a un número de JS, aceptando tanto el formato argentino
 * (punto = miles, coma = decimal, ej: "15.000,50") como el formato con punto decimal
 * que tipea cualquiera acostumbrado a un teclado sin coma fácil (ej: "12000.15").
 *
 * - Si el texto tiene una coma, se asume formato argentino: se sacan los puntos (miles)
 *   y la coma pasa a ser el punto decimal.
 * - Si NO tiene coma pero tiene un punto seguido de 1 o 2 dígitos al final, se asume que
 *   ese punto ES el decimal (ej: "12000.15" -> 12000.15), no separador de miles.
 * - Si no tiene coma y el punto está seguido de 3 dígitos, se asume separador de miles
 *   (ej: "12.000" -> 12000).
 *
 * Antes se sacaba cualquier punto sin distinguir, así que "12000.15" (con punto decimal)
 * se leía como "1200015" — un error de ~100x, no solo un problema de coma.
 */
export function parseNumeroAr(texto: string): number {
  const t = texto.trim();
  if (t.includes(',')) {
    return Number(t.replace(/\./g, '').replace(',', '.'));
  }
  if (/\.\d{1,2}$/.test(t)) {
    return Number(t);
  }
  return Number(t.replace(/\./g, ''));
}

/** Redondea a 2 decimales evitando artefactos de punto flotante (ej: 1.005 -> 1, no 1.0049999...). */
export function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Redondea a 6 decimales. Se usa solo para la cantidad que se reconstruye a partir de un total
 * tipeado (total / precioUnitario): redondear esa cantidad a 2 decimales como un precio normal
 * pierde precisión y el total reconstruido (precioUnitario × cantidad) queda desfasado del
 * total real que se tipeó (ej: con precioUnitario $500,45 y total $1.200.000, redondear la
 * cantidad a 2 decimales daba un total reconstruido de $1.199.999,03). Con 6 decimales el
 * desfasaje queda por debajo del centavo y desaparece al mostrar el total con 2 decimales.
 */
export function redondear6(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 1_000_000) / 1_000_000;
}
