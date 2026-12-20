import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  MessageCircle,
  Trash2,
  Plus,
  X,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { formatCOP, formatHumanDate, getTodayIso, addDaysIso } from '../../utils/format.js';

export default function AdminReservations() {
  const [reservations, setReservations] = useState([]);
  const [cabins, setCabins] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showManual, setShowManual] = useState(false);

  const today = getTodayIso();
  const [manualForm, setManualForm] = useState({
    cabinId: '',
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    checkIn: addDaysIso(today, 1),
    checkOut: addDaysIso(today, 3),
    guestsCount: 2,
    adminNotes: 'Confirmada por WhatsApp / Booking',
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([api.getReservations(filter), api.getAdminCabins()])
      .then(([resR, resC]) => {
        setReservations(resR.reservations || []);
        const cList = resC.cabins || [];
        setCabins(cList);
        if (!manualForm.cabinId && cList.length > 0) {
          setManualForm((prev) => ({ ...prev, cabinId: cList[0].id }));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [filter]);

  const handleStatusChange = async (resItem, newStatus) => {
    setError('');
    setMessage('');
    try {
      await api.updateReservation(resItem.id, { status: newStatus });
      setMessage(
        newStatus === 'confirmed'
          ? `Reserva ${resItem.code} confirmada y fechas bloqueadas automáticamente en el calendario.`
          : `Estado de reserva ${resItem.code} actualizado.`
      );
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (resItem) => {
    if (!window.confirm(`¿Eliminar la reserva ${resItem.code}?`)) return;
    await api.deleteReservation(resItem.id);
    loadData();
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.createManualReservation({
        ...manualForm,
        cabinId: Number(manualForm.cabinId),
        guestsCount: Number(manualForm.guestsCount),
      });
      setMessage(`Reserva directa ${res.code} creada y bloqueada en el calendario.`);
      setShowManual(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="section-eyebrow">Gestión de Huéspedes</span>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
            Solicitudes y Reservas
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="btn-luxury px-5 py-2.5 text-xs uppercase tracking-wider"
        >
          {showManual ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showManual ? 'Cerrar' : 'Registrar Reserva Manual'}</span>
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Manual Reservation Creator */}
      {showManual && (
        <form
          onSubmit={handleCreateManual}
          className="grid grid-cols-1 gap-4 rounded-3xl border border-sage-200 bg-white p-5 shadow-soft sm:grid-cols-2 sm:p-6 lg:grid-cols-3"
        >
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">Cabaña</label>
            <select
              value={manualForm.cabinId}
              onChange={(e) => setManualForm({ ...manualForm, cabinId: e.target.value })}
              className="input-luxury py-2"
            >
              {cabins.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_es}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Nombre del Huésped *
            </label>
            <input
              type="text"
              required
              value={manualForm.guestName}
              onChange={(e) => setManualForm({ ...manualForm, guestName: e.target.value })}
              className="input-luxury py-2"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              WhatsApp / Teléfono
            </label>
            <input
              type="text"
              value={manualForm.guestPhone}
              onChange={(e) => setManualForm({ ...manualForm, guestPhone: e.target.value })}
              className="input-luxury py-2"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">Check-in</label>
            <input
              type="date"
              required
              value={manualForm.checkIn}
              onChange={(e) => setManualForm({ ...manualForm, checkIn: e.target.value })}
              className="input-luxury py-2"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">Check-out</label>
            <input
              type="date"
              required
              min={addDaysIso(manualForm.checkIn, 1)}
              value={manualForm.checkOut}
              onChange={(e) => setManualForm({ ...manualForm, checkOut: e.target.value })}
              className="input-luxury py-2"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">Notas</label>
            <input
              type="text"
              value={manualForm.adminNotes}
              onChange={(e) => setManualForm({ ...manualForm, adminNotes: e.target.value })}
              className="input-luxury py-2"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button type="submit" className="btn-luxury px-6 py-2.5 text-xs">
              Guardar y Bloquear Fechas
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { val: '', label: 'Todas' },
          { val: 'pending', label: 'Pendientes (WhatsApp)' },
          { val: 'confirmed', label: 'Confirmadas' },
          { val: 'cancelled', label: 'Canceladas' },
        ].map((tab) => (
          <button
            key={tab.val}
            type="button"
            onClick={() => setFilter(tab.val)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              filter === tab.val
                ? 'bg-sage-600 text-white'
                : 'border border-sage-200 bg-white text-ink hover:bg-sage-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reservations Cards */}
      {loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">Cargando reservas...</div>
      ) : reservations.length === 0 ? (
        <div className="rounded-3xl border border-sage-200 bg-white p-12 text-center text-sm text-ink-muted">
          No hay reservas en esta categoría.
        </div>
      ) : (
        <div className="space-y-4">
          {reservations.map((r) => (
            <div
              key={r.id}
              className="rounded-3xl border border-sage-200 bg-white p-5 shadow-soft sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-sage-100 px-2.5 py-1 font-mono text-xs font-bold text-sage-800">
                      {r.code}
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                        r.status === 'confirmed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.status === 'confirmed'
                        ? 'Confirmada (Calendario bloqueado)'
                        : r.status === 'cancelled'
                          ? 'Cancelada'
                          : 'Pendiente de pago'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-ink">
                    {r.guest_name} · <span className="text-sage-700">{r.cabin_name_es}</span>
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {formatHumanDate(r.check_in, 'es')} → {formatHumanDate(r.check_out, 'es')} (
                    {r.nights} noches · {r.guests_count} huéspedes) · {r.guest_email} ·{' '}
                    {r.guest_phone}
                  </p>
                  {r.extras?.length > 0 && (
                    <p className="mt-1.5 text-xs text-sage-700">
                      <strong>Extras:</strong> {r.extras.map((e) => e.name_es).join(', ')}
                    </p>
                  )}
                  {r.special_requests && (
                    <p className="mt-1 text-xs italic text-ink-muted">“{r.special_requests}”</p>
                  )}
                </div>

                <div className="text-right">
                  <div className="font-serif text-2xl font-bold text-ink">
                    {formatCOP(r.estimated_total)}
                  </div>
                  <div className="text-[11px] text-ink-muted">Creada: {r.created_at}</div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sage-100 pt-4">
                {r.status !== 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(r, 'confirmed')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Confirmar Pago y Bloquear Fechas</span>
                  </button>
                )}
                {r.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(r, 'cancelled')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancelar y Liberar Fechas</span>
                  </button>
                )}
                {r.guest_phone && (
                  <a
                    href={`https://wa.me/${r.guest_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                      `Hola ${r.guest_name}, te escribimos de La Font Ecolodge respecto a tu reserva ${r.code}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1ebe5d]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Escribir al Cliente</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(r)}
                  className="ml-auto rounded-full p-2 text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                  title="Eliminar registro"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
