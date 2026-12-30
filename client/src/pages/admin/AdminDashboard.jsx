import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Home,
  Clock,
  CheckCircle2,
  CalendarX,
  ArrowRight,
  MessageCircle,
  Sparkles,
  Eye,
  RotateCcw,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { formatCOP, formatHumanDate } from '../../utils/format.js';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState('');

  useEffect(() => {
    api
      .getDashboard()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleResetVisits = async () => {
    setResetting(true);
    setResetFeedback('');
    try {
      const res = await api.resetVisits();
      setData((prev) => (prev ? { ...prev, visits: res.visits } : prev));
      setConfirmReset(false);
      setResetFeedback('Contador de visitas reiniciado a 0 correctamente.');
    } catch (err) {
      setResetFeedback(err.message || 'No se pudo reiniciar el contador.');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-ink-muted">Cargando resumen...</div>;
  }

  const stats = data?.stats || {};
  const visits = data?.visits || { today: 0, week: 0, month: 0, total: 0, topSources: [] };
  const recent = data?.recentReservations || [];

  const cards = [
    {
      label: 'Solicitudes Pendientes (WhatsApp)',
      value: stats.pendingReservations ?? 0,
      icon: Clock,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      label: 'Reservas Confirmadas',
      value: stats.confirmedReservations ?? 0,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      label: 'Cabañas Activas',
      value: `${stats.activeCabins ?? 0} / ${stats.totalCabins ?? 0}`,
      icon: Home,
      color: 'bg-sage-50 text-sage-800 border-sage-200',
    },
    {
      label: 'Noches Bloqueadas Próximas',
      value: stats.upcomingBlockedDays ?? 0,
      icon: CalendarX,
      color: 'bg-cream-100 text-ink border-sage-200',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="section-eyebrow">Panel de Control</span>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
            Bienvenido a La Font Ecolodge
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/calendario" className="btn-luxury-outline px-4 py-2 text-xs">
            Gestionar Calendario
          </Link>
          <Link to="/admin/configuracion" className="btn-luxury px-4 py-2 text-xs">
            Configurar WhatsApp
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={`rounded-2xl border p-5 shadow-soft ${color}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
                {label}
              </span>
              <Icon className="h-5 w-5 opacity-80" />
            </div>
            <div className="mt-3 font-serif text-4xl font-bold">{value}</div>
          </div>
        ))}
      </div>

      {/* Private Admin-Only Visit Counter (Campaign & Social Media Impact) */}
      <div className="rounded-3xl border border-sage-200 bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sage-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Contador de Visitas
                </h2>
                <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sage-700">
                  Solo Administrador
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Seguimiento privado del tráfico de la web para medir campañas en Instagram y redes
                sociales (excluye visitas al panel <code>/admin</code>).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  setResetFeedback('');
                  setConfirmReset(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reiniciar conteo</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                <span className="font-semibold text-rose-800">¿Reiniciar todo a 0?</span>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={handleResetVisits}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {resetting && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>Sí, reiniciar</span>
                </button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setConfirmReset(false)}
                  className="rounded-full border border-sage-300 bg-white px-3 py-1 font-semibold text-ink hover:bg-sage-50"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {resetFeedback && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            {resetFeedback}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-sage-200/80 bg-cream-50/70 p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-700">
              Hoy
            </span>
            <div className="mt-2 font-serif text-3xl font-bold text-ink sm:text-4xl">
              {visits.today ?? 0}
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">Visitas del día</p>
          </div>

          <div className="rounded-2xl border border-sage-200/80 bg-cream-50/70 p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-700">
              Semana
            </span>
            <div className="mt-2 font-serif text-3xl font-bold text-ink sm:text-4xl">
              {visits.week ?? 0}
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">Últimos 7 días</p>
          </div>

          <div className="rounded-2xl border border-sage-200/80 bg-cream-50/70 p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-700">
              Este Mes
            </span>
            <div className="mt-2 font-serif text-3xl font-bold text-ink sm:text-4xl">
              {visits.month ?? 0}
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">Mes en curso</p>
          </div>

          <div className="rounded-2xl border border-sage-200/80 bg-sage-800 p-4 text-white">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-400">
              Acumulado
            </span>
            <div className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
              {visits.total ?? 0}
            </div>
            <p className="mt-1 text-[11px] text-cream-200/80">Desde último reinicio</p>
          </div>
        </div>

        {/* Traffic Sources (Instagram, Facebook, Google, Directo) + Last Reset Info */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sage-100 pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-sage-700">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Origen:</span>
            </span>
            {visits.topSources && visits.topSources.length > 0 ? (
              visits.topSources.map((s) => (
                <span
                  key={s.source}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sage-200 bg-cream-50 px-3 py-1 font-medium text-ink"
                >
                  <span>{s.source}</span>
                  <strong className="text-sage-700">{s.count}</strong>
                </span>
              ))
            ) : (
              <span className="text-ink-muted">Sin visitas registradas aún</span>
            )}
          </div>

          {visits.lastResetAt && (
            <span className="text-[11px] text-ink-muted">
              Último reinicio:{' '}
              <strong>
                {new Date(visits.lastResetAt).toLocaleString('es-CO', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Quick Actions Tip */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-sage-900 p-6 text-cream-100 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
          <div>
            <h2 className="font-serif text-xl font-semibold text-white">
              Flujo de Reservas vía WhatsApp
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-cream-200/80">
              Cuando un cliente completa su reserva web, la solicitud aparece abajo como{' '}
              <strong>Pendiente</strong>. Al recibir su pago por WhatsApp, márcala como{' '}
              <strong>Confirmada</strong> y el sistema bloqueará automáticamente esas noches en el
              calendario.
            </p>
          </div>
        </div>
        <Link
          to="/admin/reservas"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cream-200 px-5 py-2.5 text-xs font-semibold text-ink hover:bg-white"
        >
          <span>Ir a Reservas</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Recent Reservations Table */}
      <div className="rounded-2xl border border-sage-200 bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-sage-100 px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold text-ink">Últimas Solicitudes</h2>
          <Link to="/admin/reservas" className="text-xs font-semibold text-sage-600 hover:underline">
            Ver todas →
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">
            Aún no hay solicitudes de reserva registradas desde la web.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-6 py-3">Código</th>
                  <th className="px-6 py-3">Huésped</th>
                  <th className="px-6 py-3">Cabaña</th>
                  <th className="px-6 py-3">Fechas</th>
                  <th className="px-6 py-3">Total Est.</th>
                  <th className="px-6 py-3">Estado</th>
                  <th className="px-6 py-3 text-right">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {recent.map((r) => (
                  <tr key={r.id} className="hover:bg-cream-50/60">
                    <td className="px-6 py-3.5 font-mono text-xs font-bold text-sage-800">
                      {r.code}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-ink">{r.guest_name}</div>
                      <div className="text-xs text-ink-muted">{r.guest_phone}</div>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-ink">{r.cabin_name_es}</td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted">
                      {formatHumanDate(r.check_in, 'es')} → {formatHumanDate(r.check_out, 'es')} (
                      {r.nights}n)
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-ink">
                      {formatCOP(r.estimated_total)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          r.status === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.status === 'cancelled'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.status === 'confirmed'
                          ? 'Confirmada'
                          : r.status === 'cancelled'
                            ? 'Cancelada'
                            : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {r.guest_phone && (
                        <a
                          href={`https://wa.me/${r.guest_phone.replace(/[^\d]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Chat</span>
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
