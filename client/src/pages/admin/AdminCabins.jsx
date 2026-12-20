import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  Save,
  Eye,
  EyeOff,
  Loader2,
  ImagePlus,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';
import { formatCOP } from '../../utils/format.js';

const EMPTY_CABIN = {
  name_es: '',
  name_en: '',
  subtitle_es: '',
  subtitle_en: '',
  description_es: '',
  description_en: '',
  price_per_night: 550000,
  premium_price_per_night: 0,
  max_guests: 2,
  size_sqm: 65,
  bed_type_es: '1 Cama King Extragrande',
  bed_type_en: '1 Extra-Large King Bed',
  view_es: 'Vista panorámica a la montaña',
  view_en: 'Panoramic mountain view',
  amenities: [{ es: 'Desayuno incluido', en: 'Breakfast included' }],
  images: [],
  featured: true,
  is_active: true,
  sort_order: 1,
  ical_import_url: '',
  calendar_keywords: '',
};

export default function AdminCabins() {
  const { refreshSiteData } = useSite();
  const [cabins, setCabins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null or cabin object (with id if editing)
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [newAmenityEs, setNewAmenityEs] = useState('');
  const [newAmenityEn, setNewAmenityEn] = useState('');

  const loadCabins = () => {
    setLoading(true);
    api
      .getAdminCabins()
      .then((res) => setCabins(res.cabins || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCabins();
  }, []);

  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.uploadImage(file);
      setEditing((prev) => ({
        ...prev,
        images: [...(prev.images || []), res.url],
      }));
    } catch (err) {
      setError(err.message || 'Error al subir la imagen.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      ...editing,
      price_per_night: Number(editing.price_per_night) || 0,
      premium_price_per_night: Math.max(0, Number(editing.premium_price_per_night) || 0),
      max_guests: Number(editing.max_guests) || 2,
      size_sqm: Number(editing.size_sqm) || 60,
      sort_order: Number(editing.sort_order) || 0,
    };

    try {
      if (editing.id) {
        await api.updateCabin(editing.id, payload);
        setMessage('Cabaña actualizada y publicada en el sitio.');
      } else {
        await api.createCabin(payload);
        setMessage('Nueva cabaña creada y publicada.');
      }
      setEditing(null);
      loadCabins();
      refreshSiteData();
    } catch (err) {
      setError(err.message || 'Error al guardar la cabaña.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cabin) => {
    if (!window.confirm(`¿Eliminar definitivamente "${cabin.name_es}"?`)) return;
    try {
      await api.deleteCabin(cabin.id);
      loadCabins();
      refreshSiteData();
      setMessage('Cabaña eliminada.');
    } catch (err) {
      setError(err.message);
    }
  };

  const addAmenity = () => {
    if (!newAmenityEs.trim()) return;
    setEditing((prev) => ({
      ...prev,
      amenities: [
        ...(prev.amenities || []),
        { es: newAmenityEs.trim(), en: (newAmenityEn || newAmenityEs).trim() },
      ],
    }));
    setNewAmenityEs('');
    setNewAmenityEn('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="section-eyebrow">Catálogo de Alojamientos</span>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">Cabañas y Suites</h1>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing({ ...EMPTY_CABIN, sort_order: cabins.length + 1 })}
            className="btn-luxury px-5 py-2.5 text-xs uppercase tracking-wider"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva Cabaña</span>
          </button>
        )}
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

      {/* Editor Form */}
      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-3xl border border-sage-200 bg-white p-6 shadow-soft sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-sage-100 pb-4">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {editing.id ? `Editando: ${editing.name_es}` : 'Crear Nueva Cabaña'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-full p-2 text-ink-muted hover:bg-sage-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Bilingual Name & Subtitle */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Nombre (Español) *
              </label>
              <input
                type="text"
                required
                value={editing.name_es}
                onChange={(e) => setEditing({ ...editing, name_es: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Name (English) *
              </label>
              <input
                type="text"
                required
                value={editing.name_en}
                onChange={(e) => setEditing({ ...editing, name_en: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Subtítulo (Español)
              </label>
              <input
                type="text"
                value={editing.subtitle_es}
                onChange={(e) => setEditing({ ...editing, subtitle_es: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Subtitle (English)
              </label>
              <input
                type="text"
                value={editing.subtitle_en}
                onChange={(e) => setEditing({ ...editing, subtitle_en: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Descripción (Español)
              </label>
              <textarea
                rows={4}
                value={editing.description_es}
                onChange={(e) => setEditing({ ...editing, description_es: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Description (English)
              </label>
              <textarea
                rows={4}
                value={editing.description_en}
                onChange={(e) => setEditing({ ...editing, description_en: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>

          {/* Pricing & Specs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Precio entre semana / noche (COP) *
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                required
                value={editing.price_per_night}
                onChange={(e) => setEditing({ ...editing, price_per_night: Number(e.target.value) })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-amber-800">
                Experiencia Premium / noche (COP)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                placeholder="Opcional (ej. 750000)"
                value={editing.premium_price_per_night || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    premium_price_per_night: e.target.value === '' ? 0 : Number(e.target.value),
                  })
                }
                className="input-luxury"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Aplica noches de viernes a sábado, sábado a domingo, y domingo a lunes festivo en Colombia. Si se deja en 0, no se muestra al cliente.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Máx. Huéspedes
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={editing.max_guests}
                onChange={(e) => setEditing({ ...editing, max_guests: Number(e.target.value) })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">Área (m²)</label>
              <input
                type="number"
                min={10}
                value={editing.size_sqm}
                onChange={(e) => setEditing({ ...editing, size_sqm: Number(e.target.value) })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">Orden</label>
              <input
                type="number"
                min={0}
                value={editing.sort_order}
                onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })}
                className="input-luxury"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Tipo de Cama (ES / EN)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="ES"
                  value={editing.bed_type_es}
                  onChange={(e) => setEditing({ ...editing, bed_type_es: e.target.value })}
                  className="input-luxury"
                />
                <input
                  type="text"
                  placeholder="EN"
                  value={editing.bed_type_en}
                  onChange={(e) => setEditing({ ...editing, bed_type_en: e.target.value })}
                  className="input-luxury"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Vista (ES / EN)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="ES"
                  value={editing.view_es}
                  onChange={(e) => setEditing({ ...editing, view_es: e.target.value })}
                  className="input-luxury"
                />
                <input
                  type="text"
                  placeholder="EN"
                  value={editing.view_en}
                  onChange={(e) => setEditing({ ...editing, view_en: e.target.value })}
                  className="input-luxury"
                />
              </div>
            </div>
          </div>

          {/* Photo Upload & Gallery Manager */}
          <div className="rounded-2xl border border-sage-200 bg-cream-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">Fotografías de la Cabaña</h3>
                <p className="text-xs text-ink-muted">
                  Sube imágenes reales JPG, PNG o WebP (máx. 8 MB). La primera foto será la portada.
                </p>
              </div>
              <label className="btn-luxury cursor-pointer px-4 py-2 text-xs">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploading ? 'Subiendo...' : 'Subir Fotografía'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadPhoto}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(editing.images || []).map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="group relative overflow-hidden rounded-xl border border-sage-200 bg-white"
                >
                  <img src={url} alt="" className="aspect-[4/3] w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        images: editing.images.filter((_, i) => i !== idx),
                      })
                    }
                    className="absolute right-2 top-2 rounded-full bg-rose-600 p-1.5 text-white shadow hover:bg-rose-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  {idx === 0 && (
                    <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Portada
                    </span>
                  )}
                </div>
              ))}
              {(!editing.images || editing.images.length === 0) && (
                <div className="col-span-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-sage-300 py-8 text-xs text-ink-muted">
                  <ImagePlus className="h-4 w-4" />
                  <span>Aún no has agregado fotos a esta cabaña.</span>
                </div>
              )}
            </div>
          </div>

          {/* Amenities Editor */}
          <div className="rounded-2xl border border-sage-200 bg-cream-50 p-5">
            <h3 className="text-sm font-semibold text-ink">Amenidades</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(editing.amenities || []).map((am, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sage-200 bg-white px-3 py-1 text-xs"
                >
                  <span>
                    {am.es} / <em className="text-ink-muted">{am.en}</em>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        amenities: editing.amenities.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Amenidad en Español (ej. Jacuzzi privado)"
                value={newAmenityEs}
                onChange={(e) => setNewAmenityEs(e.target.value)}
                className="input-luxury py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Amenity in English (e.g. Private jacuzzi)"
                value={newAmenityEn}
                onChange={(e) => setNewAmenityEn(e.target.value)}
                className="input-luxury py-2 text-xs"
              />
              <button
                type="button"
                onClick={addAmenity}
                className="btn-luxury-outline py-2 text-xs"
              >
                + Añadir amenidad
              </button>
            </div>
          </div>

          {/* Visibility & Phase 2 Booking iCal URL */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex items-center gap-3 rounded-xl border border-sage-200 p-4 text-sm">
              <input
                type="checkbox"
                checked={editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                className="h-4 w-4 rounded text-sage-600"
              />
              <span>Visible y disponible para clientes en el sitio web</span>
            </label>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                Palabras clave en Google Calendar (Opcional, separadas por coma)
              </label>
              <input
                type="text"
                placeholder="Ej. suite, deluxe, cabaña 1, c1"
                value={editing.calendar_keywords || ''}
                onChange={(e) => setEditing({ ...editing, calendar_keywords: e.target.value })}
                className="input-luxury py-2.5 text-xs"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Si un evento en Google Calendar contiene cualquiera de estas palabras (o el nombre
                de la cabaña), bloqueará automáticamente sus fechas en la web.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sage-700">
                URL iCal de Booking.com (Opcional — Fase 2 automática)
              </label>
              <input
                type="url"
                placeholder="https://admin.booking.com/hotel/hoteladmin/ical.html?..."
                value={editing.ical_import_url || ''}
                onChange={(e) => setEditing({ ...editing, ical_import_url: e.target.value })}
                className="input-luxury py-2.5 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-sage-100 pt-5">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-luxury-outline px-6 py-2.5 text-xs"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-luxury px-7 py-2.5 text-xs">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{saving ? 'Guardando...' : 'Guardar Cabaña'}</span>
            </button>
          </div>
        </form>
      ) : loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">Cargando cabañas...</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cabins.map((cabin) => (
            <div
              key={cabin.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-sage-200 bg-white shadow-soft"
            >
              <div className="relative aspect-[16/10] bg-sage-100">
                <img
                  src={cabin.images?.[0] || '/images/ecolodge/cabin-suite-deluxe.jpg'}
                  alt={cabin.name_es}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                    cabin.is_active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-700 text-white'
                  }`}
                >
                  {cabin.is_active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {cabin.is_active ? 'Publicada' : 'Oculta'}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-2xl font-semibold text-ink">{cabin.name_es}</h3>
                <p className="text-xs text-ink-muted">{cabin.name_en}</p>
                <div className="mt-3 text-lg font-bold text-sage-700">
                  {formatCOP(cabin.price_per_night)}{' '}
                  <span className="text-xs font-normal text-ink-muted">
                    / noche {Number(cabin.premium_price_per_night) > 0 ? '(entre semana)' : ''}
                  </span>
                </div>
                {Number(cabin.premium_price_per_night) > 0 && (
                  <div className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    <span>Experiencia Premium: {formatCOP(cabin.premium_price_per_night)} / noche</span>
                  </div>
                )}
                <p className="mt-1 text-xs text-ink-muted">
                  Máx. {cabin.max_guests} huéspedes · {cabin.size_sqm} m² ·{' '}
                  {cabin.images?.length || 0} fotos
                </p>
                <div className="mt-5 flex gap-2 border-t border-sage-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...cabin })}
                    className="btn-luxury-outline flex-1 px-3 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cabin)}
                    className="inline-flex items-center justify-center rounded-full border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
