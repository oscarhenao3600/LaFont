import React, { useState } from 'react';
import { Calendar, Users, Search, ArrowDown, Sparkles, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { getTodayIso, addDaysIso } from '../../utils/format.js';

export default function HeroSection({ onSearchAvailability, activeSearch, onClearSearch }) {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const hero = sections.hero || {};

  const today = getTodayIso();
  const [checkIn, setCheckIn] = useState(activeSearch?.checkIn || addDaysIso(today, 2));
  const [checkOut, setCheckOut] = useState(activeSearch?.checkOut || addDaysIso(today, 4));
  const [guests, setGuests] = useState(activeSearch?.guests || 2);
  const [formError, setFormError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setFormError(
        lang === 'en'
          ? 'Check-out must be after check-in.'
          : 'La fecha de salida debe ser posterior a la llegada.'
      );
      return;
    }
    onSearchAvailability({ checkIn, checkOut, guests: Number(guests) });
    document.querySelector('#cabanas')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="inicio" className="relative flex min-h-hero flex-col justify-between overflow-hidden bg-sage-950">
      {/* Full-bleed atmospheric background image with slow luxury zoom */}
      <div className="absolute inset-0">
        <img
          src={hero.image_url || '/images/ecolodge/hero-ecolodge.jpg'}
          alt="La Font Ecolodge — Buenavista, Quindío"
          className="h-full w-full object-cover object-center animate-slow-zoom"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-sage-950/85" />
      </div>

      {/* Main Centered Editorial Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 pb-10 pt-28 text-center sm:px-6 lg:px-8 lg:pt-36">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-200 backdrop-blur-md sm:px-4 sm:text-[11px] sm:tracking-[0.26em]">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold-400" />
          <span>{pick(hero, 'eyebrow') || 'BUENAVISTA, QUINDÍO · EJE CAFETERO'}</span>
        </div>

        <h1 className="mt-6 max-w-4xl font-serif text-4xl font-medium leading-[1.06] tracking-tight text-white drop-shadow-sm sm:text-6xl lg:text-7xl">
          {pick(hero, 'title') || 'Donde la montaña abraza el silencio y el lujo natural'}
        </h1>

        <p className="mt-6 max-w-2xl text-base font-light leading-relaxed text-cream-100/90 sm:text-lg">
          {pick(hero, 'subtitle') ||
            'Un ecolodge boutique concebido para desconectar entre atardeceres cafeteros y hospitalidad hecha a medida.'}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <a
            href="#cabanas"
            className="btn-luxury bg-cream-200 text-ink hover:bg-white hover:text-ink"
          >
            <span>{pick(hero, 'cta_primary') || t('nav_cabins')}</span>
            <ArrowDown className="h-4 w-4" />
          </a>

          {settings.booking_score && (
            <div className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-black/30 px-5 py-2.5 text-xs text-cream-100 backdrop-blur-md">
              <span className="rounded-md bg-sage-500 px-2 py-0.5 font-bold text-white">
                {settings.booking_score}
              </span>
              <span className="tracking-wide">{t('reviews_score_label')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Floating Glassmorphic Availability Search Bar */}
      <div className="relative z-20 mx-auto w-full max-w-5xl px-4 pb-20 sm:px-6 lg:pb-14">
        <form
          onSubmit={handleSubmit}
          className="glass-panel rounded-3xl border border-white/60 p-4 shadow-luxury sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:gap-4">
            {/* Check-in */}
            <div className="lg:col-span-3">
              <label
                htmlFor="hero-checkin"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-700"
              >
                <Calendar className="h-3.5 w-3.5 text-sage-500" />
                <span>{t('search_checkin')}</span>
              </label>
              <input
                id="hero-checkin"
                type="date"
                min={today}
                value={checkIn}
                onChange={(e) => {
                  const val = e.target.value;
                  setCheckIn(val);
                  if (checkOut <= val) setCheckOut(addDaysIso(val, 1));
                }}
                className="input-luxury py-2.5"
                required
              />
            </div>

            {/* Check-out */}
            <div className="lg:col-span-3">
              <label
                htmlFor="hero-checkout"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-700"
              >
                <Calendar className="h-3.5 w-3.5 text-sage-500" />
                <span>{t('search_checkout')}</span>
              </label>
              <input
                id="hero-checkout"
                type="date"
                min={addDaysIso(checkIn || today, 1)}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="input-luxury py-2.5"
                required
              />
            </div>

            {/* Guests */}
            <div className="lg:col-span-2">
              <label
                htmlFor="hero-guests"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-700"
              >
                <Users className="h-3.5 w-3.5 text-sage-500" />
                <span>{t('search_guests')}</span>
              </label>
              <select
                id="hero-guests"
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="input-luxury py-2.5"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? t('guest_singular') : t('guest_plural')}
                  </option>
                ))}
              </select>
            </div>

            {/* Submit CTA */}
            <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
              <button type="submit" className="btn-luxury w-full py-3">
                <Search className="h-4 w-4" />
                <span>{t('search_cta')}</span>
              </button>
              {activeSearch && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  title={t('search_reset')}
                  className="inline-flex items-center justify-center rounded-full border border-sage-300 bg-white px-3.5 text-sage-700 transition-colors hover:bg-sage-100"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {formError && (
            <p className="mt-2.5 text-xs font-medium text-red-600">{formError}</p>
          )}
        </form>
      </div>
    </section>
  );
}
