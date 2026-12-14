import React from 'react';
import { Leaf } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';

export default function PhilosophySection() {
  const { pick } = useLanguage();
  const { sections } = useSite();
  const data = sections.philosophy || {};
  const highlights = data.highlights || [];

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

            <p className="mt-6 text-base leading-relaxed text-ink-muted sm:text-lg">
              {pick(data, 'body')}
            </p>

            {/* Luxury Metrics Strip */}
            {highlights.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-6 border-t border-sage-200 pt-8 sm:grid-cols-4 lg:grid-cols-2">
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

          {/* Editorial Framed Photography */}
          <div className="lg:col-span-6">
            <div className="relative">
              <div className="overflow-hidden rounded-[2rem] shadow-luxury">
                <img
                  src={data.image_url || '/images/ecolodge/cabin-villa-mirador.jpg'}
                  alt="La Font Ecolodge — Arquitectura en armonía"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="pointer-events-none absolute -bottom-5 -left-5 hidden h-28 w-28 rounded-3xl border border-sage-300/60 bg-cream-200/80 p-4 shadow-soft backdrop-blur-md sm:flex sm:items-center sm:justify-center">
                <img
                  src="/images/brand/logo-sage.png"
                  alt="La Font seal"
                  className="h-full w-auto object-contain opacity-90"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
