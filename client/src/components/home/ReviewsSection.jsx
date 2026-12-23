import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Star,
  ChevronLeft,
  ChevronRight,
  Play,
  Volume2,
  VolumeX,
  X,
  Expand,
  Smile,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { extractOrderedUrls } from '../admin/OrderedPhotoGalleryEditor.jsx';
import { resolveMediaUrl } from '../../utils/format.js';

function formatReviewScore(rating) {
  const num = Number(rating || 10);
  if (Number.isNaN(num)) return '10';
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

function getInitial(name) {
  const clean = String(name || '').trim();
  return clean ? clean[0].toUpperCase() : '★';
}

function AutoPlayLoopVideo({ src, poster, onError, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.defaultMuted = true;
    el.muted = true;
    el.playsInline = true;
    el.setAttribute('muted', '');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    const p = el.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster || undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      onError={onError}
      className={className}
    />
  );
}

function FloatingReviewCard({ rev, lang, pick, compact = true }) {
  const quoteText = pick(rev, 'text');
  const headline = pick(rev, 'headline');
  const score = formatReviewScore(rev.rating);
  const starCount = Math.max(1, Math.min(5, Math.round((Number(rev.rating || 10) / 10) * 5)));

  return (
    <div className="w-full rounded-2xl border border-white/60 bg-white/92 p-4 text-left text-ink shadow-xl backdrop-blur-md sm:p-4">
      {/* Top Row: Avatar + Name/Origin + Stars + Score Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/90 text-xs font-bold text-white shadow-sm">
            {getInitial(rev.author)}
          </span>
          <div className="min-w-0">
            {rev.author && (
              <div className="truncate text-xs font-bold leading-tight text-ink sm:text-[13px]">
                {rev.author}
              </div>
            )}
            {rev.origin && (
              <div className="truncate text-[11px] leading-tight text-ink-muted">{rev.origin}</div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex items-center gap-0.5 text-amber-400">
            {[...Array(starCount)].map((_, i) => (
              <Star key={i} className="h-3 w-3 fill-current" />
            ))}
          </div>
          <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-md rounded-bl-none bg-[#003B95] px-1.5 py-0.5 text-[11px] font-bold text-white">
            {score}
          </span>
        </div>
      </div>

      {/* Review Date */}
      {rev.date && (
        <p className="mt-2.5 text-[10px] font-medium text-ink-muted">
          {lang === 'en' ? 'Review date:' : 'Fecha del comentario:'} {rev.date}
        </p>
      )}

      {/* Optional Bold Headline */}
      {headline && (
        <h3 className="mt-1.5 text-xs font-bold leading-snug text-ink sm:text-[13px]">
          {headline}
        </h3>
      )}

      {/* Review Body */}
      {quoteText && (
        <div className="mt-2 flex items-start gap-1.5">
          <Smile className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <p
            className={`text-[11px] leading-relaxed text-ink/90 sm:text-xs ${
              compact ? 'line-clamp-5' : ''
            }`}
          >
            {quoteText}
          </p>
        </div>
      )}
    </div>
  );
}

export default function ReviewsSection() {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const reviews = sections.reviews || {};
  const items = reviews.items || [];

  const trackRef = useRef(null);
  const pauseUntilRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [viewerPhotoIdx, setViewerPhotoIdx] = useState(0);
  const [viewerMuted, setViewerMuted] = useState(false);
  const [failedVideos, setFailedVideos] = useState({});

  const markVideoFailed = (id) => {
    setFailedVideos((prev) => ({ ...prev, [id]: true }));
  };

  // Repeat cards enough times so total track width always exceeds ultrawide viewports + one full cycle
  const enableLoop = items.length > 1;
  const repeatCount = enableLoop ? Math.max(3, Math.ceil(10 / items.length) + 1) : 1;
  const renderedItems = enableLoop
    ? Array.from({ length: repeatCount }, () => items).flat()
    : items;

  const stepCarousel = useCallback(
    (direction) => {
      const container = trackRef.current;
      if (!container || items.length === 0) return;
      pauseUntilRef.current = Date.now() + 2600;
      const firstCard = container.children[0];
      const stepPx = firstCard ? firstCard.offsetWidth + 24 : 340;
      const singleSetWidth = container.scrollWidth / repeatCount;

      if (enableLoop && singleSetWidth > 0) {
        if (direction < 0 && container.scrollLeft < stepPx) {
          container.scrollLeft += singleSetWidth;
        } else if (direction > 0 && container.scrollLeft >= singleSetWidth * (repeatCount - 2)) {
          container.scrollLeft -= singleSetWidth;
        }
      }

      container.scrollBy({ left: direction * stepPx, behavior: 'smooth' });
      setActiveIndex((prev) => (prev + direction + items.length) % items.length);
    },
    [items.length, enableLoop, repeatCount]
  );

  // Smooth continuous infinite leftward carousel glide (wraps seamlessly back to start)
  useEffect(() => {
    if (!enableLoop || isPaused || viewerIndex !== null) return undefined;
    let rafId = 0;
    let lastTime = 0;
    const SPEED_PX_PER_SEC = 36;

    const tick = (now) => {
      const container = trackRef.current;
      if (container && lastTime > 0 && Date.now() >= pauseUntilRef.current) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        const singleSetWidth = container.scrollWidth / repeatCount;
        if (singleSetWidth > 0) {
          container.scrollLeft += SPEED_PX_PER_SEC * dt;
          if (container.scrollLeft >= singleSetWidth) {
            container.scrollLeft -= singleSetWidth;
          }
        }
      }
      lastTime = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [enableLoop, isPaused, viewerIndex, repeatCount]);

  const handleTrackScroll = () => {
    const container = trackRef.current;
    if (!container || items.length === 0) return;
    const firstCard = container.children[0];
    if (!firstCard) return;
    const stepPx = firstCard.offsetWidth + 24;
    if (stepPx <= 0) return;
    const idx = Math.round(container.scrollLeft / stepPx) % items.length;
    setActiveIndex(idx);
  };

  useEffect(() => {
    if (viewerIndex === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setViewerIndex(null);
      if (e.key === 'ArrowRight') setViewerIndex((i) => (i + 1) % items.length);
      if (e.key === 'ArrowLeft') setViewerIndex((i) => (i - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, items.length]);

  useEffect(() => {
    setViewerPhotoIdx(0);
  }, [viewerIndex]);

  if (items.length === 0) return null;

  const activeModalRev = viewerIndex !== null ? items[viewerIndex] : null;
  const activeModalPhotos = activeModalRev ? extractOrderedUrls(activeModalRev) : [];

  return (
    <section id="testimonios" className="bg-cream-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + Booking & Google Score Badges + Carousel Controls */}
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="section-eyebrow">{pick(reviews, 'eyebrow') || 'TESTIMONIOS'}</span>
            <h2 className="section-title mt-3">{pick(reviews, 'title')}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {/* Booking Score Badge */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-sage-200 bg-white px-4 py-3.5 shadow-soft sm:gap-4 sm:px-5 sm:py-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-500 font-serif text-2xl font-bold text-white sm:h-12 sm:w-12">
                {settings.booking_score || '9.9'}
              </div>
              <div>
                <div className="flex items-center gap-0.5 text-gold-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-0.5 text-xs font-semibold text-ink">
                  {t('reviews_score_label')} ({settings.booking_score || '9.9'}/10)
                </p>
                <p className="text-[11px] text-ink-muted">
                  +{settings.booking_reviews_count || '128'}{' '}
                  {lang === 'en' ? 'verified stays' : 'estadías verificadas'}
                </p>
              </div>
            </div>

            {/* Google Reviews Score Badge */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-sage-200 bg-white px-4 py-3.5 shadow-soft sm:gap-4 sm:px-5 sm:py-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-500 font-serif text-2xl font-bold text-ink sm:h-12 sm:w-12">
                {settings.google_score || '5.0'}
              </div>
              <div>
                <div className="flex items-center gap-0.5 text-gold-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-0.5 text-xs font-semibold text-ink">
                  {t('google_score_label')} ({settings.google_score || '5.0'}/5)
                </p>
                <p className="text-[11px] text-ink-muted">
                  {lang === 'en' ? '5 out of 5 stars on Google' : '5 de 5 estrellas en Google'}
                </p>
              </div>
            </div>

            {items.length > 1 && (
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => stepCarousel(-1)}
                  aria-label={lang === 'en' ? 'Previous review' : 'Testimonio anterior'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepCarousel(1)}
                  aria-label={lang === 'en' ? 'Next review' : 'Siguiente testimonio'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Continuous Leftward 9:16 Story / Reel Reviews Carousel */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="no-scrollbar mt-10 flex gap-5 overflow-x-auto pb-4 pt-1 sm:mt-12 sm:gap-6"
        >
          {renderedItems.map((rev, loopIdx) => {
            const realIdx = loopIdx % items.length;
            const itemKey = `${rev.id || realIdx}-${loopIdx}`;
            const revVideoUrl = resolveMediaUrl(rev.video_url);
            const hasVideo = Boolean(revVideoUrl && !failedVideos[rev.id || realIdx]);
            const revPhotos = extractOrderedUrls(rev);
            const primaryPhoto = revPhotos[0] || '';
            const quoteText = pick(rev, 'text');
            const showFloatingCard =
              !rev.hide_card_overlay && Boolean(rev.author || quoteText || pick(rev, 'headline'));

            return (
              <article
                key={itemKey}
                className="group relative flex aspect-[9/16] w-[80vw] max-w-[320px] shrink-0 flex-col justify-between overflow-hidden rounded-[2rem] border border-sage-200/80 bg-sage-950 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-luxury sm:w-[305px] lg:w-[320px]"
              >
                {/* Full-bleed 9:16 Video, Image, or Warm Sunset Backdrop */}
                <button
                  type="button"
                  onClick={() => {
                    setViewerMuted(false);
                    setViewerIndex(realIdx);
                  }}
                  aria-label={rev.author || 'Reseña de huésped'}
                  className="absolute inset-0 h-full w-full text-left focus:outline-none"
                >
                  {hasVideo ? (
                    <AutoPlayLoopVideo
                      src={revVideoUrl}
                      poster={primaryPhoto || undefined}
                      onError={() => markVideoFailed(rev.id || realIdx)}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : primaryPhoto ? (
                    <img
                      src={primaryPhoto}
                      alt={rev.author || 'Testimonio La Font'}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-b from-[#d8c4a6] via-[#8ea18e] to-[#1f3026]" />
                  )}
                  <div
                    className={`absolute inset-0 ${
                      showFloatingCard
                        ? 'bg-gradient-to-b from-black/15 via-transparent to-black/45'
                        : 'bg-gradient-to-t from-black/25 via-transparent to-black/10'
                    }`}
                  />
                </button>

                {/* Top Subtle Media Badge */}
                <div className="pointer-events-none relative z-10 flex items-center justify-end p-4">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur-md">
                    {hasVideo ? (
                      <>
                        <Play className="h-3 w-3 fill-current text-gold-400" />
                        <span>Reel</span>
                      </>
                    ) : (
                      <Expand className="h-3 w-3 text-cream-100" />
                    )}
                  </span>
                </div>

                {/* Bottom Floating Booking/Google-style Review Card */}
                {showFloatingCard && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewerMuted(false);
                      setViewerIndex(realIdx);
                    }}
                    className="relative z-10 mx-auto w-full p-4 pb-5 text-left focus:outline-none"
                  >
                    <FloatingReviewCard rev={rev} lang={lang} pick={pick} compact />
                  </button>
                )}
              </article>
            );
          })}
        </div>

        {/* Pagination Indicator Dots */}
        {items.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {items.map((rev, idx) => (
              <button
                key={rev.id || idx}
                type="button"
                onClick={() => {
                  const container = trackRef.current;
                  if (!container) return;
                  pauseUntilRef.current = Date.now() + 2600;
                  const firstCard = container.children[0];
                  const stepPx = firstCard ? firstCard.offsetWidth + 24 : 340;
                  container.scrollTo({ left: idx * stepPx, behavior: 'smooth' });
                  setActiveIndex(idx);
                }}
                aria-label={`Testimonio ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeIndex === idx ? 'w-7 bg-sage-600' : 'w-2 bg-sage-300 hover:bg-sage-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Full-Screen Vertical 9:16 Testimonial Story / Reel Modal */}
      {activeModalRev && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setViewerIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex aspect-[9/16] max-h-[90dvh] w-full max-w-sm flex-col justify-between overflow-hidden rounded-[2rem] border border-white/15 bg-sage-950 shadow-2xl"
          >
            {/* Background Video or Photo */}
            <div className="absolute inset-0">
              {resolveMediaUrl(activeModalRev.video_url) &&
              !failedVideos[activeModalRev.id || viewerIndex] ? (
                <video
                  key={resolveMediaUrl(activeModalRev.video_url)}
                  src={resolveMediaUrl(activeModalRev.video_url)}
                  poster={activeModalPhotos[0] || undefined}
                  autoPlay
                  muted={viewerMuted}
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : activeModalPhotos.length > 0 ? (
                <img
                  src={activeModalPhotos[viewerPhotoIdx % activeModalPhotos.length]}
                  alt={activeModalRev.author || 'Testimonio'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-b from-[#d8c4a6] via-[#8ea18e] to-[#1f3026]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/30" />
            </div>

            {/* Top Progress Segments & Audio/Close Controls */}
            <div className="relative z-10 p-4">
              <div className="mb-3 flex gap-1.5">
                {items.map((it, i) => (
                  <button
                    key={it.id || i}
                    type="button"
                    onClick={() => setViewerIndex(i)}
                    aria-label={`Testimonio ${i + 1}`}
                    className={`h-1 flex-1 rounded-full transition-all ${
                      i === viewerIndex ? 'bg-white' : 'bg-white/35'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center justify-end gap-2">
                {resolveMediaUrl(activeModalRev.video_url) &&
                  !failedVideos[activeModalRev.id || viewerIndex] && (
                    <button
                      type="button"
                      onClick={() => setViewerMuted((m) => !m)}
                      aria-label={viewerMuted ? 'Activar sonido' : 'Silenciar'}
                      className="rounded-full bg-black/50 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/75"
                    >
                      {viewerMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => setViewerIndex(null)}
                  aria-label="Cerrar"
                  className="rounded-full bg-black/50 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/75"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setViewerIndex((viewerIndex - 1 + items.length) % items.length)
                  }
                  aria-label="Anterior"
                  className="absolute left-2.5 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/70"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewerIndex((viewerIndex + 1) % items.length)}
                  aria-label="Siguiente"
                  className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/70"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* Bottom Floating Review Card (full text) */}
            <div className="relative z-10 p-4 pb-5">
              {(!resolveMediaUrl(activeModalRev.video_url) ||
                failedVideos[activeModalRev.id || viewerIndex]) &&
                activeModalPhotos.length > 1 && (
                  <div className="mb-3 flex items-center justify-center gap-1.5">
                    {activeModalPhotos.map((_, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => setViewerPhotoIdx(pIdx)}
                        aria-label={`Foto ${pIdx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          pIdx === viewerPhotoIdx % activeModalPhotos.length
                            ? 'w-6 bg-gold-400'
                            : 'w-2 bg-white/45 hover:bg-white/80'
                        }`}
                      />
                    ))}
                  </div>
                )}

              {!activeModalRev.hide_card_overlay &&
                Boolean(
                  activeModalRev.author ||
                    pick(activeModalRev, 'text') ||
                    pick(activeModalRev, 'headline')
                ) && <FloatingReviewCard rev={activeModalRev} lang={lang} pick={pick} compact={false} />}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
