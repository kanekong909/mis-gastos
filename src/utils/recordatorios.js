const pad = (n) => String(n).padStart(2, '0');
export const mesClave = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

// Día real de vencimiento este mes: un pago del 31 vence el 28 o 30 en los meses cortos.
export const diaVencimiento = (diaMes, d = new Date()) =>
  Math.min(diaMes, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());

// Estado de un recordatorio este mes: pagado | vencido | hoy | pronto (en 3 días o menos) | pendiente
export function estadoRecordatorio(r, hoy = new Date()) {
  const dia = diaVencimiento(r.dia_mes, hoy);
  if (r.pagado_mes === mesClave(hoy)) return { tipo: 'pagado', dia, texto: `Pagado · vence el ${dia}` };
  const faltan = dia - hoy.getDate();
  if (faltan < 0) return { tipo: 'vencido', dia, faltan, texto: `Venció el ${dia} · hace ${-faltan} ${faltan === -1 ? 'día' : 'días'}` };
  if (faltan === 0) return { tipo: 'hoy', dia, faltan, texto: 'Vence hoy' };
  if (faltan === 1) return { tipo: 'pronto', dia, faltan, texto: 'Vence mañana' };
  return { tipo: faltan <= 3 ? 'pronto' : 'pendiente', dia, faltan, texto: `Vence el ${dia} · en ${faltan} días` };
}

const PESO = { vencido: 0, hoy: 1, pronto: 2, pendiente: 3, pagado: 4 };
// Primero lo más urgente; los pagados al final.
export const ordenarRecordatorios = (lista, hoy = new Date()) =>
  lista
    .map((r) => ({ ...r, estado: estadoRecordatorio(r, hoy) }))
    .sort((a, b) => PESO[a.estado.tipo] - PESO[b.estado.tipo] || a.estado.dia - b.estado.dia);
