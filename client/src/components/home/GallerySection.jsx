import React, { useState } from 'react';
import { Camera, X, Expand, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';

export default function GallerySection() {
  const { lang, pick } = useLanguage();
  const { sections } = useSite();
  const gallery = sections.gallery || {};
  const images = gallery.images || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (images.length === 0) return null;

  const currentIdx = activeIdx % images.length;
  const activeImage = images[currentIdx];
  const activeCaption = pick(activeImage, 'caption');
  const activeDescription = pick(activeImage, 'description');

  const goPrev = () => setActiveIdx((currentIdx - 1 + images.length) % images.length);
  const goNext = () => setActiveIdx((currentIdx + 1) % images.length);

  return (
    <section id="galeria" className="bg-sage-950 py-20 text-cream-100 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Main Featured Photo + Thumbnails Strip Below (Gastronomy Showcase Style) */}
          <div className="min-w-0 lg:col-span-7">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/35 shadow-luxury">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={activeCaption || 'Ampliar fotografía'}
                className="block w-full focus:outline-none"
              >
                <img
                  key={activeImage.url}
                  src={activeImage.url}
                  alt={activeCaption || 'La Font Ecolodge'}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-contain"
                />
              </button>

              {/* Expand Lightbox Button */}
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={lang === 'en' ? 'Expand photo' : 'Ampliar fotografía'}
                className="absolute right-4 top-4 rounded-full bg-black/55 p-2.5 text-white backdrop-blur-md transition-colors hover:bg-black/80"
              >
                <Expand className="h-4 w-4" />
              </button>

              {/* Photo Counter Pill */}
              {images.length > 1 && (
                <span className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-cream-100 backdrop-blur-md">
                  {currentIdx + 1} / {images.length}
                </span>
              )}

              {/* Prev / Next Arrows */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={lang === 'en' ? 'Previous photo' : 'Foto anterior'}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2.5 text-white backdrop-blur-md transition-colors hover:bg-black/80"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={lang === 'en' ? 'Next photo' : 'Siguiente foto'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2.5 text-white backdrop-blur-md transition-colors hover:bg-black/80"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails Strip Below Main Photo */}
            {images.length > 1 && (
              <div className="no-scrollbar mt-4 flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={img.id || `${img.url}-${i}`}
                    type="button"
                    onClick={() => setActiveIdx(i)}
                    aria-label={`Ver fotografía ${i + 1}`}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 bg-black/30 transition-all sm:h-20 sm:w-28 ${
                      i === currentIdx
                        ? 'border-gold-400 opacity-100 shadow-sm'
                        : 'border-white/10 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={pick(img, 'caption') || `Foto ${i + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Editorial Header + Individual Experience Description for Selected Photo */}
          <div className="min-w-0 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-gold-400" />
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-400">
                {pick(gallery, 'eyebrow') || 'GALERÍA'}
              </span>
            </div>

            <h2 className="mt-4 font-serif text-3xl font-medium leading-[1.12] text-white sm:text-4xl lg:text-5xl">
              {pick(gallery, 'title') || 'Momentos en La Font Ecolodge'}
            </h2>

            {pick(gallery, 'description') && (
              <p className="mt-4 whitespace-pre-line text-justify text-sm leading-relaxed text-cream-200/85 sm:text-base">
                {pick(gallery, 'description')}
              </p>
            )}

            {/* Active Photo Story / Experience Description */}
            <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.05] p-6 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'en'
                      ? `Moment ${currentIdx + 1} of ${images.length}`
                      : `Momento ${currentIdx + 1} de ${images.length}`}
                  </span>
                </span>

                {images.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={lang === 'en' ? 'Previous photo' : 'Foto anterior'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-cream-100 transition-colors hover:border-gold-400 hover:text-gold-400"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={lang === 'en' ? 'Next photo' : 'Siguiente foto'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-cream-100 transition-colors hover:border-gold-400 hover:text-gold-400"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {activeCaption ? (
                <p className="mt-4 font-serif text-xl font-medium leading-snug text-white sm:text-2xl">
                  {activeCaption}
                </p>
              ) : (
                <p className="mt-4 text-sm italic leading-relaxed text-cream-200/65">
                  {lang === 'en'
                    ? 'Select any thumbnail to explore each moment lived at La Font Ecolodge.'
                    : 'Explora cada miniatura para descubrir los momentos vividos en La Font Ecolodge.'}
                </p>
              )}
            </div>

            {/* Per-Photo Experience Description (below the Moment card) */}
            {activeDescription && (
              <p className="mt-5 whitespace-pre-line text-justify text-sm leading-relaxed text-cream-100/90 sm:text-base">
                {activeDescription}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Cerrar imagen"
            className="absolute right-5 top-5 z-10 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/30"
          >
            <X className="h-6 w-6" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Imagen anterior"
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/30 sm:left-6"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="Siguiente imagen"
                className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/30 sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] max-w-5xl flex-col items-center overflow-hidden rounded-2xl"
          >
            <img
              src={activeImage.url}
              alt={activeCaption || 'La Font Ecolodge'}
              className="max-h-[76vh] w-auto rounded-2xl object-contain"
            />
            <div className="mt-4 max-w-3xl text-center">
              {activeCaption && (
                <p className="font-serif text-lg font-medium text-white">{activeCaption}</p>
              )}
              {activeDescription && (
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-cream-100/90">
                  {activeDescription}
                </p>
              )}
              <span className="mt-2 inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs text-cream-200">
                {currentIdx + 1} / {images.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
