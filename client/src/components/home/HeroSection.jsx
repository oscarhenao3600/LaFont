import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Users, Search, ArrowDown, Sparkles, RotateCcw, Pause, Play } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { getTodayIso, addDaysIso, resolveMediaUrl } from '../../utils/format.js';
import { extractOrderedUrls } from '../admin/OrderedPhotoGalleryEditor.jsx';

export default function HeroSection({ onSearchAvailability, activeSearch, onClearSearch }) {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const hero = sections.hero || {};

  const today = getTodayIso();
  const [checkIn, setCheckIn] = useState(activeSearch?.checkIn || addDaysIso(today, 2));
  const [checkOut, setCheckOut] = useState(activeSearch?.checkOut || addDaysIso(today, 4));
  const [guests, setGuests] = useState(activeSearch?.guests || 2);
  const [formError, setFormError] = useState('');

  // Responsive viewport detection so mobile phones can play an optional dedicated vertical 9:16 video
  // without downloading the desktop video (and vice versa), just like La Cima Ecohotel.
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  const desktopVideoUrl = resolveMediaUrl(hero.video_url);
  const mobileVideoUrl = resolveMediaUrl(hero.video_mobile_url);

  const activeVideoUrl =
    isMobileViewport && mobileVideoUrl
      ? mobileVideoUrl
      : desktopVideoUrl || mobileVideoUrl || '';

  useEffect(() => {
    setVideoFailed(false);
    setVideoPaused(false);
    setVideoReady(false);
  }, [activeVideoUrl]);

  const showVideo = Boolean(activeVideoUrl && !videoFailed);

  // Enforce DOM muted/playsInline attributes directly on <video> and trigger playback
  // (works around React muted attribute quirk across Safari, iOS, Chrome, and Firefox)
  useEffect(() => {
    if (!showVideo) return undefined;
    const el = videoRef.current;
    if (!el) return undefined;

    el.defaultMuted = true;
    el.muted = true;
    el.playsInline = true;
    el.setAttribute('muted', '');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');

    if (el.readyState >= 2) {
      setVideoReady(true);
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay restricted by OS Low Power / Data Saver mode; show Play toggle
        setVideoPaused(true);
      });
    }
    return undefined;
  }, [activeVideoUrl, showVideo]);
  const heroPhotos = extractOrderedUrls(hero, '/images/ecolodge/hero-ecolodge.jpg');
  const posterImage = heroPhotos[0] || '/images/ecolodge/hero-ecolodge.jpg';
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  useEffect(() => {
    setHeroSlideIdx(0);
  }, [heroPhotos.length]);

  useEffect(() => {
    if (showVideo || heroPhotos.length <= 1) return undefined;
    const timer = setInterval(() => {
      setHeroSlideIdx((i) => (i + 1) % heroPhotos.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [showVideo, heroPhotos.length]);

  const activeHeroImage = heroPhotos[heroSlideIdx % heroPhotos.length] || posterImage;
  const showEditorialText = hero.show_editorial_text !== false;

  const overlayMode = hero.video_overlay || 'medium';
  const overlayGradientClass =
    overlayMode === 'soft'
      ? 'from-black/30 via-black/10 to-sage-950/65'
      : overlayMode === 'strong'
        ? 'from-black/65 via-black/45 to-sage-950/90'
        : 'from-black/50 via-black/25 to-sage-950/80';

  const toggleVideoPlayback = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setVideoPaused(false);
    } else {
      el.pause();
      setVideoPaused(true);
    }
  };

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
    <section
      id="inicio"
      className="relative flex min-h-hero flex-col justify-between overflow-hidden bg-sage-950"
    >
      {/* Full-bleed atmospheric background: Short Looping Video (when configured) or Luxury Zooming Photo */}
      <div className="absolute inset-0">
        <img
          key={activeHeroImage}
          src={activeHeroImage}
          alt="La Font Ecolodge — Buenavista, Quindío"
          className={`h-full w-full object-cover object-center ${
            showVideo ? '' : 'animate-slow-zoom'
          }`}
        />
        {showVideo && (
          <video
            key={activeVideoUrl}
            ref={videoRef}
            src={activeVideoUrl}
            poster={posterImage}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onPlaying={() => {
              setVideoReady(true);
              setVideoPaused(false);
            }}
            onError={() => {
              console.warn('[La Font Hero] No se pudo cargar el video de fondo:', activeVideoUrl);
              setVideoFailed(true);
            }}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
        <div className={`absolute inset-0 bg-gradient-to-b ${overlayGradientClass}`} />
      </div>

      {/* Subtle Ambient Video Play/Pause Control */}
      {showVideo && (
        <button
          type="button"
          onClick={toggleVideoPlayback}
          aria-label={
            videoPaused
              ? lang === 'en'
                ? 'Play background video'
                : 'Reproducir video de fondo'
              : lang === 'en'
                ? 'Pause background video'
                : 'Pausar video de fondo'
          }
          title={
            videoPaused
              ? lang === 'en'
                ? 'Play video'
                : 'Reproducir video'
              : lang === 'en'
                ? 'Pause video'
                : 'Pausar video'
          }
          className="absolute right-4 top-20 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md transition-colors hover:bg-black/50 sm:right-6 sm:top-24"
        >
          {videoPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">
            {videoPaused
              ? lang === 'en'
                ? 'Play'
                : 'Reproducir'
              : lang === 'en'
                ? 'Video'
                : 'Video'}
          </span>
        </button>
      )}

      {/* Main Centered Editorial Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 pb-8 pt-24 text-center sm:px-6 sm:pb-10 sm:pt-28 lg:px-8 lg:pt-36">
        {showEditorialText && (
          <>
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream-200 backdrop-blur-md sm:px-4 sm:text-[11px] sm:tracking-[0.26em]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold-400" />
              <span className="truncate">
                {pick(hero, 'eyebrow') || 'BUENAVISTA, QUINDÍO · EJE CAFETERO'}
              </span>
            </div>

            <h1 className="mt-5 max-w-4xl font-serif text-3xl font-medium leading-[1.08] tracking-tight text-white drop-shadow-sm sm:mt-6 sm:text-6xl lg:text-7xl">
              {pick(hero, 'title') || 'Donde la montaña abraza el silencio y el lujo natural'}
            </h1>

            <p className="mt-5 max-w-2xl text-sm font-light leading-relaxed text-cream-100/90 sm:mt-6 sm:text-lg">
              {pick(hero, 'subtitle') ||
                'Un ecolodge boutique concebido para desconectar entre atardeceres cafeteros y hospitalidad hecha a medida.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-8 sm:gap-4">
              <a
                href="#cabanas"
                className="btn-luxury bg-cream-200 px-6 py-3 text-ink hover:bg-white hover:text-ink sm:px-7 sm:py-3.5"
              >
                <span>{pick(hero, 'cta_primary') || t('nav_cabins')}</span>
                <ArrowDown className="h-4 w-4 shrink-0" />
              </a>

              {settings.booking_score && (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-black/30 px-4 py-2.5 text-xs text-cream-100 backdrop-blur-md sm:gap-3 sm:px-5">
                  <span className="rounded-md bg-sage-500 px-2 py-0.5 font-bold text-white">
                    {settings.booking_score}/10
                  </span>
                  <span className="tracking-wide">{t('reviews_score_label')}</span>
                </div>
              )}

              {(settings.google_score || '5.0') && (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-black/30 px-4 py-2.5 text-xs text-cream-100 backdrop-blur-md sm:gap-3 sm:px-5">
                  <span className="rounded-md bg-gold-500 px-2 py-0.5 font-bold text-ink">
                    {settings.google_score || '5.0'}/5 ★
                  </span>
                  <span className="tracking-wide">{t('google_score_label')}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Floating Glassmorphic Availability Search Bar */}
      <div className="relative z-20 mx-auto w-full max-w-5xl px-4 pb-24 sm:px-6 sm:pb-20 lg:pb-14">
        <form
          onSubmit={handleSubmit}
          className="glass-panel overflow-hidden rounded-3xl border border-white/60 p-4 shadow-luxury sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:gap-3.5">
            {/* Check-in */}
            <div className="min-w-0 lg:col-span-3">
              <label
                htmlFor="hero-checkin"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-700"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-sage-500" />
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
            <div className="min-w-0 lg:col-span-3">
              <label
                htmlFor="hero-checkout"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-700"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-sage-500" />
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
            <div className="min-w-0 lg:col-span-3">
              <label
                htmlFor="hero-guests"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-700"
              >
                <Users className="h-3.5 w-3.5 shrink-0 text-sage-500" />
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
            <div className="flex min-w-0 items-end gap-2 lg:col-span-3">
              <button type="submit" className="btn-luxury min-h-[2.75rem] w-full px-4 py-2.5">
                <Search className="h-4 w-4 shrink-0" />
                <span className="truncate">{t('search_cta')}</span>
              </button>
              {activeSearch && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  title={t('search_reset')}
                  className="inline-flex min-h-[2.75rem] shrink-0 items-center justify-center rounded-full border border-sage-300 bg-white px-3.5 text-sage-700 transition-colors hover:bg-sage-100"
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
