import React, { useState } from 'react';
import {
  Upload,
  Loader2,
  Star,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ImagePlus,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { resolveMediaUrl } from '../../utils/format.js';

export function getPhotoRankLabel(index) {
  if (index === 0) return '1 · Principal';
  if (index === 1) return '2 · Secundaria';
  return `${index + 1}ª Foto`;
}

const isRemovedDemoImage = (url) =>
  typeof url === 'string' && url.trim().toLowerCase().includes('/images/ecolodge/');

export function extractOrderedUrls(sectionOrItem, fallbackUrl = '') {
  const fromArray = Array.isArray(sectionOrItem?.images)
    ? sectionOrItem.images
        .filter((u) => typeof u === 'string' && u.trim() && !isRemovedDemoImage(u))
        .map((u) => resolveMediaUrl(u))
        .filter(Boolean)
    : [];
  if (fromArray.length > 0) return fromArray;
  if (
    typeof sectionOrItem?.image_url === 'string' &&
    sectionOrItem.image_url.trim() &&
    !isRemovedDemoImage(sectionOrItem.image_url)
  ) {
    const resolved = resolveMediaUrl(sectionOrItem.image_url);
    if (resolved) return [resolved];
  }
  return fallbackUrl && !isRemovedDemoImage(fallbackUrl) ? [resolveMediaUrl(fallbackUrl)] : [];
}

/**
 * Reusable photo gallery manager with explicit rank selection:
 * - #1 Principal (Portada), #2 Secundaria, #3, #4...
 * - Supports either string[] (`mode="urls"`) or `{ id, url, caption_es, caption_en }[]` (`mode="objects"`).
 * - Multi-file upload, direct position `<select>`, 1-click "Hacer Principal", arrows, and desktop drag & drop.
 */
export default function OrderedPhotoGalleryEditor({
  title = 'Fotografías (Orden: Principal, Secundaria y siguientes)',
  helperText = 'Sube una o varias fotos (JPG, PNG o WebP, máx. 8 MB c/u) y elige cuál es la 1 · Principal, 2 · Secundaria, 3ª, etc.',
  items = [],
  onChange,
  mode = 'urls', // 'urls' | 'objects'
  compact = false,
  onError,
}) {
  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragIndex, setDragIndex] = useState(null);

  const normalized = Array.isArray(items) ? items : [];

  const getUrl = (entry) =>
    resolveMediaUrl(mode === 'objects' ? entry?.url || '' : String(entry || ''));

  const moveToPosition = (fromIdx, toIdx) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= normalized.length ||
      toIdx >= normalized.length
    ) {
      return;
    }
    const next = [...normalized];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  };

  const removeAt = (idx) => {
    onChange(normalized.filter((_, i) => i !== idx));
  };

  const updateCaption = (idx, field, val) => {
    if (mode !== 'objects') return;
    const next = [...normalized];
    next[idx] = { ...next[idx], [field]: val };
    onChange(next);
  };

  const handleFilesSelected = async (e) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    setUploadingCount(fileList.length);
    if (onError) onError('');

    const uploadedEntries = [];
    try {
      for (const file of fileList) {
        const res = await api.uploadImage(file);
        if (mode === 'objects') {
          uploadedEntries.push({
            id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            url: res.url,
            caption_es: '',
            caption_en: '',
            description_es: '',
            description_en: '',
          });
        } else {
          uploadedEntries.push(res.url);
        }
      }
      if (uploadedEntries.length > 0) {
        onChange([...normalized, ...uploadedEntries]);
      }
    } catch (err) {
      if (uploadedEntries.length > 0) {
        onChange([...normalized, ...uploadedEntries]);
      }
      if (onError) onError(err.message || 'Error al subir una de las fotografías.');
    } finally {
      setUploadingCount(0);
      e.target.value = '';
    }
  };

  const isUploading = uploadingCount > 0;

  return (
    <div className="rounded-2xl border border-sage-200 bg-cream-50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-ink sm:text-sm">{title}</h3>
          {helperText && (
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{helperText}</p>
          )}
        </div>

        <label className="btn-luxury shrink-0 cursor-pointer px-4 py-2 text-xs">
          {isUploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          <span>
            {isUploading
              ? `Subiendo (${uploadingCount})...`
              : normalized.length > 0
                ? 'Subir Más Fotos'
                : 'Subir Fotografías'}
          </span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={isUploading}
            onChange={handleFilesSelected}
            className="hidden"
          />
        </label>
      </div>

      {normalized.length === 0 ? (
        <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-sage-300 py-7 text-xs text-ink-muted">
          <ImagePlus className="h-4 w-4 shrink-0" />
          <span>Aún no hay fotografías cargadas en este apartado.</span>
        </div>
      ) : (
        <div
          className={`mt-4 grid grid-cols-1 gap-3.5 ${
            compact
              ? 'sm:grid-cols-2'
              : mode === 'objects'
                ? 'sm:grid-cols-2 lg:grid-cols-3'
                : 'sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {normalized.map((entry, idx) => {
            const url = getUrl(entry);
            const isPrimary = idx === 0;
            const isSecondary = idx === 1;

            return (
              <div
                key={mode === 'objects' ? entry.id || `${url}-${idx}` : `${url}-${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    moveToPosition(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white transition-all ${
                  isPrimary
                    ? 'border-amber-400 ring-2 ring-amber-400/40 shadow-md'
                    : isSecondary
                      ? 'border-sage-400 shadow-soft'
                      : 'border-sage-200'
                }`}
              >
                {/* Thumbnail + Rank Badge + Quick Make-Primary */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-sage-100">
                  <img src={url} alt={getPhotoRankLabel(idx)} className="h-full w-full object-cover" />

                  <span
                    className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                      isPrimary
                        ? 'bg-amber-500 text-white'
                        : isSecondary
                          ? 'bg-sage-700 text-white'
                          : 'bg-black/70 text-white backdrop-blur-sm'
                    }`}
                  >
                    {isPrimary && <Star className="h-3 w-3 fill-current" />}
                    <span>{getPhotoRankLabel(idx)}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    title="Eliminar fotografía"
                    aria-label="Eliminar fotografía"
                    className="absolute right-2 top-2 rounded-full bg-rose-600/95 p-1.5 text-white shadow transition-colors hover:bg-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  {!isPrimary && (
                    <button
                      type="button"
                      onClick={() => moveToPosition(idx, 0)}
                      className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-amber-800 shadow transition-colors hover:bg-amber-50"
                    >
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      <span>Elegir Principal</span>
                    </button>
                  )}
                </div>

                {/* Explicit Position Selector + Left/Right Reorder */}
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <div className="flex items-center gap-1.5">
                    <div className="min-w-0 flex-1">
                      <select
                        aria-label="Seleccionar orden de la foto"
                        value={idx}
                        onChange={(e) => moveToPosition(idx, Number(e.target.value))}
                        className="input-luxury min-h-[2.25rem] py-1.5 text-xs font-semibold"
                      >
                        {normalized.map((_, optIdx) => (
                          <option key={optIdx} value={optIdx}>
                            Posición: {getPhotoRankLabel(optIdx)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveToPosition(idx, idx - 1)}
                      title="Mover antes"
                      aria-label="Mover antes"
                      className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-sage-200 bg-cream-50 text-sage-700 transition-colors hover:bg-sage-100 disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === normalized.length - 1}
                      onClick={() => moveToPosition(idx, idx + 1)}
                      title="Mover después"
                      aria-label="Mover después"
                      className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-sage-200 bg-cream-50 text-sage-700 transition-colors hover:bg-sage-100 disabled:opacity-30"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Bilingual Captions & Descriptions when mode === 'objects' (Gallery) */}
                  {mode === 'objects' && (
                    <div className="mt-1 space-y-2 border-t border-sage-100 pt-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Título corto del momento (ES)
                        </label>
                        <input
                          type="text"
                          value={entry.caption_es || ''}
                          onChange={(e) => updateCaption(idx, 'caption_es', e.target.value)}
                          placeholder="Ej. Senderos y jardines de La Font"
                          className="input-luxury min-h-[2.1rem] py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Short moment title (EN)
                        </label>
                        <input
                          type="text"
                          value={entry.caption_en || ''}
                          onChange={(e) => updateCaption(idx, 'caption_en', e.target.value)}
                          placeholder="e.g. Trails & gardens at La Font"
                          className="input-luxury min-h-[2.1rem] py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Descripción de la foto (ES · debajo del recuadro)
                        </label>
                        <textarea
                          rows={3}
                          value={entry.description_es || ''}
                          onChange={(e) => updateCaption(idx, 'description_es', e.target.value)}
                          placeholder="Describe brevemente lo vivido en esta fotografía..."
                          className="input-luxury py-1.5 text-xs leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-sage-700">
                          Photo description (EN · below card)
                        </label>
                        <textarea
                          rows={3}
                          value={entry.description_en || ''}
                          onChange={(e) => updateCaption(idx, 'description_en', e.target.value)}
                          placeholder="Briefly describe the moment captured in this photo..."
                          className="input-luxury py-1.5 text-xs leading-relaxed"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
