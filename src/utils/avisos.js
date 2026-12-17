import { ordenarRecordatorios } from './recordatorios';

// Avisos del navegador para los pagos. Funcionan mientras la app esté abierta en alguna pestaña
// (no hay servidor que empuje avisos con la app cerrada).
export const avisosSoportados = () => typeof window !== 'undefined' && 'Notification' in window;
export const permisoAvisos = () => (avisosSoportados() ? Notification.permission : 'denied');

const claveActivos = (uid) => `avisos_activos_${uid}`;
const claveVistos = (uid) => `avisos_vistos_${uid}`;

export const avisosActivos = (uid) => {
  try { return permisoAvisos() === 'granted' && localStorage.getItem(claveActivos(uid)) === '1'; } catch { return false; }
};
export const fijarAvisos = (uid, activo) => {
  try { localStorage.setItem(claveActivos(uid), activo ? '1' : '0'); } catch { /* sin storage */ }
};

export const pedirPermisoAvisos = async () => {
  if (!avisosSoportados()) return 'denied';
  if (Notification.permission !== 'default') return Notification.permission;
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
};

const hoyClave = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

// Avisa de lo vencido, lo que vence hoy y lo que vence mañana. Cada pago avisa una sola vez por día.
export function revisarAvisos(uid, lista) {
  if (!uid || !avisosActivos(uid)) return;
  let vistos = {};
  try { vistos = JSON.parse(localStorage.getItem(claveVistos(uid)) || '{}'); } catch { /* vacío */ }
  const hoy = hoyClave();
  let cambio = false;
  ordenarRecordatorios(lista).forEach((r) => {
    const { tipo, faltan } = r.estado;
    const toca = tipo === 'vencido' || tipo === 'hoy' || (tipo === 'pronto' && faltan === 1);
    if (!toca || vistos[r.id] === hoy) return;
    try {
      new Notification(`Pago: ${r.nombre}`, { body: r.estado.texto, tag: `pago-${r.id}`, requireInteraction: false });
      vistos[r.id] = hoy;
      cambio = true;
    } catch { /* algunos móviles solo permiten avisos desde un service worker */ }
  });
  if (cambio) {
    try { localStorage.setItem(claveVistos(uid), JSON.stringify(vistos)); } catch { /* sin storage */ }
  }
}
