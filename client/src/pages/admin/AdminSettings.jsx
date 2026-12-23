import React, { useEffect, useState } from 'react';
import {
  Save,
  MessageCircle,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  Copy,
  Check,
  Loader2,
  CalendarCheck2,
  AlertCircle,
  Share2,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';

export default function AdminSettings() {
  const { refreshSiteData } = useSite();
  const [settings, setSettings] = useState({});
  const [icalStatus, setIcalStatus] = useState(null);
  const [gcalStatus, setGcalStatus] = useState(null);
  const [syncingGcal, setSyncingGcal] = useState(false);
  const [gcalFeedback, setGcalFeedback] = useState({ type: '', text: '' });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwStatus, setPwStatus] = useState({ type: '', text: '' });
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    Promise.all([
      api.getSettings(),
      api.getIcalStatus(),
      api.getGoogleCalendarStatus().catch(() => null),
      api.getAuditLogs(),
    ])
      .then(([resS, resI, resG, resA]) => {
        setSettings(resS.settings || {});
        setIcalStatus(resI);
        setGcalStatus(resG);
        setAuditLogs(resA.logs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveGcalSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setGcalFeedback({ type: '', text: '' });
    try {
      const res = await api.updateSettings({
        google_calendar_id: settings.google_calendar_id || '',
        google_calendar_unmatched_behavior: settings.google_calendar_unmatched_behavior || 'block_all',
        google_calendar_write_enabled: settings.google_calendar_write_enabled || 'true',
      });
      setSettings(res.settings || settings);
      const st = await api.getGoogleCalendarStatus().catch(() => null);
      setGcalStatus(st);
      setGcalFeedback({ type: 'ok', text: 'Preferencias de Google Calendar guardadas.' });
    } catch (err) {
      setGcalFeedback({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSyncGcalNow = async () => {
    setSyncingGcal(true);
    setGcalFeedback({ type: '', text: '' });
    try {
      const res = await api.syncGoogleCalendar();
      setGcalStatus(res);
      if (res.error) {
        setGcalFeedback({ type: 'err', text: `Error de conexión: ${res.error}` });
      } else {
        setGcalFeedback({
          type: 'ok',
          text: `Conexión exitosa. Se detectaron ${res.events?.length || 0} evento(s) próximos en Google Calendar.`,
        });
      }
    } catch (err) {
      setGcalFeedback({ type: 'err', text: err.message });
    } finally {
      setSyncingGcal(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.updateSettings(settings);
      setSettings(res.settings || settings);
      refreshSiteData();
      setMessage('Configuración general y WhatsApp actualizados con éxito.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwStatus({ type: '', text: '' });
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setPwStatus({ type: 'ok', text: res.message || 'Contraseña actualizada.' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwStatus({ type: 'err', text: err.message });
    }
  };

  const copyIcalUrl = (cabinId, path) => {
    const full = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(full);
    setCopiedId(cabinId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-ink-muted">Cargando configuración...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="section-eyebrow">Ajustes del Ecolodge, Redes y Seguridad</span>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
          WhatsApp, Redes Sociales y Seguridad
        </h1>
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

      {/* WhatsApp & Contact Configuration */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-6 rounded-3xl border border-sage-200 bg-white p-6 shadow-soft sm:p-8"
      >
        <div className="flex items-center gap-2 border-b border-sage-100 pb-4">
          <MessageCircle className="h-5 w-5 text-[#25D366]" />
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Configuración de WhatsApp para Cierre de Pagos
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Número Oficial de WhatsApp (con indicativo, solo dígitos) *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. 573101234567"
              value={settings.whatsapp_number || ''}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              className="input-luxury font-mono"
            />
            <p className="mt-1 text-[11px] text-ink-muted">
              Para Colombia usa <strong>57</strong> seguido del número celular (sin + ni espacios).
            </p>
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Teléfono visible en pie de página
            </label>
            <input
              type="text"
              value={settings.contact_phone || ''}
              onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
              className="input-luxury"
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Dirección / Ubicación (Español)
            </label>
            <input
              type="text"
              placeholder="Vereda Las Gurrías Km 2.8, Buenavista, Quindío, Colombia"
              value={settings.address_es || ''}
              onChange={(e) => setSettings({ ...settings, address_es: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Address / Location (English)
            </label>
            <input
              type="text"
              placeholder="Vereda Las Gurrías Km 2.8, Buenavista, Quindío, Colombia"
              value={settings.address_en || ''}
              onChange={(e) => setSettings({ ...settings, address_en: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Saludo inicial WhatsApp (Español)
            </label>
            <textarea
              rows={3}
              value={settings.whatsapp_greeting_es || ''}
              onChange={(e) => setSettings({ ...settings, whatsapp_greeting_es: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Initial WhatsApp Greeting (English)
            </label>
            <textarea
              rows={3}
              value={settings.whatsapp_greeting_en || ''}
              onChange={(e) => setSettings({ ...settings, whatsapp_greeting_en: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-sage-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">Correo Contacto</label>
            <input
              type="email"
              value={settings.contact_email || ''}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">Check-in</label>
            <input
              type="text"
              value={settings.check_in_time || ''}
              onChange={(e) => setSettings({ ...settings, check_in_time: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">Check-out</label>
            <input
              type="text"
              value={settings.check_out_time || ''}
              onChange={(e) => setSettings({ ...settings, check_out_time: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              TRM Referencia USD (para versión EN)
            </label>
            <input
              type="number"
              value={settings.usd_exchange_rate || '4100'}
              onChange={(e) => setSettings({ ...settings, usd_exchange_rate: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Calificación Booking.com (sobre 10)
            </label>
            <input
              type="text"
              placeholder="9.9"
              value={settings.booking_score || ''}
              onChange={(e) => setSettings({ ...settings, booking_score: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Reseñas verificadas Booking.com
            </label>
            <input
              type="text"
              placeholder="118"
              value={settings.booking_reviews_count || ''}
              onChange={(e) => setSettings({ ...settings, booking_reviews_count: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Calificación Google (sobre 5)
            </label>
            <input
              type="text"
              placeholder="5.0"
              value={settings.google_score || ''}
              onChange={(e) => setSettings({ ...settings, google_score: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Reseñas verificadas Google
            </label>
            <input
              type="text"
              placeholder="300"
              value={settings.google_reviews_count || ''}
              onChange={(e) => setSettings({ ...settings, google_reviews_count: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
        </div>

        {/* Social Media & Booking Links (100% Administrable) */}
        <div className="space-y-4 border-t border-sage-100 pt-5">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-sage-600" />
            <h3 className="font-serif text-xl font-semibold text-ink">
              Redes Sociales y Plataformas Oficiales
            </h3>
          </div>
          <p className="text-xs text-ink-muted">
            Pega el enlace completo o el usuario con <strong>@</strong> de cada red social de La Font
            Ecolodge. Las redes que dejes vacías se ocultarán automáticamente en el sitio público.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Instagram (URL o @usuario)
              </label>
              <input
                type="text"
                placeholder="https://www.instagram.com/lafontecolodge o @lafontecolodge"
                value={settings.instagram_url || ''}
                onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
                className="input-luxury text-xs"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                TikTok (URL o @usuario)
              </label>
              <input
                type="text"
                placeholder="https://www.tiktok.com/@lafontecolodge o @lafontecolodge"
                value={settings.tiktok_url || ''}
                onChange={(e) => setSettings({ ...settings, tiktok_url: e.target.value })}
                className="input-luxury text-xs"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Facebook (URL de página)
              </label>
              <input
                type="text"
                placeholder="https://www.facebook.com/lafontecolodge"
                value={settings.facebook_url || ''}
                onChange={(e) => setSettings({ ...settings, facebook_url: e.target.value })}
                className="input-luxury text-xs"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                YouTube (URL o @canal)
              </label>
              <input
                type="text"
                placeholder="https://www.youtube.com/@lafontecolodge"
                value={settings.youtube_url || ''}
                onChange={(e) => setSettings({ ...settings, youtube_url: e.target.value })}
                className="input-luxury text-xs"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                TripAdvisor (URL opcional)
              </label>
              <input
                type="text"
                placeholder="https://www.tripadvisor.co/..."
                value={settings.tripadvisor_url || ''}
                onChange={(e) => setSettings({ ...settings, tripadvisor_url: e.target.value })}
                className="input-luxury text-xs"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Enlace Booking.com (opcional)
              </label>
              <input
                type="text"
                placeholder="https://www.booking.com/hotel/co/la-font-ecolodge.es.html"
                value={settings.booking_url || ''}
                onChange={(e) => setSettings({ ...settings, booking_url: e.target.value })}
                className="input-luxury text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-luxury px-7 py-3 text-xs">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Guardar Configuración</span>
          </button>
        </div>
      </form>

      {/* Google Calendar API Real-Time Integration */}
      <div className="space-y-5 rounded-3xl border border-sage-200 bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-100 pb-4">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-sage-600" />
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Google Calendar API (Disponibilidad en Tiempo Real)
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              gcalStatus?.config?.configured
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {gcalStatus?.config?.configured ? 'Conectado y Activo' : 'Pendiente de Credenciales'}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          Conecta el calendario único de Google de <strong>La Font Ecolodge</strong> para que cada
          reserva creada desde WhatsApp o desde Google Calendar bloquee al instante la cabaña
          correspondiente en la web (identificándola por el nombre o las palabras clave de la
          cabaña).
        </p>

        {gcalFeedback.text && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-medium ${
              gcalFeedback.type === 'ok'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {gcalFeedback.text}
          </div>
        )}

        <div className="rounded-2xl bg-cream-50 p-4 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-ink">Cuenta de Servicio (Google Cloud):</span>
            {gcalStatus?.config?.hasCredentials ? (
              <span className="font-mono text-[11px] text-emerald-700">
                {gcalStatus.config.serviceAccountEmail}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" />
                Agrega <code className="font-mono">GOOGLE_SERVICE_ACCOUNT_JSON</code> en Hostinger → Variables de entorno
              </span>
            )}
          </div>
          {gcalStatus?.config?.hasCredentials && (
            <p className="text-[11px] text-ink-muted">
              Asegúrate de haber compartido tu calendario de Google con el correo de arriba con
              permiso <strong>&ldquo;Hacer cambios en eventos&rdquo;</strong>.
            </p>
          )}
        </div>

        <form onSubmit={handleSaveGcalSettings} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              ID del Calendario de Google
            </label>
            <input
              type="text"
              placeholder="Ej. reservas@lafontecolodge.com o xxx@group.calendar.google.com"
              disabled={Boolean(gcalStatus?.config?.calendarIdFromEnv)}
              value={
                gcalStatus?.config?.calendarIdFromEnv
                  ? gcalStatus.config.calendarId
                  : settings.google_calendar_id || ''
              }
              onChange={(e) => setSettings({ ...settings, google_calendar_id: e.target.value })}
              className="input-luxury py-2 text-xs font-mono"
            />
            {gcalStatus?.config?.calendarIdFromEnv && (
              <p className="mt-1 text-[11px] text-ink-muted">
                Definido por variable de entorno <code className="font-mono">GOOGLE_CALENDAR_ID</code>.
              </p>
            )}
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Si un evento NO menciona ninguna cabaña
            </label>
            <select
              value={settings.google_calendar_unmatched_behavior || 'block_all'}
              onChange={(e) =>
                setSettings({ ...settings, google_calendar_unmatched_behavior: e.target.value })
              }
              className="input-luxury py-2 text-xs"
            >
              <option value="block_all">Bloquear todas las cabañas (igual que Agente WhatsApp)</option>
              <option value="ignore">Ignorar evento (no bloquear cabañas)</option>
            </select>
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Sincronización bidireccional (Admin → Google)
            </label>
            <select
              value={settings.google_calendar_write_enabled ?? 'true'}
              onChange={(e) =>
                setSettings({ ...settings, google_calendar_write_enabled: e.target.value })
              }
              className="input-luxury py-2 text-xs"
            >
              <option value="true">Crear/eliminar eventos al confirmar o cancelar en /admin</option>
              <option value="false">Solo lectura (no escribir desde /admin)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 md:col-span-3">
            <button
              type="button"
              disabled={syncingGcal}
              onClick={handleSyncGcalNow}
              className="btn-luxury-outline px-5 py-2.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingGcal ? 'animate-spin' : ''}`} />
              <span>{syncingGcal ? 'Probando...' : 'Probar conexión y sincronizar'}</span>
            </button>
            <button type="submit" disabled={saving} className="btn-luxury px-6 py-2.5 text-xs">
              <Save className="h-3.5 w-3.5" />
              <span>Guardar Ajustes Google</span>
            </button>
          </div>
        </form>

        {gcalStatus?.events && gcalStatus.events.length > 0 && (
          <div className="border-t border-sage-100 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sage-700">
              Próximos eventos detectados en Google Calendar ({gcalStatus.events.length})
            </h3>
            <div className="mt-2 max-h-56 overflow-y-auto rounded-2xl border border-sage-100">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-50 text-ink-muted">
                  <tr>
                    <th className="px-3 py-2">Inicio / Noches</th>
                    <th className="px-3 py-2">Título en Google Calendar</th>
                    <th className="px-3 py-2">Cabaña(s) bloqueadas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sage-100">
                  {gcalStatus.events.map((ev) => (
                    <tr key={`${ev.id}-${ev.startDate}`}>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-ink-muted">
                        {ev.startDate} ({ev.nightsCount} {ev.nightsCount === 1 ? 'noche' : 'noches'})
                      </td>
                      <td className="px-3 py-2 font-medium text-ink">{ev.summary}</td>
                      <td className="px-3 py-2">
                        {ev.matchedCabinNames?.length > 0 ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                            {ev.matchedCabinNames.join(', ')}
                          </span>
                        ) : ev.matchReason === 'auxiliary_note' ? (
                          <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-[11px] font-medium text-sage-700">
                            Nota operativa / Aplazamiento (no bloquea)
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Sin coincidencia (agrega palabra clave)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Phase 2 Ready: Booking.com iCal Sync Feeds */}
      <div className="rounded-3xl border border-sage-200 bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-100 pb-4">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-sage-600" />
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Integración Booking.com (iCal — Listo para Fase Automática)
            </h2>
          </div>
          <span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-800">
            Modo Actual: Manual + Feeds .ics listos
          </span>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Tu arquitectura ya genera un feed estándar <strong>RFC 5545 (.ics)</strong> por cada
          cabaña. Cuando desees activar la sincronización automática con Booking.com, solo copia el
          enlace de exportación de cada cabaña en el Extranet de Booking.com y pega el enlace iCal
          de Booking dentro de la ficha de cada cabaña.
        </p>

        <div className="mt-4 space-y-2.5">
          {(icalStatus?.cabins || []).map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream-50 px-4 py-3 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-ink">{c.name}</div>
                <div className="break-all font-mono text-[11px] text-ink-muted">
                  {window.location.origin}
                  {c.exportPath}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyIcalUrl(c.id, c.exportPath)}
                className="inline-flex items-center gap-1.5 rounded-full border border-sage-300 bg-white px-3.5 py-1.5 font-semibold text-sage-700 hover:bg-sage-100"
              >
                {copiedId === c.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedId === c.id ? 'Copiado' : 'Copiar .ics'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Security: Password Change + Audit Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-3xl border border-sage-200 bg-white p-6 shadow-soft lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-sage-600" />
            <h2 className="font-serif text-2xl font-semibold text-ink">Cambiar Contraseña</h2>
          </div>
          <p className="text-xs text-ink-muted">
            Mínimo 10 caracteres, combinando mayúsculas, minúsculas y números.
          </p>

          {pwStatus.text && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-medium ${
                pwStatus.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {pwStatus.text}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Contraseña actual
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-luxury py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-sage-700">
              Nueva contraseña segura
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-luxury py-2"
            />
          </div>
          <button type="submit" className="btn-luxury w-full py-2.5 text-xs">
            Actualizar Contraseña
          </button>
        </form>

        <div className="rounded-3xl border border-sage-200 bg-white p-6 shadow-soft lg:col-span-7">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sage-600" />
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Registro de Auditoría y Seguridad
            </h2>
          </div>
          <div className="mt-4 max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream-50 text-ink-muted">
                <tr>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Acción</th>
                  <th className="px-3 py-2">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-ink-muted">
                      {log.created_at}
                    </td>
                    <td className="px-3 py-2 font-semibold text-sage-800">{log.action}</td>
                    <td className="px-3 py-2 text-ink-muted">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
