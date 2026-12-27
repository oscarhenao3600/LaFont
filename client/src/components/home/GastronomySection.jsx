import React, { useState } from 'react';
import { Utensils, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { extractOrderedUrls } from '../admin/OrderedPhotoGalleryEditor.jsx';

export default function GastronomySection() {
  const { pick } = useLanguage();
  const { sections } = useSite();
  const gastro = sections.gastronomy || {};
  const items = gastro.items || [];
  const photos = extractOrderedUrls(gastro);
  const [activeIdx, setActiveIdx] = useState(0);
  const currentIdx = photos.length > 0 ? activeIdx % photos.length : 0;

  return (
    <section id="gastronomia" className="bg-sage-950 py-20 text-cream-100 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Photography (#1 Principal, #2 Secundaria, #3...) */}
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/30 shadow-luxury">
              {photos.length > 0 ? (
                <img
                  src={photos[currentIdx]}
                  alt={pick(gastro, 'title') || 'Gastronomía La Font'}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-contain"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-sage-900 via-sage-950 to-black p-10">
                  <img
                    src="/images/brand/logo-cream.png"
                    alt="La Font Ecolodge"
                    className="h-24 w-auto object-contain opacity-35"
                  />
                </div>
              )}
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((currentIdx - 1 + photos.length) % photos.length)}
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/75"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((currentIdx + 1) % photos.length)}
                    aria-label="Siguiente foto"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/75"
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
                        ? 'border-gold-400 shadow-sm'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Culinary Narrative & Highlights */}
          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Utensils className="h-4 w-4 text-gold-400" />
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-400">
                {pick(gastro, 'eyebrow') || 'GASTRONOMÍA DE ORIGEN'}
              </span>
            </div>

            <h2 className="mt-4 font-serif text-3xl font-medium leading-[1.12] text-white sm:text-4xl lg:text-5xl">
              {pick(gastro, 'title')}
            </h2>

            <p className="mt-5 whitespace-pre-line text-justify text-base leading-relaxed text-cream-200/80 sm:text-lg">
              {pick(gastro, 'description')}
            </p>

            <div className="mt-8 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition-colors hover:border-gold-400/40 hover:bg-white/[0.07]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-xl font-medium text-white">
                      {pick(item, 'name')}
                    </h3>
                    {pick(item, 'tag') && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/20 px-3 py-0.5 text-[11px] font-medium text-gold-400">
                        <Sparkles className="h-3 w-3" />
                        {pick(item, 'tag')}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-line text-justify text-sm leading-relaxed text-cream-200/75">
                    {pick(item, 'desc')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
