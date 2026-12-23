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
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { extractOrderedUrls } from '../admin/OrderedPhotoGalleryEditor.jsx';
import { resolveMediaUrl } from '../../utils/format.js';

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

export default function ReviewsSection() {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const reviews = sections.reviews || {};
  const rawItems = reviews.items || [];

  // Only show review cards that have an uploaded photo or short video
  const items = rawItems.filter(
    (rev) => Boolean(resolveMediaUrl(rev.video_url)) || extractOrderedUrls(rev).length > 0
  );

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
                  +{settings.booking_reviews_count || '118'}{' '}
                  {lang === 'en' ? 'verified reviews' : 'reseñas verificadas'}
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
                  +{settings.google_reviews_count || '300'}{' '}
                  {lang === 'en' ? 'verified reviews' : 'reseñas verificadas'}
                </p>
              </div>
            </div>

            {items.length > 1 && (
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => stepCarousel(-1)}
                  aria-label={lang === 'en' ? 'Previous review' : 'Reseña anterior'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepCarousel(1)}
                  aria-label={lang === 'en' ? 'Next review' : 'Siguiente reseña'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Continuous Infinite Leftward 9:16 Story / Reel Reviews Carousel */}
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

            return (
              <article
                key={itemKey}
                className="group relative flex aspect-[9/16] w-[80vw] max-w-[320px] shrink-0 flex-col justify-between overflow-hidden rounded-[2rem] border border-sage-200/80 bg-sage-950 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-luxury sm:w-[305px] lg:w-[320px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setViewerMuted(false);
                    setViewerIndex(realIdx);
                  }}
                  aria-label={`Reseña ${realIdx + 1}`}
                  className="absolute inset-0 h-full w-full text-left focus:outline-none"
                >
                  {hasVideo ? (
                    <AutoPlayLoopVideo
                      src={revVideoUrl}
                      poster={primaryPhoto || undefined}
                      onError={() => markVideoFailed(rev.id || realIdx)}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <img
                      src={primaryPhoto}
                      alt={`Reseña La Font Ecolodge #${realIdx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                </button>

                {/* Subtle top-right Reel/Expand pill */}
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
                aria-label={`Reseña ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeIndex === idx ? 'w-7 bg-sage-600' : 'w-2 bg-sage-300 hover:bg-sage-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Full-Screen Vertical 9:16 Story / Reel Lightbox Modal */}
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
            {/* Full-bleed Video or Image */}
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
              ) : (
                <img
                  src={activeModalPhotos[viewerPhotoIdx % activeModalPhotos.length]}
                  alt={`Reseña La Font Ecolodge #${viewerIndex + 1}`}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {/* Top Progress Segments & Audio/Close Controls */}
            <div className="relative z-10 p-4">
              <div className="mb-3 flex gap-1.5">
                {items.map((it, i) => (
                  <button
                    key={it.id || i}
                    type="button"
                    onClick={() => setViewerIndex(i)}
                    aria-label={`Reseña ${i + 1}`}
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

            {/* Photo switcher dots if a review has multiple photos */}
            {(!resolveMediaUrl(activeModalRev.video_url) ||
              failedVideos[activeModalRev.id || viewerIndex]) &&
              activeModalPhotos.length > 1 && (
                <div className="relative z-10 flex items-center justify-center gap-1.5 p-4">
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
          </div>
        </div>
      )}
    </section>
  );
}
