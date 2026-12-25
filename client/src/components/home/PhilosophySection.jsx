import React, { useState } from 'react';
import { Leaf, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { extractOrderedUrls } from '../admin/OrderedPhotoGalleryEditor.jsx';

export default function PhilosophySection() {
  const { pick } = useLanguage();
  const { sections } = useSite();
  const data = sections.philosophy || {};
  const highlights = (data.highlights || []).filter((h) => {
    const label = `${h?.label_es || ''} ${h?.label_en || ''}`.toLowerCase();
    return !label.includes('booking') && !label.includes('google');
  });
  const photos = extractOrderedUrls(data);
  const [activeIdx, setActiveIdx] = useState(0);
  const currentIdx = photos.length > 0 ? activeIdx % photos.length : 0;

  return (
    <section className="relative overflow-hidden bg-cream-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Editorial Text */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-sage-500" />
              <span className="section-eyebrow">{pick(data, 'eyebrow') || 'NUESTRA ESENCIA'}</span>
            </div>

            <h2 className="section-title mt-4">
              {pick(data, 'title') || 'Lujo sostenible suspendido sobre el Paisaje Cultural Cafetero'}
            </h2>

            <p className="mt-6 whitespace-pre-line text-justify text-base leading-relaxed text-ink-muted sm:text-lg">
              {pick(data, 'body')}
            </p>

            {/* Luxury Metrics Strip */}
            {highlights.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-6 border-t border-sage-200 pt-8">
                {highlights.map((item, idx) => (
                  <div key={idx} className="rounded-2xl bg-cream-100/90 p-4 border border-sage-200/60">
                    <div className="font-serif text-3xl font-semibold text-sage-700">{item.value}</div>
                    <div className="mt-1 text-xs font-medium tracking-wide text-ink-muted">
                      {pick(item, 'label')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Editorial Framed Photography (#1 Principal, #2 Secundaria, #3...) */}
          <div className="min-w-0 lg:col-span-6">
            <div className="relative">
              <div className="relative overflow-hidden rounded-[2rem] bg-cream-200/70 shadow-luxury">
                {photos.length > 0 ? (
                  <img
                    src={photos[currentIdx]}
                    alt="La Font Ecolodge — Arquitectura en armonía"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-contain"
                  />
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-sage-900 via-sage-800 to-sage-950 p-10">
                    <img
                      src="/images/brand/logo-cream.png"
                      alt="La Font Ecolodge"
                      className="h-24 w-auto object-contain opacity-40"
                    />
                  </div>
                )}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((currentIdx - 1 + photos.length) % photos.length)}
                      aria-label="Foto anterior"
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/70"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((currentIdx + 1) % photos.length)}
                      aria-label="Siguiente foto"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/70"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                  {photos.map((imgUrl, i) => (
                    <button
                      key={`${imgUrl}-${i}`}
                      type="button"
                      onClick={() => setActiveIdx(i)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                        i === currentIdx
                          ? 'border-sage-600 shadow-sm'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {photos.length <= 1 && (
                <div className="pointer-events-none absolute -bottom-5 -left-5 hidden h-28 w-28 rounded-3xl border border-sage-300/60 bg-cream-200/80 p-4 shadow-soft backdrop-blur-md sm:flex sm:items-center sm:justify-center">
                  <img
                    src="/images/brand/logo-sage.png"
                    alt="La Font seal"
                    className="h-full w-auto object-contain opacity-90"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
