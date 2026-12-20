import React, { useEffect, useState } from 'react';
import {
  Save,
  Upload,
  Plus,
  Trash2,
  Loader2,
  Film,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  X,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';

const TABS = [
  { key: 'hero', label: 'Hero & Video Inicio' },
  { key: 'philosophy', label: 'Esencia / Historia' },
  { key: 'gastronomy', label: 'Gastronomía' },
  { key: 'experiences', label: 'Servicios Adicionales (Reel)' },
  { key: 'gallery', label: 'Galería Fotográfica' },
  { key: 'reviews', label: 'Reseñas & Testimonios (Reel)' },
];

export default function AdminContent() {
  const { refreshSiteData } = useSite();
  const [sections, setSections] = useState({});
  const [activeTab, setActiveTab] = useState('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getSections()
      .then((res) => setSections(res.sections || {}))
      .finally(() => setLoading(false));
  }, []);

  const current = sections[activeTab] || {};

  const updateField = (field, value) => {
    setSections((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], [field]: value },
    }));
  };

  const handleUploadMedia = async (e, keyId, onUploaded, mode = 'any') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(keyId);
    setError('');
    setMessage('');
    try {
      const res =
        mode === 'image' ? await api.uploadImage(file) : await api.uploadMedia(file);
      onUploaded(res.url, res.mediaType || 'image');
    } catch (err) {
      setError(err.message || 'No se pudo subir el archivo.');
    } finally {
      setUploadingKey('');
      e.target.value = '';
    }
  };

  const moveItem = (list, index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    const [picked] = copy.splice(index, 1);
    copy.splice(target, 0, picked);
    return copy;
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await api.updateSection(activeTab, current);
      refreshSiteData();
      setMessage(
        `Sección "${TABS.find((t) => t.key === activeTab)?.label}" guardada y publicada en vivo.`
      );
    } catch (err) {
      setError(err.message || 'Error al guardar cambios.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-ink-muted">Cargando editor CMS...</div>;
  }

  const isBusy = Boolean(uploadingKey);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="section-eyebrow">Administrador Multimedia & CMS</span>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Contenido, Video Hero y Reels
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Sube videos cortos (MP4, WebM, MOV hasta 60 MB), fotografías y textos bilingües en
            tiempo real. Recuerda pulsar <strong>Publicar Cambios</strong> al terminar.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || isBusy}
          className="btn-luxury px-6 py-2.5 text-xs"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{saving ? 'Guardando...' : 'Publicar Cambios'}</span>
        </button>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setMessage('');
              setError('');
            }}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === tab.key
                ? 'bg-sage-600 text-white shadow-sm'
                : 'border border-sage-200 bg-white text-ink hover:bg-sage-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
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

      <div className="space-y-6 rounded-3xl border border-sage-200 bg-white p-5 shadow-soft sm:p-8">
        {/* ==================== HERO & SHORT BACKGROUND VIDEO EDITOR ==================== */}
        {activeTab === 'hero' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  value={current.eyebrow_es || ''}
                  onChange={(e) => updateField('eyebrow_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Eyebrow Label (EN)
                </label>
                <input
                  type="text"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Título Principal (ES)
                </label>
                <input
                  type="text"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Main Headline (EN)
                </label>
                <input
                  type="text"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Subtítulo (ES)
                </label>
                <textarea
                  rows={3}
                  value={current.subtitle_es || ''}
                  onChange={(e) => updateField('subtitle_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Subtitle (EN)
                </label>
                <textarea
                  rows={3}
                  value={current.subtitle_en || ''}
                  onChange={(e) => updateField('subtitle_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>

            {/* Hero Visual Controls (Text visibility + Overlay contrast) */}
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-sage-200 bg-cream-50 p-4 md:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-3 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={current.show_editorial_text !== false}
                  onChange={(e) => updateField('show_editorial_text', e.target.checked)}
                  className="h-4 w-4 rounded border-sage-300 text-sage-600"
                />
                <span>
                  Mostrar título y subtítulo sobre el video/imagen (desactívalo si tu video ya trae
                  texto propio incrustado)
                </span>
              </label>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Contraste / Velo oscuro sobre el fondo
                </label>
                <select
                  value={current.video_overlay || 'medium'}
                  onChange={(e) => updateField('video_overlay', e.target.value)}
                  className="input-luxury py-2 text-xs"
                >
                  <option value="soft">Sutil (máximo protagonismo para el video)</option>
                  <option value="medium">Equilibrado (recomendado)</option>
                  <option value="strong">Intenso (máxima lectura de textos blancos)</option>
                </select>
              </div>
            </div>

            {/* Background Short Video Uploaders (Desktop + Optional Mobile Vertical) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Main / Desktop Short Video */}
              <div className="flex flex-col justify-between rounded-2xl border border-sage-200 bg-cream-50 p-4 sm:p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Film className="h-4 w-4 text-sage-600" />
                      <span className="text-xs font-semibold text-ink">
                        Video Corto de Fondo (Principal / Horizontal)
                      </span>
                    </div>
                    <label className="btn-luxury cursor-pointer px-4 py-2 text-xs">
                      {uploadingKey === 'hero-video' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {uploadingKey === 'hero-video' ? 'Subiendo...' : 'Subir Video MP4'}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        disabled={isBusy}
                        onChange={(e) =>
                          handleUploadMedia(
                            e,
                            'hero-video',
                            (url) => updateField('video_url', url),
                            'any'
                          )
                        }
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                    Toma aérea o ambiental corta en bucle (ideal 10–25 seg, MP4/WebM/MOV hasta 60
                    MB). Se reproduce automáticamente sin sonido al abrir la página.
                  </p>

                  <div className="mt-3 min-w-0">
                    <input
                      type="text"
                      placeholder="O pega URL directa del video (.mp4 / .webm)"
                      value={current.video_url || ''}
                      onChange={(e) => updateField('video_url', e.target.value)}
                      className="input-luxury py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                {current.video_url ? (
                  <div className="relative mt-3 overflow-hidden rounded-xl border border-sage-200 bg-black">
                    <video
                      key={current.video_url}
                      src={current.video_url}
                      poster={current.image_url || undefined}
                      controls
                      muted
                      loop
                      playsInline
                      className="aspect-video w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => updateField('video_url', '')}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow hover:bg-rose-700"
                    >
                      <X className="h-3 w-3" />
                      <span>Quitar video</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-center rounded-xl border border-dashed border-sage-300 py-8 text-xs text-ink-muted">
                    Sin video cargado (se mostrará la fotografía del Hero).
                  </div>
                )}
              </div>

              {/* Optional Mobile Vertical Video (9:16) */}
              <div className="flex flex-col justify-between rounded-2xl border border-sage-200 bg-cream-50 p-4 sm:p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Film className="h-4 w-4 text-sage-600" />
                      <span className="text-xs font-semibold text-ink">
                        Video Corto para Celulares (Vertical 9:16 · Opcional)
                      </span>
                    </div>
                    <label className="btn-luxury-outline cursor-pointer px-4 py-2 text-xs">
                      {uploadingKey === 'hero-video-mobile' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {uploadingKey === 'hero-video-mobile'
                          ? 'Subiendo...'
                          : 'Subir Video Móvil'}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        disabled={isBusy}
                        onChange={(e) =>
                          handleUploadMedia(
                            e,
                            'hero-video-mobile',
                            (url) => updateField('video_mobile_url', url),
                            'any'
                          )
                        }
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                    Opcional. Si tienes una versión vertical 9:16 especial para smartphones, súbela
                    aquí; si la dejas vacía, los celulares usarán el video principal automáticamente.
                  </p>

                  <div className="mt-3 min-w-0">
                    <input
                      type="text"
                      placeholder="Opcional: URL del video vertical móvil (.mp4)"
                      value={current.video_mobile_url || ''}
                      onChange={(e) => updateField('video_mobile_url', e.target.value)}
                      className="input-luxury py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                {current.video_mobile_url ? (
                  <div className="relative mt-3 overflow-hidden rounded-xl border border-sage-200 bg-black">
                    <video
                      key={current.video_mobile_url}
                      src={current.video_mobile_url}
                      controls
                      muted
                      loop
                      playsInline
                      className="mx-auto max-h-52 w-auto object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => updateField('video_mobile_url', '')}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow hover:bg-rose-700"
                    >
                      <X className="h-3 w-3" />
                      <span>Quitar</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-center rounded-xl border border-dashed border-sage-300 py-8 text-xs text-ink-muted">
                    Usando automáticamente el video o imagen principal en móviles.
                  </div>
                )}
              </div>
            </div>

            {/* Fallback / Poster Photo */}
            <div className="rounded-2xl border border-sage-200 bg-cream-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-ink">
                    Fotografía de Portada / Respaldo del Hero
                  </span>
                  <p className="text-[11px] text-ink-muted">
                    Se muestra al instante mientras carga el video o como fondo fijo si no hay video.
                  </p>
                </div>
                <label className="btn-luxury-outline cursor-pointer px-4 py-2 text-xs">
                  {uploadingKey === 'hero-poster' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {uploadingKey === 'hero-poster' ? 'Subiendo...' : 'Cambiar Fotografía'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={isBusy}
                    onChange={(e) =>
                      handleUploadMedia(
                        e,
                        'hero-poster',
                        (url) => updateField('image_url', url),
                        'image'
                      )
                    }
                    className="hidden"
                  />
                </label>
              </div>
              {current.image_url && (
                <img
                  src={current.image_url}
                  alt="Hero poster preview"
                  className="mt-3 max-h-56 w-full rounded-xl object-cover"
                />
              )}
            </div>
          </>
        )}

        {/* ==================== PHILOSOPHY EDITOR ==================== */}
        {activeTab === 'philosophy' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">Título (ES)</label>
                <input
                  type="text"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">Title (EN)</label>
                <input
                  type="text"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Historia (ES)
                </label>
                <textarea
                  rows={5}
                  value={current.body_es || ''}
                  onChange={(e) => updateField('body_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">Story (EN)</label>
                <textarea
                  rows={5}
                  value={current.body_en || ''}
                  onChange={(e) => updateField('body_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>
            <div className="rounded-2xl border border-sage-200 bg-cream-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">Fotografía de Esencia</span>
                <label className="btn-luxury-outline cursor-pointer px-4 py-2 text-xs">
                  {uploadingKey === 'phil-img' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingKey === 'phil-img' ? 'Subiendo...' : 'Subir Foto'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={isBusy}
                    onChange={(e) =>
                      handleUploadMedia(
                        e,
                        'phil-img',
                        (url) => updateField('image_url', url),
                        'image'
                      )
                    }
                    className="hidden"
                  />
                </label>
              </div>
              {current.image_url && (
                <img
                  src={current.image_url}
                  alt=""
                  className="mt-3 max-h-52 rounded-xl object-cover"
                />
              )}
            </div>
          </>
        )}

        {/* ==================== GASTRONOMY EDITOR ==================== */}
        {activeTab === 'gastronomy' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                placeholder="Título ES"
                value={current.title_es || ''}
                onChange={(e) => updateField('title_es', e.target.value)}
                className="input-luxury"
              />
              <input
                type="text"
                placeholder="Title EN"
                value={current.title_en || ''}
                onChange={(e) => updateField('title_en', e.target.value)}
                className="input-luxury"
              />
              <textarea
                rows={3}
                placeholder="Descripción ES"
                value={current.description_es || ''}
                onChange={(e) => updateField('description_es', e.target.value)}
                className="input-luxury"
              />
              <textarea
                rows={3}
                placeholder="Description EN"
                value={current.description_en || ''}
                onChange={(e) => updateField('description_en', e.target.value)}
                className="input-luxury"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">Propuestas Gastronómicas</h3>
                <button
                  type="button"
                  onClick={() =>
                    updateField('items', [
                      ...(current.items || []),
                      {
                        id: `g-${Date.now()}`,
                        name_es: 'Nuevo Plato / Servicio',
                        name_en: 'New Dish / Service',
                        desc_es: '',
                        desc_en: '',
                        tag_es: 'Disponible',
                        tag_en: 'Available',
                      },
                    ])
                  }
                  className="btn-luxury-outline px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Añadir
                </button>
              </div>
              {(current.items || []).map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-sage-200 bg-cream-50 p-4 md:grid-cols-2"
                >
                  <input
                    type="text"
                    value={item.name_es || ''}
                    onChange={(e) => {
                      const next = [...current.items];
                      next[idx] = { ...item, name_es: e.target.value };
                      updateField('items', next);
                    }}
                    placeholder="Nombre ES"
                    className="input-luxury py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={item.name_en || ''}
                    onChange={(e) => {
                      const next = [...current.items];
                      next[idx] = { ...item, name_en: e.target.value };
                      updateField('items', next);
                    }}
                    placeholder="Name EN"
                    className="input-luxury py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={item.desc_es || ''}
                    onChange={(e) => {
                      const next = [...current.items];
                      next[idx] = { ...item, desc_es: e.target.value };
                      updateField('items', next);
                    }}
                    placeholder="Descripción ES"
                    className="input-luxury py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={item.desc_en || ''}
                    onChange={(e) => {
                      const next = [...current.items];
                      next[idx] = { ...item, desc_en: e.target.value };
                      updateField('items', next);
                    }}
                    placeholder="Description EN"
                    className="input-luxury py-2 text-xs"
                  />
                  <div className="flex justify-end md:col-span-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'items',
                          current.items.filter((_, i) => i !== idx)
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ==================== ADDITIONAL SERVICES & EXPERIENCES REEL EDITOR ==================== */}
        {activeTab === 'experiences' && (
          <div className="space-y-6">
            {/* Section Headings */}
            <div className="grid grid-cols-1 gap-4 border-b border-sage-100 pb-5 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  value={current.eyebrow_es || ''}
                  onChange={(e) => updateField('eyebrow_es', e.target.value)}
                  placeholder="BIENESTAR & EXPERIENCIAS"
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Eyebrow Label (EN)
                </label>
                <input
                  type="text"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  placeholder="WELLNESS & EXPERIENCES"
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Título del Reel (ES)
                </label>
                <input
                  type="text"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Reel Title (EN)
                </label>
                <input
                  type="text"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Descripción General (ES)
                </label>
                <textarea
                  rows={2}
                  value={current.description_es || ''}
                  onChange={(e) => updateField('description_es', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  General Description (EN)
                </label>
                <textarea
                  rows={2}
                  value={current.description_en || ''}
                  onChange={(e) => updateField('description_en', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
            </div>

            {/* Services Reel Items Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Tarjetas del Reel de Servicios Adicionales ({(current.items || []).length})
                </h3>
                <p className="text-xs text-ink-muted">
                  Agrega masajes, decoraciones, barismo o nuevos servicios con foto o video corto
                  vertical (9:16).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateField('items', [
                    ...(current.items || []),
                    {
                      id: `exp-${Date.now()}`,
                      name_es: 'Nuevo Servicio / Experiencia',
                      name_en: 'New Service / Experience',
                      desc_es: '',
                      desc_en: '',
                      price: 0,
                      duration_es: 'Experiencia exclusiva',
                      duration_en: 'Exclusive experience',
                      image_url: '/images/ecolodge/wellness-spa.jpg',
                      video_url: '',
                      addable_to_booking: true,
                      coming_soon: false,
                    },
                  ])
                }
                className="btn-luxury px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Nuevo Servicio al Reel</span>
              </button>
            </div>

            {(current.items || []).map((exp, idx) => {
              const updateExp = (patch) => {
                const next = [...current.items];
                next[idx] = { ...exp, ...patch };
                updateField('items', next);
              };

              return (
                <div
                  key={exp.id || idx}
                  className="space-y-4 rounded-2xl border border-sage-200 bg-cream-50 p-4 sm:p-5"
                >
                  {/* Item Top Bar: Index + Reorder + Delete */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-200/70 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="font-serif text-lg font-semibold text-ink">
                        {exp.name_es || 'Servicio sin título'}
                      </span>
                      {exp.coming_soon && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                          <Sparkles className="h-3 w-3" />
                          Próximamente
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => updateField('items', moveItem(current.items, idx, -1))}
                        title="Subir posición"
                        className="rounded-lg border border-sage-200 bg-white p-1.5 text-sage-700 hover:bg-sage-50 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === current.items.length - 1}
                        onClick={() => updateField('items', moveItem(current.items, idx, 1))}
                        title="Bajar posición"
                        className="rounded-lg border border-sage-200 bg-white p-1.5 text-sage-700 hover:bg-sage-50 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'items',
                            current.items.filter((_, i) => i !== idx)
                          )
                        }
                        className="ml-2 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>

                  {/* Layout: Left Media Preview & Uploaders + Right Form Fields */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Media Column */}
                    <div className="space-y-2.5 lg:col-span-4">
                      <div className="relative aspect-[9/14] max-h-72 w-full overflow-hidden rounded-2xl border border-sage-200 bg-sage-950">
                        {exp.video_url ? (
                          <>
                            <video
                              key={exp.video_url}
                              src={exp.video_url}
                              poster={exp.image_url || undefined}
                              controls
                              muted
                              loop
                              playsInline
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => updateExp({ video_url: '' })}
                              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow hover:bg-rose-700"
                            >
                              <X className="h-3 w-3" />
                              <span>Quitar video</span>
                            </button>
                          </>
                        ) : exp.image_url ? (
                          <img
                            src={exp.image_url}
                            alt={exp.name_es || ''}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center p-4 text-center text-xs text-cream-200/70">
                            Sube una foto o video corto para este servicio
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="btn-luxury cursor-pointer justify-center px-3 py-2 text-[11px]">
                          {uploadingKey === `exp-vid-${idx}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Film className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {uploadingKey === `exp-vid-${idx}` ? 'Subiendo...' : 'Subir Video'}
                          </span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            disabled={isBusy}
                            onChange={(e) =>
                              handleUploadMedia(
                                e,
                                `exp-vid-${idx}`,
                                (url) => updateExp({ video_url: url }),
                                'any'
                              )
                            }
                            className="hidden"
                          />
                        </label>

                        <label className="btn-luxury-outline cursor-pointer justify-center bg-white px-3 py-2 text-[11px]">
                          {uploadingKey === `exp-img-${idx}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {uploadingKey === `exp-img-${idx}` ? 'Subiendo...' : 'Subir Foto'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isBusy}
                            onChange={(e) =>
                              handleUploadMedia(
                                e,
                                `exp-img-${idx}`,
                                (url) => updateExp({ image_url: url }),
                                'image'
                              )
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Text & Pricing Column */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Nombre del Servicio (ES)
                        </label>
                        <input
                          type="text"
                          value={exp.name_es || ''}
                          onChange={(e) => updateExp({ name_es: e.target.value })}
                          placeholder="Ej. Ritual de Masaje en Pareja"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Service Name (EN)
                        </label>
                        <input
                          type="text"
                          value={exp.name_en || ''}
                          onChange={(e) => updateExp({ name_en: e.target.value })}
                          placeholder="e.g. Couples Massage Ritual"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Etiqueta / Duración (ES)
                        </label>
                        <input
                          type="text"
                          value={exp.duration_es || ''}
                          onChange={(e) => updateExp({ duration_es: e.target.value })}
                          placeholder="Ej. 60 min · Pareja / Barismo"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Tag / Duration (EN)
                        </label>
                        <input
                          type="text"
                          value={exp.duration_en || ''}
                          onChange={(e) => updateExp({ duration_en: e.target.value })}
                          placeholder="e.g. 60 min · Couples"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="min-w-0 sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Precio COP (deja 0 para mostrar «Bajo solicitud»)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={exp.price ?? 0}
                          onChange={(e) => updateExp({ price: Number(e.target.value) || 0 })}
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Descripción (ES)
                        </label>
                        <textarea
                          rows={3}
                          value={exp.desc_es || ''}
                          onChange={(e) => updateExp({ desc_es: e.target.value })}
                          placeholder="Describe la experiencia..."
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Description (EN)
                        </label>
                        <textarea
                          rows={3}
                          value={exp.desc_en || ''}
                          onChange={(e) => updateExp({ desc_en: e.target.value })}
                          placeholder="Describe the experience in English..."
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-5 pt-1 sm:col-span-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.addable_to_booking) && !exp.coming_soon}
                            disabled={Boolean(exp.coming_soon)}
                            onChange={(e) => updateExp({ addable_to_booking: e.target.checked })}
                            className="h-4 w-4 rounded border-sage-300 text-sage-600"
                          />
                          <span>Permitir agregar durante la reserva</span>
                        </label>

                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-amber-900">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.coming_soon)}
                            onChange={(e) =>
                              updateExp({
                                coming_soon: e.target.checked,
                                addable_to_booking: e.target.checked
                                  ? false
                                  : exp.addable_to_booking,
                              })
                            }
                            className="h-4 w-4 rounded border-amber-300 text-amber-600"
                          />
                          <span>Marcar como «Próximamente» (ej. futuro servicio en lanzamiento)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ==================== GALLERY EDITOR ==================== */}
        {activeTab === 'gallery' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-ink">Fotos de la Galería Pública</h3>
              <label className="btn-luxury cursor-pointer px-4 py-2 text-xs">
                {uploadingKey === 'gal-new' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploadingKey === 'gal-new' ? 'Subiendo...' : 'Subir Nueva Foto'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isBusy}
                  onChange={(e) =>
                    handleUploadMedia(
                      e,
                      'gal-new',
                      (url) =>
                        updateField('images', [
                          ...(current.images || []),
                          {
                            id: `gal-${Date.now()}`,
                            url,
                            caption_es: 'La Font Ecolodge',
                            caption_en: 'La Font Ecolodge',
                          },
                        ]),
                      'image'
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(current.images || []).map((img, idx) => (
                <div
                  key={img.id || idx}
                  className="overflow-hidden rounded-2xl border border-sage-200 bg-cream-50"
                >
                  <img src={img.url} alt="" className="aspect-[4/3] w-full object-cover" />
                  <div className="space-y-2 p-3">
                    <input
                      type="text"
                      value={img.caption_es || ''}
                      onChange={(e) => {
                        const next = [...current.images];
                        next[idx] = { ...img, caption_es: e.target.value };
                        updateField('images', next);
                      }}
                      placeholder="Pie de foto (ES)"
                      className="input-luxury py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={img.caption_en || ''}
                      onChange={(e) => {
                        const next = [...current.images];
                        next[idx] = { ...img, caption_en: e.target.value };
                        updateField('images', next);
                      }}
                      placeholder="Caption (EN)"
                      className="input-luxury py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'images',
                          current.images.filter((_, i) => i !== idx)
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Quitar foto
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== REVIEWS & TESTIMONIALS REEL EDITOR ==================== */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {/* Section Headings */}
            <div className="grid grid-cols-1 gap-4 border-b border-sage-100 pb-5 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  value={current.eyebrow_es || ''}
                  onChange={(e) => updateField('eyebrow_es', e.target.value)}
                  placeholder="TESTIMONIOS VERIFICADOS"
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Eyebrow Label (EN)
                </label>
                <input
                  type="text"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  placeholder="VERIFIED GUEST STORIES"
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Título del Reel de Testimonios (ES)
                </label>
                <input
                  type="text"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Testimonials Reel Title (EN)
                </label>
                <input
                  type="text"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Reseñas y Videos de Testimonios ({(current.items || []).length})
                </h3>
                <p className="text-xs text-ink-muted">
                  Puedes publicar reseñas escritas, fotos de huéspedes o Reels en video corto
                  (MP4/WebM/MOV).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateField('items', [
                    ...(current.items || []),
                    {
                      id: `rev-${Date.now()}`,
                      author: 'Nuevo Huésped',
                      origin: 'Colombia',
                      rating: 10,
                      text_es: '',
                      text_en: '',
                      image_url: '',
                      video_url: '',
                    },
                  ])
                }
                className="btn-luxury px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir Testimonio / Reel</span>
              </button>
            </div>

            {(current.items || []).map((rev, idx) => {
              const updateRev = (patch) => {
                const next = [...current.items];
                next[idx] = { ...rev, ...patch };
                updateField('items', next);
              };

              return (
                <div
                  key={rev.id || idx}
                  className="space-y-4 rounded-2xl border border-sage-200 bg-cream-50 p-4 sm:p-5"
                >
                  {/* Item Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-200/70 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="font-serif text-lg font-semibold text-ink">
                        {rev.author || 'Huésped'}
                      </span>
                      {rev.video_url && (
                        <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sage-800">
                          Video Reel
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => updateField('items', moveItem(current.items, idx, -1))}
                        title="Subir posición"
                        className="rounded-lg border border-sage-200 bg-white p-1.5 text-sage-700 hover:bg-sage-50 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === current.items.length - 1}
                        onClick={() => updateField('items', moveItem(current.items, idx, 1))}
                        title="Bajar posición"
                        className="rounded-lg border border-sage-200 bg-white p-1.5 text-sage-700 hover:bg-sage-50 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'items',
                            current.items.filter((_, i) => i !== idx)
                          )
                        }
                        className="ml-2 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Optional Media Preview & Uploaders */}
                    <div className="space-y-2.5 lg:col-span-4">
                      <div className="relative flex aspect-[9/13] max-h-64 w-full items-center justify-center overflow-hidden rounded-2xl border border-sage-200 bg-white">
                        {rev.video_url ? (
                          <>
                            <video
                              key={rev.video_url}
                              src={rev.video_url}
                              poster={rev.image_url || undefined}
                              controls
                              muted
                              loop
                              playsInline
                              className="h-full w-full bg-black object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => updateRev({ video_url: '' })}
                              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow hover:bg-rose-700"
                            >
                              <X className="h-3 w-3" />
                              <span>Quitar video</span>
                            </button>
                          </>
                        ) : rev.image_url ? (
                          <>
                            <img
                              src={rev.image_url}
                              alt={rev.author || ''}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => updateRev({ image_url: '' })}
                              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow hover:bg-rose-700"
                            >
                              <X className="h-3 w-3" />
                              <span>Quitar foto</span>
                            </button>
                          </>
                        ) : (
                          <div className="p-4 text-center text-xs text-ink-muted">
                            Solo texto (opcional: sube un video Reel o foto del testimonio)
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="btn-luxury cursor-pointer justify-center px-3 py-2 text-[11px]">
                          {uploadingKey === `rev-vid-${idx}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Film className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {uploadingKey === `rev-vid-${idx}` ? 'Subiendo...' : 'Video Reel'}
                          </span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            disabled={isBusy}
                            onChange={(e) =>
                              handleUploadMedia(
                                e,
                                `rev-vid-${idx}`,
                                (url) => updateRev({ video_url: url }),
                                'any'
                              )
                            }
                            className="hidden"
                          />
                        </label>

                        <label className="btn-luxury-outline cursor-pointer justify-center bg-white px-3 py-2 text-[11px]">
                          {uploadingKey === `rev-img-${idx}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {uploadingKey === `rev-img-${idx}` ? 'Subiendo...' : 'Subir Foto'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isBusy}
                            onChange={(e) =>
                              handleUploadMedia(
                                e,
                                `rev-img-${idx}`,
                                (url) => updateRev({ image_url: url }),
                                'image'
                              )
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Review Fields */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-8">
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Huésped / Autor
                        </label>
                        <input
                          type="text"
                          value={rev.author || ''}
                          onChange={(e) => updateRev({ author: e.target.value })}
                          placeholder="Ej. Camila & Andrés M."
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Ciudad / País
                        </label>
                        <input
                          type="text"
                          value={rev.origin || ''}
                          onChange={(e) => updateRev({ origin: e.target.value })}
                          placeholder="Ej. Bogotá, Colombia"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Puntuación (1 a 10)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          max="10"
                          min="1"
                          value={rev.rating ?? 10}
                          onChange={(e) => updateRev({ rating: Number(e.target.value) || 10 })}
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="min-w-0 sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Testimonio (Español)
                        </label>
                        <textarea
                          rows={3}
                          value={rev.text_es || ''}
                          onChange={(e) => updateRev({ text_es: e.target.value })}
                          placeholder="Comentario del huésped en Español..."
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="min-w-0 sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Testimonial (English)
                        </label>
                        <textarea
                          rows={3}
                          value={rev.text_en || ''}
                          onChange={(e) => updateRev({ text_en: e.target.value })}
                          placeholder="Guest testimonial in English..."
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
