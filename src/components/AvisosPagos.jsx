import { useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { avisosActivos, revisarAvisos } from '../utils/avisos';

// No pinta nada: mientras la app está abierta revisa los pagos y lanza los avisos del navegador.
export default function AvisosPagos() {
  const { usuario } = useAuth();
  const uid = usuario?.id;

  useEffect(() => {
    if (!uid) return undefined;
    const revisar = () => {
      if (document.visibilityState !== 'visible' || !avisosActivos(uid)) return;
      api.recordatorios.listar().then((l) => revisarAvisos(uid, l)).catch(() => {});
    };
    revisar();
    const intervalo = setInterval(revisar, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', revisar);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', revisar);
    };
  }, [uid]);

  return null;
}
