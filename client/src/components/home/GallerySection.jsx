import React, { useState } from 'react';
import { X, Expand } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';

export default function GallerySection() {
  const { pick } = useLanguage();
  const { sections } = useSite();
  const gallery = sections.gallery || {};
  const images = gallery.images || [];
  const [selected, setSelected] = useState(null);

  if (images.length === 0) return null;

  return (
    <section id="galeria" className="bg-cream-100/70 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">{pick(gallery, 'eyebrow') || 'GALERÍA'}</span>
          <h2 className="section-title mt-3">{pick(gallery, 'title')}</h2>
        </div>

        {/* Editorial Responsive Bento Grid */}
        <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setSelected(img)}
              className={`group relative overflow-hidden rounded-3xl bg-sage-100 text-left focus:outline-none focus:ring-2 focus:ring-sage-500 ${
                idx === 0 ? 'sm:col-span-2 lg:col-span-2 lg:aspect-[16/9]' : 'aspect-[4/3]'
              }`}
            >
              <img
                src={img.url}
                alt={pick(img, 'caption') || 'La Font Ecolodge'}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <p className="text-sm font-medium text-white drop-shadow-sm">
                  {pick(img, 'caption')}
                </p>
                <span className="rounded-full bg-white/20 p-2 text-white backdrop-blur-md">
                  <Expand className="h-4 w-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            aria-label="Cerrar imagen"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/30"
          >
            <X className="h-6 w-6" />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-5xl overflow-hidden rounded-2xl"
          >
            <img
              src={selected.url}
              alt={pick(selected, 'caption')}
              className="max-h-[80vh] w-auto rounded-2xl object-contain"
            />
            {pick(selected, 'caption') && (
              <p className="mt-3 text-center text-sm text-cream-200">{pick(selected, 'caption')}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
