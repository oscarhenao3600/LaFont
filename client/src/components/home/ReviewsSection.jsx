import React from 'react';
import { Star, Quote } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';

export default function ReviewsSection() {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const reviews = sections.reviews || {};
  const items = reviews.items || [];

  if (items.length === 0) return null;

  return (
    <section className="bg-cream-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="section-eyebrow">{pick(reviews, 'eyebrow') || 'TESTIMONIOS'}</span>
            <h2 className="section-title mt-3">{pick(reviews, 'title')}</h2>
          </div>

          {/* Booking Score Badge */}
          <div className="flex items-center gap-4 rounded-2xl border border-sage-200 bg-white px-5 py-4 shadow-soft">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sage-500 font-serif text-2xl font-bold text-white">
              {settings.booking_score || '9.6'}
            </div>
            <div>
              <div className="flex items-center gap-0.5 text-gold-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-ink">{t('reviews_score_label')}</p>
              <p className="text-[11px] text-ink-muted">
                +{settings.booking_reviews_count || '128'}{' '}
                {lang === 'en' ? 'verified stays' : 'estadías verificadas'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3">
          {items.map((rev, idx) => (
            <div
              key={rev.id || idx}
              className="flex flex-col rounded-3xl border border-sage-200/80 bg-white p-7 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <Quote className="h-8 w-8 text-sage-200" />
                <span className="rounded-full bg-sage-50 px-3 py-1 text-xs font-bold text-sage-700">
                  {Number(rev.rating || 10).toFixed(1)} / 10
                </span>
              </div>

              <p className="mt-5 flex-1 text-sm leading-relaxed text-ink-muted italic">
                “{pick(rev, 'text')}”
              </p>

              <div className="mt-6 border-t border-sage-100 pt-4">
                <div className="font-serif text-lg font-semibold text-ink">{rev.author}</div>
                <div className="text-xs text-ink-muted">{rev.origin}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
