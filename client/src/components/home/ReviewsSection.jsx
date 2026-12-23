import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Star,
  Quote,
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

export default function ReviewsSection() {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const reviews = sections.reviews || {};
  const items = reviews.items || [];

  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [viewerPhotoIdx, setViewerPhotoIdx] = useState(0);
  const [viewerMuted, setViewerMuted] = useState(false);
  const [failedVideos, setFailedVideos] = useState({});

  const markVideoFailed = (id) => {
    setFailedVideos((prev) => ({ ...prev, [id]: true }));
  };

  const scrollToCard = useCallback(
    (index) => {
      const container = trackRef.current;
      if (!container || items.length === 0) return;
      const clamped = ((index % items.length) + items.length) % items.length;
      const card = container.children[clamped];
      if (card) {
        container.scrollTo({
          left: card.offsetLeft - container.offsetLeft,
          behavior: 'smooth',
        });
      }
      setActiveIndex(clamped);
    },
    [items.length]
  );

  const handleTrackScroll = () => {
    const container = trackRef.current;
    if (!container || container.children.length === 0) return;
    const scrollLeft = container.scrollLeft;
    let closest = 0;
    let minDiff = Infinity;
    Array.from(container.children).forEach((child, idx) => {
      const diff = Math.abs(child.offsetLeft - container.offsetLeft - scrollLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closest = idx;
      }
    });
    setActiveIndex(closest);
  };

  // Gentle auto-scroll reel when not hovered/touched or watching a modal reel
  useEffect(() => {
    if (items.length <= 1 || isPaused || viewerIndex !== null) return undefined;
    const timer = setInterval(() => {
      scrollToCard(activeIndex + 1);
    }, 6500);
    return () => clearInterval(timer);
  }, [items.length, isPaused, viewerIndex, activeIndex, scrollToCard]);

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
        {/* Header + Booking Score + Reel Controls */}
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
                  onClick={() => scrollToCard(activeIndex - 1)}
                  aria-label={lang === 'en' ? 'Previous review' : 'Testimonio anterior'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToCard(activeIndex + 1)}
                  aria-label={lang === 'en' ? 'Next review' : 'Siguiente testimonio'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Horizontal Swipeable Reviews & Video Testimonials Reel */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 pt-1 sm:mt-12 sm:gap-6"
        >
          {items.map((rev, idx) => {
            const revVideoUrl = resolveMediaUrl(rev.video_url);
            const hasVideo = Boolean(revVideoUrl && !failedVideos[rev.id || idx]);
            const revPhotos = extractOrderedUrls(rev);
            const primaryPhoto = revPhotos[0] || '';
            const hasImage = Boolean(primaryPhoto);
            const hasMedia = hasVideo || hasImage;
            const quoteText = pick(rev, 'text');
            const score = Number(rev.rating || 10).toFixed(1);

            if (hasMedia) {
              return (
                <article
                  key={rev.id || idx}
                  className="group relative flex min-h-[420px] w-[82vw] max-w-[340px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[2rem] border border-sage-200/80 bg-sage-950 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-luxury sm:min-h-[440px] sm:w-[335px] sm:snap-start lg:w-[355px]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setViewerMuted(false);
                      setViewerIndex(idx);
                    }}
                    aria-label={rev.author || 'Testimonio'}
                    className="absolute inset-0 h-full w-full text-left focus:outline-none"
                  >
                    {hasVideo ? (
                      <video
                        src={revVideoUrl}
                        poster={primaryPhoto || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        onError={() => markVideoFailed(rev.id || idx)}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <img
                        src={primaryPhoto}
                        alt={rev.author || 'Testimonio La Font'}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
                  </button>

                  {/* Top Rating & Reel Indicator */}
                  <div className="pointer-events-none relative z-10 flex items-center justify-between p-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                      <Star className="h-3.5 w-3.5 fill-current text-gold-400" />
                      <span>{score} / 10</span>
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/45 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur-md">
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

                  {/* Bottom Quote & Author */}
                  <button
                    type="button"
                    onClick={() => {
                      setViewerMuted(false);
                      setViewerIndex(idx);
                    }}
                    className="relative z-10 flex flex-col p-6 text-left text-white focus:outline-none"
                  >
                    {quoteText && (
                      <p className="line-clamp-4 text-sm leading-relaxed text-cream-100/95 italic">
                        “{quoteText}”
                      </p>
                    )}
                    <div className="mt-4 border-t border-white/20 pt-3.5">
                      <div className="font-serif text-xl font-semibold text-white">
                        {rev.author}
                      </div>
                      {rev.origin && (
                        <div className="text-xs text-cream-200/80">{rev.origin}</div>
                      )}
                    </div>
                  </button>
                </article>
              );
            }

            // Classic Luxury Editorial Written Testimonial Card inside the Reel track
            return (
              <article
                key={rev.id || idx}
                className="flex min-h-[340px] w-[82vw] max-w-[340px] shrink-0 snap-center flex-col rounded-[2rem] border border-sage-200/80 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-luxury sm:min-h-[360px] sm:w-[335px] sm:snap-start sm:p-7 lg:w-[355px]"
              >
                <div className="flex items-center justify-between">
                  <Quote className="h-8 w-8 text-sage-200" />
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-3 py-1 text-xs font-bold text-sage-700">
                    <Star className="h-3 w-3 fill-current text-gold-500" />
                    {score} / 10
                  </span>
                </div>

                <p className="mt-5 flex-1 text-sm leading-relaxed text-ink-muted italic">
                  “{quoteText}”
                </p>

                <div className="mt-6 border-t border-sage-100 pt-4">
                  <div className="font-serif text-xl font-semibold text-ink">{rev.author}</div>
                  {rev.origin && <div className="text-xs text-ink-muted">{rev.origin}</div>}
                </div>
              </article>
            );
          })}
        </div>

        {/* Pagination Dots */}
        {items.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {items.map((rev, idx) => (
              <button
                key={rev.id || idx}
                type="button"
                onClick={() => scrollToCard(idx)}
                aria-label={`Testimonio ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeIndex === idx ? 'w-7 bg-sage-600' : 'w-2 bg-sage-300 hover:bg-sage-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Full-Screen Vertical Testimonial Reel Modal */}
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
            {/* Background Video or Photo (or ambient dark luxury card if navigated to a text-only item) */}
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
                <div className="h-full w-full bg-gradient-to-br from-sage-900 via-sage-950 to-black" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/40" />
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

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                  <Star className="h-3.5 w-3.5 fill-current text-gold-400" />
                  <span>{Number(activeModalRev.rating || 10).toFixed(1)} / 10</span>
                </span>

                <div className="flex items-center gap-2">
                  {activeModalRev.video_url &&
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

            {/* Bottom Testimonial Text & Guest Info */}
            <div className="relative z-10 p-6 text-white">
              {(!activeModalRev.video_url || failedVideos[activeModalRev.id || viewerIndex]) &&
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
              {pick(activeModalRev, 'text') && (
                <p className="text-sm leading-relaxed text-cream-100/95 italic">
                  “{pick(activeModalRev, 'text')}”
                </p>
              )}
              <div className="mt-4 border-t border-white/20 pt-3.5">
                <div className="font-serif text-2xl font-semibold text-white">
                  {activeModalRev.author}
                </div>
                {activeModalRev.origin && (
                  <div className="text-xs text-cream-200/80">{activeModalRev.origin}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
