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
} from 'lucide-react';
import { api } from '../../services/api.js';
import { formatCOP, formatHumanDate } from '../../utils/format.js';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboard()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-16 text-center text-sm text-ink-muted">Cargando resumen...</div>;
  }

  const stats = data?.stats || {};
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
