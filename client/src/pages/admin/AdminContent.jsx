import React, { useEffect, useState } from 'react';
import { Save, Upload, Plus, Trash2, Loader2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';

const TABS = [
  { key: 'hero', label: 'Hero Principal' },
  { key: 'philosophy', label: 'Esencia / Historia' },
  { key: 'gastronomy', label: 'Gastronomía' },
  { key: 'experiences', label: 'Experiencias & Spa' },
  { key: 'gallery', label: 'Galería Fotográfica' },
  { key: 'reviews', label: 'Reseñas' },
];

export default function AdminContent() {
  const { refreshSiteData } = useSite();
  const [sections, setSections] = useState({});
  const [activeTab, setActiveTab] = useState('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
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

  const handleUploadImage = async (e, onUrl) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.uploadImage(file);
      onUrl(res.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await api.updateSection(activeTab, current);
      refreshSiteData();
      setMessage(`Sección "${TABS.find((t) => t.key === activeTab)?.label}" guardada y publicada.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-ink-muted">Cargando editor CMS...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="section-eyebrow">Administrador de Contenido (CMS)</span>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
            Contenido del Sitio Web
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Edita textos en Español e Inglés y actualiza fotografías en tiempo real.
          </p>
        </div>
        <button type="button" onClick={handleSave} disabled={saving} className="btn-luxury px-6 py-2.5 text-xs">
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

      <div className="rounded-3xl border border-sage-200 bg-white p-6 shadow-soft sm:p-8 space-y-6">
        {/* HERO EDITOR */}
        {activeTab === 'hero' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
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
              <div>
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
              <div>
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
              <div>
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
              <div>
                <label className="mb-1 block text-xs font-semibold text-sage-700">Subtítulo (ES)</label>
                <textarea
                  rows={3}
                  value={current.subtitle_es || ''}
                  onChange={(e) => updateField('subtitle_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-sage-700">Subtitle (EN)</label>
                <textarea
                  rows={3}
                  value={current.subtitle_en || ''}
                  onChange={(e) => updateField('subtitle_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-sage-200 bg-cream-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-ink">Imagen de Fondo del Hero</span>
                <label className="btn-luxury-outline cursor-pointer px-4 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Subiendo...' : 'Cambiar Foto Hero'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleUploadImage(e, (url) => updateField('image_url', url))}
                    className="hidden"
                  />
                </label>
              </div>
              {current.image_url && (
                <img
                  src={current.image_url}
                  alt="Hero preview"
                  className="mt-3 max-h-56 w-full rounded-xl object-cover"
                />
              )}
            </div>
          </>
        )}

        {/* PHILOSOPHY EDITOR */}
        {activeTab === 'philosophy' && (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-sage-700">Título (ES)</label>
                <input
                  type="text"
                  value={current.title_es || ''}
                  onChange={(e) => updateField('title_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-sage-700">Title (EN)</label>
                <input
                  type="text"
                  value={current.title_en || ''}
                  onChange={(e) => updateField('title_en', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-sage-700">Historia (ES)</label>
                <textarea
                  rows={5}
                  value={current.body_es || ''}
                  onChange={(e) => updateField('body_es', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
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
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Fotografía de Esencia</span>
                <label className="btn-luxury-outline cursor-pointer px-4 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Subir Foto</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleUploadImage(e, (url) => updateField('image_url', url))}
                    className="hidden"
                  />
                </label>
              </div>
              {current.image_url && (
                <img src={current.image_url} alt="" className="mt-3 max-h-52 rounded-xl object-cover" />
              )}
            </div>
          </>
        )}

        {/* GASTRONOMY EDITOR */}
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
                  <div className="md:col-span-2 flex justify-end">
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

        {/* EXPERIENCES EDITOR */}
        {activeTab === 'experiences' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Experiencias & Servicios Adicionales</h3>
              <button
                type="button"
                onClick={() =>
                  updateField('items', [
                    ...(current.items || []),
                    {
                      id: `exp-${Date.now()}`,
                      name_es: 'Nueva Experiencia',
                      name_en: 'New Experience',
                      desc_es: '',
                      desc_en: '',
                      price: 150000,
                      duration_es: '2 horas',
                      duration_en: '2 hours',
                      image_url: '/images/ecolodge/wellness-spa.jpg',
                      addable_to_booking: true,
                    },
                  ])
                }
                className="btn-luxury-outline px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Nueva Experiencia
              </button>
            </div>

            {(current.items || []).map((exp, idx) => (
              <div
                key={exp.id || idx}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-sage-200 bg-cream-50 p-4 md:grid-cols-3"
              >
                <input
                  type="text"
                  value={exp.name_es || ''}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...exp, name_es: e.target.value };
                    updateField('items', next);
                  }}
                  placeholder="Nombre ES"
                  className="input-luxury py-2 text-xs"
                />
                <input
                  type="text"
                  value={exp.name_en || ''}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...exp, name_en: e.target.value };
                    updateField('items', next);
                  }}
                  placeholder="Name EN"
                  className="input-luxury py-2 text-xs"
                />
                <input
                  type="number"
                  value={exp.price || 0}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...exp, price: Number(e.target.value) };
                    updateField('items', next);
                  }}
                  placeholder="Precio COP"
                  className="input-luxury py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={exp.desc_es || ''}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...exp, desc_es: e.target.value };
                    updateField('items', next);
                  }}
                  placeholder="Descripción ES"
                  className="input-luxury py-2 text-xs md:col-span-3"
                />
                <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={Boolean(exp.addable_to_booking)}
                      onChange={(e) => {
                        const next = [...current.items];
                        next[idx] = { ...exp, addable_to_booking: e.target.checked };
                        updateField('items', next);
                      }}
                    />
                    <span>Permitir agregar durante la reserva</span>
                  </label>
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
        )}

        {/* GALLERY EDITOR */}
        {activeTab === 'gallery' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-ink">Fotos de la Galería Pública</h3>
              <label className="btn-luxury cursor-pointer px-4 py-2 text-xs">
                <Upload className="h-4 w-4" />
                <span>{uploading ? 'Subiendo...' : 'Subir Nueva Foto'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    handleUploadImage(e, (url) =>
                      updateField('images', [
                        ...(current.images || []),
                        {
                          id: `gal-${Date.now()}`,
                          url,
                          caption_es: 'La Font Ecolodge',
                          caption_en: 'La Font Ecolodge',
                        },
                      ])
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

        {/* REVIEWS EDITOR */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Reseñas de Huéspedes</h3>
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
                    },
                  ])
                }
                className="btn-luxury-outline px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Añadir Reseña
              </button>
            </div>
            {(current.items || []).map((rev, idx) => (
              <div
                key={rev.id || idx}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-sage-200 bg-cream-50 p-4 md:grid-cols-3"
              >
                <input
                  type="text"
                  value={rev.author || ''}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...rev, author: e.target.value };
                    updateField('items', next);
                  }}
                  placeholder="Autor"
                  className="input-luxury py-2 text-xs"
                />
                <input
                  type="text"
                  value={rev.origin || ''}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...rev, origin: e.target.value };
                    updateField('items', next);
                  }}
                  placeholder="Ciudad / País"
                  className="input-luxury py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  max="10"
                  min="1"
                  value={rev.rating || 10}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...rev, rating: Number(e.target.value) };
                    updateField('items', next);
                  }}
                  placeholder="Puntuación /10"
                  className="input-luxury py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={rev.text_es || ''}
                  onChange={(e) => {
                    const next = [...current.items];
                    next[idx] = { ...rev, text_es: e.target.value };
                    updateField('items', next);
                  }}
                  placeholder="Comentario (ES)"
                  className="input-luxury py-2 text-xs md:col-span-3"
                />
                <div className="md:col-span-3 flex justify-end">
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
        )}
      </div>
    </div>
  );
}
