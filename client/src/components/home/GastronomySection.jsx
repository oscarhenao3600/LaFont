import React from 'react';
import { Utensils, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';

export default function GastronomySection() {
  const { pick } = useLanguage();
  const { sections } = useSite();
  const gastro = sections.gastronomy || {};
  const items = gastro.items || [];

  return (
    <section id="gastronomia" className="bg-sage-950 py-20 text-cream-100 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Photography */}
          <div className="order-2 lg:order-1 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 shadow-luxury">
              <img
                src={gastro.image_url || '/images/ecolodge/gastronomy-dining.jpg'}
                alt={pick(gastro, 'title') || 'Gastronomía La Font'}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </div>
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

            <p className="mt-5 text-base leading-relaxed text-cream-200/80 sm:text-lg">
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
                  <p className="mt-2 text-sm leading-relaxed text-cream-200/75">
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
