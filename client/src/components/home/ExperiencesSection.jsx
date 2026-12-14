import React from 'react';
import { Sparkles, Clock, PlusCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { formatCOP } from '../../utils/format.js';

export default function ExperiencesSection({ onBookWithExperience }) {
  const { lang, pick } = useLanguage();
  const { sections } = useSite();
  const data = sections.experiences || {};
  const items = data.items || [];

  return (
    <section id="experiencias" className="bg-cream-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="section-eyebrow">{pick(data, 'eyebrow') || 'BIENESTAR & EXPERIENCIAS'}</span>
          <h2 className="section-title mt-3">{pick(data, 'title')}</h2>
          <p className="mt-4 text-base text-ink-muted sm:text-lg">{pick(data, 'description')}</p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((exp) => (
            <div
              key={exp.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-sage-200/80 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-luxury"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-sage-100">
                <img
                  src={exp.image_url || '/images/ecolodge/wellness-spa.jpg'}
                  alt={pick(exp, 'name')}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                {pick(exp, 'duration') && (
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                    <Clock className="h-3 w-3 text-gold-400" />
                    {pick(exp, 'duration')}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
                  {pick(exp, 'name')}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-muted">
                  {pick(exp, 'desc')}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-sage-100 pt-4">
                  <div className="text-sm font-semibold text-sage-700">
                    {Number(exp.price) > 0 ? formatCOP(exp.price) : (
                      <span className="inline-flex items-center gap-1 text-xs text-sage-600">
                        <Sparkles className="h-3.5 w-3.5" />
                        {lang === 'en' ? 'On request' : 'Bajo solicitud'}
                      </span>
                    )}
                  </div>
                  {exp.addable_to_booking && onBookWithExperience && (
                    <button
                      type="button"
                      onClick={() => onBookWithExperience(exp.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sage-600 transition-colors hover:text-sage-900"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>{lang === 'en' ? 'Add to stay' : 'Añadir'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
