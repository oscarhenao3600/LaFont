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
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';

export default function AdminSettings() {
  const { refreshSiteData } = useSite();
  const [settings, setSettings] = useState({});
  const [icalStatus, setIcalStatus] = useState(null);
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
    Promise.all([api.getSettings(), api.getIcalStatus(), api.getAuditLogs()])
      .then(([resS, resI, resA]) => {
        setSettings(resS.settings || {});
        setIcalStatus(resI);
        setAuditLogs(resA.logs || []);
      })
      .finally(() => setLoading(false));
  }, []);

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
        <span className="section-eyebrow">Ajustes del Ecolodge y Seguridad</span>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
          WhatsApp, Booking iCal y Seguridad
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
          <div>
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

          <div>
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

          <div>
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

          <div>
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
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-luxury px-7 py-3 text-xs">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Guardar Configuración</span>
          </button>
        </div>
      </form>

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
              <div>
                <div className="font-semibold text-ink">{c.name}</div>
                <div className="font-mono text-[11px] text-ink-muted">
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
