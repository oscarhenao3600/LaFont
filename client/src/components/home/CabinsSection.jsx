import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Maximize2,
  BedDouble,
  Mountain,
  CheckCircle2,
  XCircle,
  Calendar,
  ArrowRight,
  Coffee,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { formatCOP, formatUSD, formatHumanDate, calculateNights } from '../../utils/format.js';
import { calculateStayPricing } from '../../utils/pricing.js';

export default function CabinsSection({ cabinsList, activeSearch, onClearSearch, onSelectCabinToBook }) {
  const { lang, t, pick } = useLanguage();
  const { settings, sections } = useSite();
  const cabinsSection = sections.cabins || {};
  const usdRate = Number(settings.usd_exchange_rate) || 4100;
  const searchNights = activeSearch ? calculateNights(activeSearch.checkIn, activeSearch.checkOut) : 0;
  const [cardPhotoIdx, setCardPhotoIdx] = useState({});

  return (
    <section id="cabanas" className="bg-cream-100/70 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="section-eyebrow">
            {pick(cabinsSection, 'eyebrow') || t('cabins_eyebrow')}
          </span>
          <h2 className="section-title mt-3">
            {pick(cabinsSection, 'title') || t('cabins_title')}
          </h2>
          <p className="mt-4 whitespace-pre-line text-justify text-base text-ink-muted sm:text-lg">
            {pick(cabinsSection, 'subtitle') || t('cabins_subtitle')}
          </p>
        </div>

        {/* Active Availability Filter Pill */}
        {activeSearch && (
          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-300 bg-white px-5 py-3.5 shadow-soft">
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
              <Calendar className="h-4 w-4 text-sage-600" />
              <span className="font-semibold">
                {formatHumanDate(activeSearch.checkIn, lang)} → {formatHumanDate(activeSearch.checkOut, lang)}
              </span>
              <span className="text-ink-muted">
                ({searchNights} {searchNights === 1 ? t('night_singular') : t('night_plural')} ·{' '}
                {activeSearch.guests}{' '}
                {activeSearch.guests === 1 ? t('guest_singular') : t('guest_plural')})
              </span>
            </div>
            <button
              type="button"
              onClick={onClearSearch}
              className="text-xs font-semibold uppercase tracking-wider text-sage-600 underline-offset-4 hover:underline"
            >
              {t('search_reset')}
            </button>
          </div>
        )}

        {/* Cabins Grid */}
        {cabinsList.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-sage-200 bg-white p-12 text-center">
            <p className="text-ink-muted">{t('no_cabins_match')}</p>
            {activeSearch && (
              <button type="button" onClick={onClearSearch} className="btn-luxury-outline mt-5">
                {t('search_reset')}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {cabinsList.map((cabin) => {
              const photos = Array.isArray(cabin.images)
                ? cabin.images.filter(
                    (u) => typeof u === 'string' && u.trim() && !u.includes('/images/ecolodge/')
                  )
                : [];
              const currentIdx = photos.length > 0 ? (cardPhotoIdx[cabin.id] || 0) % photos.length : 0;
              const coverImg = photos[currentIdx] || '';
              const isUnavailable = cabin.isAvailableForDates === false;
              const isAvailable = cabin.isAvailableForDates === true;

              return (
                <article
                  key={cabin.id}
                  className={`group flex flex-col overflow-hidden rounded-[1.75rem] border bg-white transition-all duration-500 hover:-translate-y-1 hover:shadow-luxury ${
                    isUnavailable ? 'border-sage-200/60 opacity-80' : 'border-sage-200/80 shadow-soft'
                  }`}
                >
                  {/* Image Container (#1 Principal by default, navigable through #2 Secundaria, #3...) */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-cream-200/70">
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={pick(cabin, 'name')}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sage-900 via-sage-800 to-sage-950 p-8">
                        <img
                          src="/images/brand/logo-cream.png"
                          alt={pick(cabin, 'name')}
                          className="h-16 w-auto object-contain opacity-35"
                        />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

                    {photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setCardPhotoIdx((prev) => ({
                              ...prev,
                              [cabin.id]: (currentIdx - 1 + photos.length) % photos.length,
                            }));
                          }}
                          aria-label="Foto anterior"
                          className="absolute left-2.5 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white opacity-90 backdrop-blur-sm transition-all hover:bg-black/70 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setCardPhotoIdx((prev) => ({
                              ...prev,
                              [cabin.id]: (currentIdx + 1) % photos.length,
                            }));
                          }}
                          aria-label="Siguiente foto"
                          className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white opacity-90 backdrop-blur-sm transition-all hover:bg-black/70 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 backdrop-blur-sm">
                          {photos.map((_, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              aria-label={`Foto ${pIdx + 1}`}
                              onClick={() =>
                                setCardPhotoIdx((prev) => ({ ...prev, [cabin.id]: pIdx }))
                              }
                              className={`h-1.5 rounded-full transition-all ${
                                pIdx === currentIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/55'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}

                    {/* Top badges */}
                    <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-cream-50/95 px-3 py-1 text-[11px] font-semibold text-sage-800 shadow-sm backdrop-blur-sm">
                        <Coffee className="h-3 w-3 text-sage-600" />
                        {t('included_breakfast')}
                      </span>
                    </div>

                    {/* Availability Status Badge (when searched) */}
                    {isAvailable && (
                      <div className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/95 px-3.5 py-1 text-xs font-medium text-white shadow-md backdrop-blur-sm">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t('available_badge')}</span>
                      </div>
                    )}
                    {isUnavailable && (
                      <div className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-rose-700/95 px-3.5 py-1 text-xs font-medium text-white shadow-md backdrop-blur-sm">
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{t('unavailable_badge')}</span>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col p-5 sm:p-7">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-serif text-2xl font-semibold leading-tight text-ink sm:text-[1.7rem]">
                          {pick(cabin, 'name')}
                        </h3>
                        <p className="mt-1 text-justify text-xs font-medium text-sage-600">
                          {pick(cabin, 'subtitle')}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3.5 line-clamp-3 whitespace-pre-line text-justify text-sm leading-relaxed text-ink-muted">
                      {pick(cabin, 'description')}
                    </p>

                    {/* Specs Row */}
                    <div className="mt-5 grid grid-cols-2 gap-2.5 border-y border-sage-100 py-4 text-xs text-ink-muted">
                      <div className="flex min-w-0 items-center gap-2">
                        <Users className="h-4 w-4 shrink-0 text-sage-500" />
                        <span className="truncate">
                          Máx. {cabin.max_guests}{' '}
                          {cabin.max_guests === 1 ? t('guest_singular') : t('guest_plural')}
                        </span>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <Maximize2 className="h-4 w-4 shrink-0 text-sage-500" />
                        <span className="truncate">{cabin.size_sqm} m²</span>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <BedDouble className="h-4 w-4 shrink-0 text-sage-500" />
                        <span className="truncate">{pick(cabin, 'bed_type')}</span>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <Mountain className="h-4 w-4 shrink-0 text-sage-500" />
                        <span className="truncate">{pick(cabin, 'view')}</span>
                      </div>
                    </div>

                    {/* Top Amenities Pills */}
                    {cabin.amenities?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {cabin.amenities.slice(0, 4).map((am, i) => (
                          <span
                            key={i}
                            className="rounded-full bg-cream-100 px-2.5 py-1 text-[11px] font-medium text-sage-700"
                          >
                            {pick(am)}
                          </span>
                        ))}
                        {cabin.amenities.length > 4 && (
                          <span className="rounded-full bg-sage-50 px-2.5 py-1 text-[11px] font-medium text-sage-600">
                            +{cabin.amenities.length - 4}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Price & Actions */}
                    <div className="mt-auto pt-6">
                      {(() => {
                        const hasPremiumPrice = Number(cabin.premium_price_per_night) > 0;
                        const stayEstimate =
                          searchNights > 0 && activeSearch
                            ? calculateStayPricing(
                                activeSearch.checkIn,
                                activeSearch.checkOut,
                                cabin.price_per_night,
                                cabin.premium_price_per_night
                              )
                            : null;

                        return (
                          <div className="space-y-2.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <div>
                                {hasPremiumPrice && (
                                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                    {t('weekday_rate_label')}
                                  </span>
                                )}
                                <span className="font-serif text-2xl font-bold text-ink">
                                  {formatCOP(cabin.price_per_night)}
                                </span>
                                <span className="ml-1 text-xs text-ink-muted">{t('per_night')}</span>
                                {lang === 'en' && (
                                  <p className="text-[11px] text-sage-600">
                                    ≈ {formatUSD(cabin.price_per_night, usdRate)} USD
                                  </p>
                                )}
                              </div>
                              {stayEstimate && !isUnavailable && (
                                <div className="text-right">
                                  <span className="text-[11px] uppercase tracking-wider text-ink-muted">
                                    {searchNights}{' '}
                                    {searchNights === 1 ? t('night_singular') : t('night_plural')}
                                  </span>
                                  <div className="text-sm font-semibold text-sage-700">
                                    {formatCOP(stayEstimate.accommodationTotal)}
                                  </div>
                                </div>
                              )}
                            </div>

                            {hasPremiumPrice && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-400/40 bg-gradient-to-r from-amber-50/80 to-cream-100 px-3.5 py-2.5">
                                <div className="min-w-0">
                                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                    <span>{t('premium_experience_label')}</span>
                                  </div>
                                  <p className="text-[11px] leading-snug text-amber-800/80">
                                    {t('weekend_rate_hint')}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <span className="font-serif text-lg font-bold text-ink">
                                    {formatCOP(cabin.premium_price_per_night)}
                                  </span>
                                  <span className="ml-1 text-[11px] text-ink-muted">
                                    {t('per_night')}
                                  </span>
                                  {lang === 'en' && (
                                    <p className="text-[10px] text-sage-700">
                                      ≈ {formatUSD(cabin.premium_price_per_night, usdRate)} USD
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => onSelectCabinToBook(cabin)}
                          className="btn-luxury flex-1 whitespace-nowrap px-4 py-2.5 text-xs uppercase tracking-wider"
                        >
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>{lang === 'en' ? 'Book Now' : 'Reservar'}</span>
                        </button>
                        <Link
                          to={`/cabana/${cabin.slug}`}
                          className="btn-luxury-outline flex-1 whitespace-nowrap px-4 py-2.5 text-xs uppercase tracking-wider"
                        >
                          <span>{lang === 'en' ? 'Details' : 'Detalles'}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
