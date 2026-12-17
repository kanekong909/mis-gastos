import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, BellOff, BellRing, Check, Settings2 } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { avisosActivos, avisosSoportados, fijarAvisos, pedirPermisoAvisos, permisoAvisos, revisarAvisos } from '../utils/avisos';
import { ahoraLocal, dinero } from '../utils/formato';
import { mesClave, ordenarRecordatorios } from '../utils/recordatorios';
import ModalRecordatorios from './ModalRecordatorios';

// Tarjeta del dashboard con los pagos fijos del mes: lo vencido y lo próximo primero, con botón para pagar.
export default function PagosPendientes({ onPagado }) {
  const [lista, setLista] = useState(null);
  const [modal, setModal] = useState(false);
  const [pagando, setPagando] = useState(null);
  const { usuario } = useAuth();
  const uid = usuario?.id;
  const [activos, setActivos] = useState(() => avisosActivos(uid));

  const alternarAvisos = async () => {
    if (activos) {
      fijarAvisos(uid, false);
      setActivos(false);
      return toast('Avisos del navegador desactivados');
    }
    const permiso = await pedirPermisoAvisos();
    if (permiso !== 'granted') {
      return toast.error('El navegador bloqueó los avisos. Permítelos desde el candado junto a la dirección.');
    }
    fijarAvisos(uid, true);
    setActivos(true);
    toast.success('Avisos activados: te avisaré de los pagos vencidos y próximos');
    if (lista) revisarAvisos(uid, lista);
  };

  const cargar = useCallback(() => {
    api.recordatorios.listar().then(setLista).catch((e) => toast.error(e.message));
  }, []);
  useEffect(cargar, [cargar]);

  const pagar = async (r) => {
    setPagando(r.id);
    try {
      await api.recordatorios.pagar(r.id, mesClave(), ahoraLocal().replace('T', ' '));
      toast.success(`Pago de «${r.nombre}» registrado`);
      cargar();
      onPagado?.();
    } catch (e) {
      toast.error(e.message);
      cargar();
    } finally {
      setPagando(null);
    }
  };

  if (lista === null) return null;
  const filas = ordenarRecordatorios(lista);
  const pendientes = filas.filter((r) => r.estado.tipo !== 'pagado').length;

  return (
    <div className="tarjeta mb">
      <div className="tarjeta-cab">
        <h2>Pagos del mes{pendientes > 0 && <span className="rec-contador">{pendientes}</span>}</h2>
        <span className="rec-botones">
        {avisosSoportados() && (
          <button
            className={`btn-icono ${activos ? 'rec-aviso-on' : ''}`} onClick={alternarAvisos}
            title={activos ? 'Desactivar avisos del navegador' : permisoAvisos() === 'denied' ? 'Avisos bloqueados en el navegador' : 'Activar avisos del navegador'}
            aria-label="Avisos del navegador" aria-pressed={activos}
          >
            {activos ? <Bell size={18} /> : <BellOff size={18} />}
          </button>
        )}
        <button className="btn btn-secundario btn-chico" onClick={() => setModal(true)}>
          <Settings2 size={15} /> {lista.length ? 'Administrar' : 'Agregar'}
        </button>
        </span>
      </div>

      {filas.length === 0 ? (
        <div className="vacio" style={{ padding: '14px 0' }}>
          <BellRing size={30} />
          <span>Agrega tus pagos fijos (gym, internet, arriendo…) y te aviso cuándo toca pagarlos.</span>
        </div>
      ) : (
        <div>
          {filas.map((r) => (
            <div className={`rec-fila rec-${r.estado.tipo}`} key={r.id}>
              <span className="atajo-icono" style={{ background: `${r.categoria_color}22`, color: r.categoria_color }}>{r.estado.dia}</span>
              <span className="atajo-texto">
                <span className="atajo-nombre">{r.nombre}</span>
                <span className="rec-estado">{r.estado.texto}</span>
              </span>
              <span className="rec-monto">{dinero(r.monto)}</span>
              {r.estado.tipo === 'pagado' ? (
                <span className="rec-ok" aria-label="Pagado"><Check size={18} /></span>
              ) : (
                <button className="btn btn-primario btn-chico" disabled={pagando === r.id} onClick={() => pagar(r)}>Pagar</button>
              )}
            </div>
          ))}
        </div>
      )}

      <ModalRecordatorios abierto={modal} onCerrar={() => setModal(false)} onCambio={cargar} />
    </div>
  );
}
