// Moneda en la que se MUESTRAN los montos. Todo se guarda en pesos (COP) y se convierte
// con la tasa de cambio del día; aquí vive la configuración activa para que funciones
// como dinero() la usen sin tener que ser componentes de React.

export const MONEDAS = {
  COP: { codigo: 'COP', nombre: 'Peso colombiano', simbolo: '$', decimales: 0 },
  USD: { codigo: 'USD', nombre: 'Dólar estadounidense', simbolo: 'US$', decimales: 2 },
  EUR: { codigo: 'EUR', nombre: 'Euro', simbolo: '€', decimales: 2 },
};

// `tasas[X]` = cuántos pesos vale 1 unidad de X (1 USD = 3.314 COP).
const estado = { moneda: 'COP', tasas: { COP: 1 }, fecha: null };

export function configurarMoneda({ moneda, tasas, fecha }) {
  estado.tasas = { COP: 1, ...(tasas || {}) };
  estado.fecha = fecha || null;
  estado.moneda = moneda && estado.tasas[moneda] ? moneda : 'COP';
}

export const monedaActual = () => estado.moneda;
export const tasaMoneda = (codigo = estado.moneda) => estado.tasas[codigo] || 1;
export const fechaTasas = () => estado.fecha;

const redondear = (n) => Math.round(n * 100) / 100;

// Pesos guardados -> número en la moneda elegida.
export const aMonedaVista = (cop) => (Number(cop) || 0) / tasaMoneda();
// Número escrito en la moneda elegida -> pesos (2 decimales).
export const aCop = (valor) => redondear((Number(valor) || 0) * tasaMoneda());

// Lo que se manda a la API junto al monto en pesos: lo escrito en USD/EUR, para poder mostrarlo
// exacto después. Si se edita sin tocar el monto, se conserva lo que ya había.
export function montoOriginalPara(montoCop, inicial) {
  const m = Number(montoCop);
  if (inicial && Number(inicial.monto) === m) {
    return { monto_original: inicial.monto_original ?? null, moneda_original: inicial.moneda_original ?? null };
  }
  const moneda = estado.moneda;
  if (moneda === 'COP') return { monto_original: null, moneda_original: null };
  return { monto_original: redondear(m / tasaMoneda()), moneda_original: moneda };
}

// ¿Este registro se escribió en la moneda que se está viendo? Entonces se muestra tal cual se escribió.
export const montoEscritoEnVista = (reg) =>
  reg?.moneda_original && reg.moneda_original === estado.moneda && Number(reg.monto_original) > 0
    ? Number(reg.monto_original) : null;
