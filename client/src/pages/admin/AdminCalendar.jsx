import React, { useEffect, useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Lock, Unlock, CalendarRange } from 'lucide-react';
import { api } from '../../services/api.js';
import { getTodayIso } from '../../utils/format.js';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function toIso(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function AdminCalendar() {
  const [cabins, setCabins] = useState([]);
  const [selectedCabinId, setSelectedCabinId] = useState(null);
  const [blockedRows, setBlockedRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  // Range blocking form
  const [rangeStart, setRangeStart] = useState(getTodayIso());
  const [rangeEnd, setRangeEnd] = useState(getTodayIso());
  const [rangeReason, setRangeReason] = useState('Reserva Booking.com');
  const [rangeSource, setRangeSource] = useState('booking_com');

  useEffect(() => {
    api.getAdminCabins().then((res) => {
      const list = res.cabins || [];
      setCabins(list);
      if (list.length > 0) setSelectedCabinId(list[0].id);
      else setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selectedCabinId) return;
    setLoading(true);
    api
      .getBlockedDates(selectedCabinId)
      .then((res) => setBlockedRows(res.blockedDates || []))
      .finally(() => setLoading(false));
  }, [selectedCabinId]);

  const blockedMap = useMemo(() => {
    const map = new Map();
    for (const row of blockedRows) map.set(row.date, row);
    return map;
  }, [blockedRows]);

  const daysGrid = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const totalDays = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const offset = (firstDay.getUTCDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push({ day: d, iso: toIso(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleToggleSingleDate = async (iso) => {
    if (!selectedCabinId || busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (blockedMap.has(iso)) {
        const res = await api.unblockDates(selectedCabinId, [iso]);
        setBlockedRows(res.blockedDates || []);
        setMessage(`Fecha ${iso} liberada y disponible nuevamente.`);
      } else {
        const res = await api.blockDates(selectedCabinId, {
          dates: [iso],
          reason: 'Bloqueo manual',
          source: 'manual',
        });
        setBlockedRows(res.blockedDates || []);
        setMessage(`Fecha ${iso} bloqueada en el calendario.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBlockRange = async (e) => {
    e.preventDefault();
    if (!selectedCabinId || !rangeStart || !rangeEnd || rangeEnd < rangeStart) return;
    setBusy(true);
    setMessage('');
    try {
      const res = await api.blockDates(selectedCabinId, {
        startDate: rangeStart,
        endDate: rangeEnd,
        reason: rangeReason || 'Bloqueo manual',
        source: rangeSource,
      });
      setBlockedRows(res.blockedDates || []);
      setMessage(`Rango ${rangeStart} → ${rangeEnd} bloqueado correctamente.`);
    } finally {
      setBusy(false);
    }
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="section-eyebrow">Control de Disponibilidad</span>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
          Calendario y Bloqueos Manuales
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Haz clic sobre cualquier día del calendario para bloquearlo o liberarlo al instante, o
          bloquea un rango de fechas (por ejemplo, una reserva que entró por Booking.com).
        </p>
      </div>

      {/* Cabin Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {cabins.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCabinId(c.id)}
            className={`rounded-full px-5 py-2.5 text-xs font-semibold transition-all ${
              selectedCabinId === c.id
                ? 'bg-sage-600 text-white shadow-sm'
                : 'border border-sage-200 bg-white text-ink hover:bg-sage-50'
            }`}
          >
            {c.name_es}
          </button>
        ))}
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Monthly Grid */}
        <div className="rounded-3xl border border-sage-200 bg-white p-6 shadow-soft lg:col-span-8">
          <div className="mb-5 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="rounded-full p-2 text-sage-700 hover:bg-sage-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {MONTHS_ES[viewMonth]} {viewYear}
            </h2>
            <button
              type="button"
              onClick={nextMonth}
              className="rounded-full p-2 text-sage-700 hover:bg-sage-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {WEEKDAYS_ES.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className={`mt-2 grid grid-cols-7 gap-2 ${loading ? 'opacity-50' : ''}`}>
            {daysGrid.map((cell, idx) => {
              if (!cell) return <div key={`e-${idx}`} />;
              const block = blockedMap.get(cell.iso);
              const isReservation = block?.source === 'reservation';
              const isBooking = block?.source === 'booking_com';

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleSingleDate(cell.iso)}
                  title={block ? `${block.reason} (clic para liberar)` : 'Disponible (clic para bloquear)'}
                  className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl border p-1.5 text-sm font-medium transition-all ${
                    block
                      ? isReservation
                        ? 'border-sage-400 bg-sage-600 text-white'
                        : isBooking
                          ? 'border-blue-300 bg-blue-50 text-blue-900'
                          : 'border-rose-300 bg-rose-50 text-rose-800'
                      : 'border-sage-100 bg-cream-50/50 text-ink hover:border-sage-400 hover:bg-sage-50'
                  }`}
                >
                  <span className="font-semibold">{cell.day}</span>
                  {block ? (
                    <span className="mt-0.5 text-[10px] leading-none opacity-90">
                      {isReservation ? 'Reserva' : isBooking ? 'Booking' : 'Bloq.'}
                    </span>
                  ) : (
                    <span className="mt-0.5 text-[10px] text-emerald-600">Libre</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-sage-100 pt-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-cream-100 border border-sage-200" /> Libre
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-sage-600" /> Reserva Confirmada
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-blue-200" /> Booking.com
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-rose-200" /> Bloqueo Manual
            </span>
          </div>
        </div>

        {/* Range Blocker Side Panel */}
        <div className="space-y-5 lg:col-span-4">
          <form
            onSubmit={handleBlockRange}
            className="rounded-3xl border border-sage-200 bg-white p-6 shadow-soft space-y-4"
          >
            <div className="flex items-center gap-2">
              <CalendarRange className="h-5 w-5 text-sage-600" />
              <h3 className="font-serif text-xl font-semibold text-ink">Bloquear Rango</h3>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">Desde</label>
              <input
                type="date"
                required
                value={rangeStart}
                onChange={(e) => {
                  setRangeStart(e.target.value);
                  if (rangeEnd < e.target.value) setRangeEnd(e.target.value);
                }}
                className="input-luxury py-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Hasta (inclusive)
              </label>
              <input
                type="date"
                required
                min={rangeStart}
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                className="input-luxury py-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">Origen</label>
              <select
                value={rangeSource}
                onChange={(e) => setRangeSource(e.target.value)}
                className="input-luxury py-2"
              >
                <option value="booking_com">Reserva en Booking.com</option>
                <option value="manual">Bloqueo Manual / Mantenimiento</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">Nota / Motivo</label>
              <input
                type="text"
                value={rangeReason}
                onChange={(e) => setRangeReason(e.target.value)}
                placeholder="Ej. Reserva Booking #1234"
                className="input-luxury py-2"
              />
            </div>

            <button type="submit" disabled={busy} className="btn-luxury w-full py-2.5 text-xs">
              <Lock className="h-4 w-4" />
              <span>Bloquear Fechas</span>
            </button>
          </form>

          {/* Upcoming Blocked List */}
          <div className="rounded-3xl border border-sage-200 bg-white p-5 shadow-soft">
            <h3 className="font-serif text-lg font-semibold text-ink">
              Fechas Bloqueadas ({blockedRows.length})
            </h3>
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {blockedRows.length === 0 ? (
                <p className="text-xs text-ink-muted">Todas las fechas están libres.</p>
              ) : (
                blockedRows.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl bg-cream-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-ink">{b.date}</div>
                      <div className="text-[11px] text-ink-muted">{b.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSingleDate(b.date)}
                      title="Liberar fecha"
                      className="rounded-lg p-1.5 text-sage-600 hover:bg-sage-200/60"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
