import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BellRing, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { dinero } from '../utils/formato';
import { mesClave } from '../utils/recordatorios';
import Modal from './Modal';
import InputMonto from './InputMonto';

const VACIO = { nombre: '', monto: '', dia_mes: '', categoria_id: '', billetera_id: '', ya_pagado: false };

// Crear, editar y borrar los recordatorios de pagos que se repiten cada mes.
export default function ModalRecordatorios({ abierto, onCerrar, onCambio }) {
  const [lista, setLista] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [billeteras, setBilleteras] = useState([]);
  const [form, setForm] = useState(null); // null = lista; objeto = creando/editando
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [r, c, b] = await Promise.all([api.recordatorios.listar(), api.categorias.listar(), api.billeteras.listar()]);
      setLista(r);
      setCategorias(c);
      setBilleteras(b);
    } catch (e) {
      toast.error(e.message);
    }
  }, []);

  useEffect(() => {
    if (!abierto) return;
    setForm(null);
    cargar();
  }, [abierto, cargar]);

  const nuevo = () => setForm({ ...VACIO, categoria_id: categorias[0]?.id ?? '', billetera_id: billeteras[0]?.id ?? '' });

  const editar = (r) => setForm({
    id: r.id,
    nombre: r.nombre,
    monto: String(Number(r.monto)),
    dia_mes: String(r.dia_mes),
    categoria_id: r.categoria_id,
    billetera_id: r.billetera_id ?? '',
    ya_pagado: false,
  });

  const guardar = async (e) => {
    e.preventDefault();
    const dia = Number(form.dia_mes);
    if (!form.nombre.trim()) return toast.error('Ponle un nombre al pago');
    if (!(Number(form.monto) > 0)) return toast.error('Ingresa un monto mayor a cero');
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) return toast.error('El día debe estar entre 1 y 31');
    if (!form.categoria_id) return toast.error('Escoge una categoría');
    setGuardando(true);
    try {
      const datos = {
        nombre: form.nombre,
        monto: Number(form.monto),
        dia_mes: dia,
        categoria_id: Number(form.categoria_id),
        billetera_id: form.billetera_id === '' ? null : Number(form.billetera_id),
      };
      if (form.id) await api.recordatorios.editar(form.id, datos);
      else await api.recordatorios.crear({ ...datos, ya_pagado: form.ya_pagado, mes: mesClave() });
      toast.success(form.id ? 'Recordatorio actualizado' : 'Recordatorio creado');
      setForm(null);
      await cargar();
      onCambio?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async (r) => {
    try {
      await api.recordatorios.eliminar(r.id);
      toast.success(`«${r.nombre}» eliminado`);
      setForm(null);
      await cargar();
      onCambio?.();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const set = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={form ? (form.id ? 'Editar recordatorio' : 'Nuevo recordatorio') : 'Recordatorios de pagos'}>
      {lista === null ? (
        <div className="cargando" style={{ minHeight: 120 }}><div className="spinner" /></div>
      ) : form ? (
        <form onSubmit={guardar} className="atajo-form">
          <div className="campo">
            <label htmlFor="rec-nombre">Nombre</label>
            <input
              id="rec-nombre" className="input" autoFocus maxLength={80} value={form.nombre}
              onChange={(e) => set('nombre')(e.target.value)} placeholder="Ej: Gym, Internet, Arriendo"
            />
          </div>
          <div className="fila-campos">
            <div className="campo">
              <label>Monto</label>
              <InputMonto value={form.monto} onChange={set('monto')} placeholder="0" />
            </div>
            <div className="campo">
              <label htmlFor="rec-dia">Día del mes</label>
              <input
                id="rec-dia" className="input" inputMode="numeric" maxLength={2} placeholder="24"
                value={form.dia_mes} onChange={(e) => set('dia_mes')(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>
          <div className="fila-campos">
            <div className="campo">
              <label htmlFor="rec-cat">Categoría</label>
              <select id="rec-cat" className="select" value={form.categoria_id} onChange={(e) => set('categoria_id')(e.target.value)}>
                {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="rec-bil">Billetera</label>
              <select id="rec-bil" className="select" value={form.billetera_id} onChange={(e) => set('billetera_id')(e.target.value)}>
                <option value="">Sin billetera</option>
                {billeteras.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
          </div>
          {!form.id && (
            <label className="rec-check">
              <input type="checkbox" checked={form.ya_pagado} onChange={(e) => set('ya_pagado')(e.target.checked)} />
              Ya lo pagué este mes
            </label>
          )}
          <p className="texto-3" style={{ fontSize: '.8rem', marginBottom: 12 }}>
            Se repite cada mes. Al tocar «Pagar» se registra el gasto con este monto y esta billetera.
          </p>
          <div className="modal-pie">
            {form.id && (
              <button type="button" className="btn btn-secundario" style={{ marginRight: 'auto', color: 'var(--peligro)' }}
                onClick={() => borrar(form)}>
                <Trash2 size={16} /> Eliminar
              </button>
            )}
            <button type="button" className="btn btn-secundario" onClick={() => setForm(null)}>Cancelar</button>
            <button className="btn btn-primario" disabled={guardando}>Guardar</button>
          </div>
        </form>
      ) : (
        <>
          {lista.length === 0 ? (
            <div className="vacio"><BellRing size={36} /><span>Aún no tienes recordatorios</span></div>
          ) : (
            <div>
              {lista.map((r) => (
                <div className="atajo-fila" key={r.id}>
                  <span className="atajo-icono" style={{ background: `${r.categoria_color}22`, color: r.categoria_color }}>
                    {r.dia_mes}
                  </span>
                  <span className="atajo-texto">
                    <span className="atajo-nombre">{r.nombre}</span>
                    <span className="atajo-monto">
                      Día {r.dia_mes} · {dinero(r.monto)} · {r.categoria} · {r.billetera || 'Sin billetera'}
                    </span>
                  </span>
                  <button className="btn-icono" onClick={() => editar(r)} aria-label={`Editar ${r.nombre}`}><Pencil size={16} /></button>
                </div>
              ))}
            </div>
          )}
          <div className="modal-pie" style={{ marginTop: 14 }}>
            <button className="btn btn-primario" onClick={nuevo} disabled={categorias.length === 0}>
              <Plus size={16} /> Nuevo recordatorio
            </button>
          </div>
          {categorias.length === 0 && <p className="texto-3" style={{ fontSize: '.8rem', textAlign: 'right' }}>Primero crea una categoría.</p>}
        </>
      )}
    </Modal>
  );
}
