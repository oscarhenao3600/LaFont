import React, { useEffect, useState } from 'react';
import {
  Save,
  Upload,
  Plus,
  Trash2,
  Loader2,
  Film,
  ArrowUp,
  ArrowDown,
  X,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';
import { resolveMediaUrl } from '../../utils/format.js';
import OrderedPhotoGalleryEditor, {
  extractOrderedUrls,
} from '../../components/admin/OrderedPhotoGalleryEditor.jsx';

const HERO_DEMO_VIDEO_URL = '/videos/hero-demo.mp4';

const TABS = [
  { key: 'hero', label: 'Hero & Video Inicio' },
  { key: 'philosophy', label: 'Esencia / Historia' },
  { key: 'cabins', label: 'Cabañas (Títulos)' },
  { key: 'gastronomy', label: 'Gastronomía' },
  { key: 'experiences', label: 'Servicios Adicionales (Reel)' },
  { key: 'gallery', label: 'Galería Fotográfica' },
  { key: 'reviews', label: 'Reseñas & Testimonios (Reel)' },
  { key: 'policies', label: 'Ubicación & Políticas' },
];

export default function AdminContent() {
  const { refreshSiteData } = useSite();
  const [sections, setSections] = useState({});
  const [activeTab, setActiveTab] = useState('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [heroVideoPreviewError, setHeroVideoPreviewError] = useState(false);
  const [mobileVideoPreviewError, setMobileVideoPreviewError] = useState(false);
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
    if (field === 'video_url') setHeroVideoPreviewError(false);
    if (field === 'video_mobile_url') setMobileVideoPreviewError(false);
    setSections((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], [field]: value },
    }));
  };

  const persistHeroPatch = async (patch, successMsg) => {
    const nextHero = { ...(sections.hero || {}), ...patch };
    setSections((prev) => ({ ...prev, hero: nextHero }));
    setSaving(true);
    setError('');
    try {
      const saved = await api.updateSection('hero', nextHero);
      if (saved?.section) {
        setSections((prev) => ({ ...prev, hero: saved.section }));
      }
      await refreshSiteData();
      if (successMsg) setMessage(successMsg);
    } catch (err) {
      setError(err.message || 'No se pudo publicar el video automáticamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadMedia = async (e, keyId, onUploaded, mode = 'any') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(keyId);
    setUploadProgress(0);
    setError('');
    setMessage('');
    try {
      const res =
        mode === 'image'
          ? await api.uploadImage(file)
          : await api.uploadMedia(file, {
              onProgress: (pct) => setUploadProgress(pct),
            });
      await onUploaded(res.url, res.mediaType || 'image');
    } catch (err) {
      setError(err.message || 'No se pudo subir el archivo.');
    } finally {
      setUploadingKey('');
      setUploadProgress(0);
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
      const hadHeroVideoInput =
        activeTab === 'hero' && Boolean(String(current.video_url || '').trim());
      const saved = await api.updateSection(activeTab, current);
      if (saved?.section) {
        setSections((prev) => ({ ...prev, [activeTab]: saved.section }));
        if (hadHeroVideoInput && !saved.section.video_url) {
          setError(
            'La URL del video ingresada no es válida. Sube un archivo MP4/WebM o usa una ruta directa (/videos/..., /api/uploads/... o https://...).'
          );
          await refreshSiteData();
          return;
        }
      }
      await refreshSiteData();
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
                    <div className="flex flex-wrap items-center gap-2">
                      {current.video_url !== HERO_DEMO_VIDEO_URL && (
                        <button
                          type="button"
                          disabled={isBusy || saving}
                          onClick={() => {
                            setHeroVideoPreviewError(false);
                            persistHeroPatch(
                              { video_url: HERO_DEMO_VIDEO_URL },
                              'Video de demostración activado y publicado en el inicio.'
                            );
                          }}
                          className="btn-luxury-outline px-3 py-2 text-xs"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Usar Video Demo</span>
                        </button>
                      )}
                      <label className="btn-luxury cursor-pointer px-4 py-2 text-xs">
                        {uploadingKey === 'hero-video' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {uploadingKey === 'hero-video'
                            ? uploadProgress >= 95
                              ? 'Optimizando MP4...'
                              : uploadProgress > 0
                                ? `Subiendo ${uploadProgress}%...`
                                : 'Subiendo...'
                            : 'Subir Video MP4'}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/x-m4v,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov"
                          disabled={isBusy}
                          onChange={(e) =>
                            handleUploadMedia(
                              e,
                              'hero-video',
                              async (url) => {
                                setHeroVideoPreviewError(false);
                                await persistHeroPatch(
                                  { video_url: url },
                                  'Video de fondo subido y publicado automáticamente en el inicio.'
                                );
                              },
                              'any'
                            )
                          }
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                    Toma aérea o ambiental corta en bucle (ideal 10–25 seg, MP4/WebM/MOV hasta 60
                    MB). Al subir un video se publica de inmediato sin sonido en la portada.
                  </p>

                  <div className="mt-3 min-w-0">
                    <input
                      type="text"
                      placeholder="O pega URL directa del video (.mp4 / .webm) y pulsa Publicar Cambios"
                      value={current.video_url || ''}
                      onChange={(e) => updateField('video_url', e.target.value)}
                      className="input-luxury py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                {current.video_url ? (
                  <div className="relative mt-3 overflow-hidden rounded-xl border border-sage-200 bg-black">
                    <video
                      key={resolveMediaUrl(current.video_url)}
                      src={resolveMediaUrl(current.video_url)}
                      poster={extractOrderedUrls(current)[0] || undefined}
                      controls
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadedData={() => setHeroVideoPreviewError(false)}
                      onError={() => setHeroVideoPreviewError(true)}
                      className="aspect-video w-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={saving || isBusy}
                      onClick={() => {
                        setHeroVideoPreviewError(false);
                        persistHeroPatch(
                          { video_url: '' },
                          'Video principal retirado. Se mostrará la fotografía del Hero.'
                        );
                      }}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow hover:bg-rose-700"
                    >
                      <X className="h-3 w-3" />
                      <span>Quitar video</span>
                    </button>
                    {heroVideoPreviewError && (
                      <div className="bg-rose-950/95 px-3 py-2 text-[11px] text-rose-100">
                        No se pudo reproducir esta URL de video. Sube un archivo MP4/WebM (H.264) o
                        verifica que el enlace termine directamente en <code>.mp4</code> o{' '}
                        <code>.webm</code>.
                      </div>
                    )}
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
                          ? uploadProgress >= 95
                            ? 'Optimizando MP4...'
                            : uploadProgress > 0
                              ? `Subiendo ${uploadProgress}%...`
                              : 'Subiendo...'
                          : 'Subir Video Móvil'}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/x-m4v,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov"
                        disabled={isBusy}
                        onChange={(e) =>
                          handleUploadMedia(
                            e,
                            'hero-video-mobile',
                            async (url) => {
                              setMobileVideoPreviewError(false);
                              await persistHeroPatch(
                                { video_mobile_url: url },
                                'Video vertical para celulares subido y publicado en el inicio.'
                              );
                            },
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
                      key={resolveMediaUrl(current.video_mobile_url)}
                      src={resolveMediaUrl(current.video_mobile_url)}
                      controls
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadedData={() => setMobileVideoPreviewError(false)}
                      onError={() => setMobileVideoPreviewError(true)}
                      className="mx-auto max-h-52 w-auto object-contain"
                    />
                    <button
                      type="button"
                      disabled={saving || isBusy}
                      onClick={() => {
                        setMobileVideoPreviewError(false);
                        persistHeroPatch(
                          { video_mobile_url: '' },
                          'Video móvil retirado. En celulares se usará el video principal.'
                        );
                      }}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow hover:bg-rose-700"
                    >
                      <X className="h-3 w-3" />
                      <span>Quitar</span>
                    </button>
                    {mobileVideoPreviewError && (
                      <div className="bg-rose-950/95 px-3 py-2 text-[11px] text-rose-100">
                        No se pudo reproducir el video móvil. Verifica que sea un archivo MP4/WebM
                        válido.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-center rounded-xl border border-dashed border-sage-300 py-8 text-xs text-ink-muted">
                    Usando automáticamente el video o imagen principal en móviles.
                  </div>
                )}
              </div>
            </div>

            {/* Ordered Hero Fallback / Slideshow Photos */}
            <OrderedPhotoGalleryEditor
              title="Fotografías del Hero (1 · Principal, 2 · Secundaria y siguientes)"
              helperText="La 1 · Principal se usa como portada inmediata mientras carga el video (o como foto principal si no hay video). Si subes varias fotos y no tienes video activo, el Hero las alternará en el orden que definas."
              items={extractOrderedUrls(current)}
              onChange={(nextUrls) =>
                setSections((prev) => ({
                  ...prev,
                  hero: {
                    ...prev.hero,
                    images: nextUrls,
                    image_url: nextUrls[0] || '',
                  },
                }))
              }
              onError={setError}
            />
          </>
        )}

        {/* ==================== PHILOSOPHY EDITOR ==================== */}
        {activeTab === 'philosophy' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  placeholder="NUESTRA ESENCIA"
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
                  placeholder="OUR ESSENCE"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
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

            <OrderedPhotoGalleryEditor
              title="Fotografías de Esencia / Historia (1 · Principal, 2 · Secundaria y siguientes)"
              helperText="Sube una o varias fotos para la sección Nuestra Esencia y selecciona cuál es la 1 · Principal, cuál la 2 · Secundaria y las siguientes."
              items={extractOrderedUrls(current)}
              onChange={(nextUrls) =>
                setSections((prev) => ({
                  ...prev,
                  philosophy: {
                    ...prev.philosophy,
                    images: nextUrls,
                    image_url: nextUrls[0] || '',
                  },
                }))
              }
              onError={setError}
            />
          </>
        )}

        {/* ==================== CABINS SECTION HEADERS EDITOR ==================== */}
        {activeTab === 'cabins' && (
          <div className="space-y-4">
            <p className="text-xs text-ink-muted">
              Edita la etiqueta superior, el título principal y la descripción introductoria de la
              sección pública de Cabañas (en Español e Inglés). Para crear o editar cada cabaña
              individual ve al menú <strong>Cabañas</strong>.
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  placeholder="ALOJAMIENTOS DE AUTOR"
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
                  placeholder="SIGNATURE ACCOMMODATIONS"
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
                  placeholder="Refugios diseñados para el descanso profundo"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Main Title (EN)
                </label>
                <input
                  type="text"
                  placeholder="Sanctuaries crafted for deep rest"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Subtítulo / Descripción (ES)
                </label>
                <textarea
                  rows={3}
                  placeholder="Cada cabaña combina privacidad absoluta..."
                  value={current.subtitle_es || ''}
                  onChange={(e) => updateField('subtitle_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Subtitle / Description (EN)
                </label>
                <textarea
                  rows={3}
                  placeholder="Every cabin blends total privacy..."
                  value={current.subtitle_en || ''}
                  onChange={(e) => updateField('subtitle_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== GASTRONOMY EDITOR ==================== */}
        {activeTab === 'gastronomy' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  placeholder="GASTRONOMÍA DE ORIGEN"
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
                  placeholder="ORIGIN GASTRONOMY"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">Título (ES)</label>
                <input
                  type="text"
                  placeholder="Título ES"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">Title (EN)</label>
                <input
                  type="text"
                  placeholder="Title EN"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Descripción (ES)
                </label>
                <textarea
                  rows={3}
                  placeholder="Descripción ES"
                  value={current.description_es || ''}
                  onChange={(e) => updateField('description_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Description (EN)
                </label>
                <textarea
                  rows={3}
                  placeholder="Description EN"
                  value={current.description_en || ''}
                  onChange={(e) => updateField('description_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>

            <OrderedPhotoGalleryEditor
              title="Fotografías de Gastronomía (1 · Principal, 2 · Secundaria y siguientes)"
              helperText="Sube fotos de desayunos, cenas o café de origen y elige cuál será la 1 · Principal, cuál la 2 · Secundaria y el orden de las demás."
              items={extractOrderedUrls(current)}
              onChange={(nextUrls) =>
                setSections((prev) => ({
                  ...prev,
                  gastronomy: {
                    ...prev.gastronomy,
                    images: nextUrls,
                    image_url: nextUrls[0] || '',
                  },
                }))
              }
              onError={setError}
            />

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
                      image_url: '',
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

                  {/* Layout: Top Form Fields + Video Reel & Ordered Photos Below */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Optional Short Video Column */}
                    <div className="space-y-2.5 lg:col-span-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          Video Reel (Opcional)
                        </span>
                        <label className="btn-luxury cursor-pointer justify-center px-3 py-1.5 text-[11px]">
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
                      </div>

                      <div className="relative flex aspect-[9/14] max-h-64 w-full items-center justify-center overflow-hidden rounded-2xl border border-sage-200 bg-sage-950">
                        {exp.video_url ? (
                          <>
                            <video
                              key={resolveMediaUrl(exp.video_url)}
                              src={resolveMediaUrl(exp.video_url)}
                              poster={extractOrderedUrls(exp)[0] || undefined}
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
                        ) : (
                          <div className="p-4 text-center text-xs text-cream-200/75">
                            Sin video corto (se mostrarán las fotografías del servicio en el orden
                            seleccionado abajo).
                          </div>
                        )}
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

                  {/* Ordered Photos for this Service (1 · Principal, 2 · Secundaria, 3ª...) */}
                  <OrderedPhotoGalleryEditor
                    title={`Fotografías de "${exp.name_es || 'este servicio'}" (1 · Principal, 2 · Secundaria y siguientes)`}
                    helperText="La 1 · Principal será la portada en el Reel; si agregas foto 2 · Secundaria y siguientes, los huéspedes podrán verlas al abrir este servicio."
                    items={extractOrderedUrls(exp)}
                    onChange={(nextUrls) =>
                      updateExp({
                        images: nextUrls,
                        image_url: nextUrls[0] || '',
                      })
                    }
                    onError={setError}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* ==================== GALLERY EDITOR ==================== */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 border-b border-sage-100 pb-5 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  placeholder="GALERÍA"
                  value={current.eyebrow_es || ''}
                  onChange={(e) => updateField('eyebrow_es', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Eyebrow Label (EN)
                </label>
                <input
                  type="text"
                  placeholder="GALLERY"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Título de la Galería (ES)
                </label>
                <input
                  type="text"
                  placeholder="Postales de tranquilidad en Buenavista"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Gallery Title (EN)
                </label>
                <input
                  type="text"
                  placeholder="Postcards of stillness in Buenavista"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury py-2 text-xs"
                />
              </div>
            </div>

            <OrderedPhotoGalleryEditor
              mode="objects"
              title="Fotos de la Galería Pública (1 · Principal Destacada, 2 · Secundaria y siguientes)"
              helperText="Selecciona cuál fotografía va como 1 · Principal (destacada en tamaño grande panorámico), cuál como 2 · Secundaria y el orden exacto del resto de la galería."
              items={current.images || []}
              onChange={(nextImages) => updateField('images', nextImages)}
              onError={setError}
            />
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
                      author: '',
                      origin: '',
                      rating: 10,
                      date: '',
                      headline_es: '',
                      headline_en: '',
                      text_es: '',
                      text_en: '',
                      image_url: '',
                      video_url: '',
                      hide_card_overlay: false,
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
                    {/* Optional Video Reel Preview & Uploader */}
                    <div className="space-y-2.5 lg:col-span-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          Video Reel (Opcional)
                        </span>
                        <label className="btn-luxury cursor-pointer justify-center px-3 py-1.5 text-[11px]">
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
                      </div>

                      <div className="relative flex aspect-[9/13] max-h-60 w-full items-center justify-center overflow-hidden rounded-2xl border border-sage-200 bg-white">
                        {rev.video_url ? (
                          <>
                            <video
                              key={resolveMediaUrl(rev.video_url)}
                              src={resolveMediaUrl(rev.video_url)}
                              poster={extractOrderedUrls(rev)[0] || undefined}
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
                        ) : (
                          <div className="p-4 text-center text-xs text-ink-muted">
                            Sin video Reel (opcional: sube un video corto aquí o fotografías abajo).
                          </div>
                        )}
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

                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Fecha del comentario (opcional)
                        </label>
                        <input
                          type="text"
                          value={rev.date || ''}
                          onChange={(e) => updateRev({ date: e.target.value })}
                          placeholder="Ej. 6 de mayo de 2025"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Titular corto (ES · opcional)
                        </label>
                        <input
                          type="text"
                          value={rev.headline_es || ''}
                          onChange={(e) => updateRev({ headline_es: e.target.value })}
                          placeholder="Ej. Un remanso de paz"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Short Headline (EN · optional)
                        </label>
                        <input
                          type="text"
                          value={rev.headline_en || ''}
                          onChange={(e) => updateRev({ headline_en: e.target.value })}
                          placeholder="e.g. A haven of peace"
                          className="input-luxury py-2 text-xs"
                        />
                      </div>

                      <div className="min-w-0 sm:col-span-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={Boolean(rev.hide_card_overlay)}
                            onChange={(e) => updateRev({ hide_card_overlay: e.target.checked })}
                            className="h-4 w-4 rounded border-sage-300 text-sage-600"
                          />
                          <span>
                            Mi imagen o video ya incluye la reseña incrustada (ocultar tarjeta blanca
                            flotante)
                          </span>
                        </label>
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

                  {/* Ordered Photos for this Testimonial (Optional: 1 · Principal, 2 · Secundaria...) */}
                  <OrderedPhotoGalleryEditor
                    title={`Fotografías de "${rev.author || 'este testimonio'}" (Opcional: 1 · Principal, 2 · Secundaria...)`}
                    helperText="Opcional: sube fotografías de este testimonio y elige cuál es la 1 · Principal, la 2 · Secundaria y siguientes."
                    items={extractOrderedUrls(rev)}
                    onChange={(nextUrls) =>
                      updateRev({
                        images: nextUrls,
                        image_url: nextUrls[0] || '',
                      })
                    }
                    onError={setError}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* ==================== LOCATION & POLICIES EDITOR ==================== */}
        {activeTab === 'policies' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 border-b border-sage-100 pb-5 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Etiqueta Superior (ES)
                </label>
                <input
                  type="text"
                  placeholder="INFORMACIÓN PRÁCTICA"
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
                  placeholder="PRACTICAL INFORMATION"
                  value={current.eyebrow_en || ''}
                  onChange={(e) => updateField('eyebrow_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Título de Ubicación & Políticas (ES)
                </label>
                <input
                  type="text"
                  placeholder="Ubicación & Políticas de Estadía"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Location & Policies Title (EN)
                </label>
                <input
                  type="text"
                  placeholder="Location & Stay Policies"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Nota de Conserjería inferior (ES · opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="¿Necesitas traslado privado desde el Aeropuerto El Edén..."
                  value={current.concierge_note_es || ''}
                  onChange={(e) => updateField('concierge_note_es', e.target.value)}
                  className="input-luxury text-xs"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-sage-700">
                  Bottom Concierge Note (EN · optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Need private airport transfer from El Edén..."
                  value={current.concierge_note_en || ''}
                  onChange={(e) => updateField('concierge_note_en', e.target.value)}
                  className="input-luxury text-xs"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">
                  Tarjetas de Políticas de Estadía ({(current.rules || []).length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateField('rules', [
                      ...(current.rules || []),
                      {
                        title_es: 'Nueva Política',
                        title_en: 'New Policy',
                        body_es: '',
                        body_en: '',
                      },
                    ])
                  }
                  className="btn-luxury-outline px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Añadir Política
                </button>
              </div>

              {(current.rules || []).map((rule, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-sage-200 bg-cream-50 p-4 md:grid-cols-2"
                >
                  <input
                    type="text"
                    value={rule.title_es || ''}
                    onChange={(e) => {
                      const next = [...current.rules];
                      next[idx] = { ...rule, title_es: e.target.value };
                      updateField('rules', next);
                    }}
                    placeholder="Título ES"
                    className="input-luxury py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={rule.title_en || ''}
                    onChange={(e) => {
                      const next = [...current.rules];
                      next[idx] = { ...rule, title_en: e.target.value };
                      updateField('rules', next);
                    }}
                    placeholder="Title EN"
                    className="input-luxury py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={rule.body_es || ''}
                    onChange={(e) => {
                      const next = [...current.rules];
                      next[idx] = { ...rule, body_es: e.target.value };
                      updateField('rules', next);
                    }}
                    placeholder="Descripción ES"
                    className="input-luxury py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={rule.body_en || ''}
                    onChange={(e) => {
                      const next = [...current.rules];
                      next[idx] = { ...rule, body_en: e.target.value };
                      updateField('rules', next);
                    }}
                    placeholder="Description EN"
                    className="input-luxury py-2 text-xs"
                  />
                  <div className="flex justify-end md:col-span-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'rules',
                          current.rules.filter((_, i) => i !== idx)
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
          </div>
        )}
      </div>
    </div>
  );
}
