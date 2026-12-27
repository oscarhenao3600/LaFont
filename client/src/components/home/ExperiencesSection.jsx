import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Clock,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  Play,
  Volume2,
  VolumeX,
  X,
  MessageCircle,
  Expand,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { formatCOP, resolveMediaUrl } from '../../utils/format.js';
import { extractOrderedUrls } from '../admin/OrderedPhotoGalleryEditor.jsx';

function buildServiceWhatsAppUrl(whatsappNumber, serviceName, lang) {
  const cleanPhone = String(whatsappNumber || '').replace(/[^\d]/g, '');
  const msg =
    lang === 'en'
      ? `Hello La Font Ecolodge 🌿, I would like more information about the experience "${serviceName}".`
      : `Hola La Font Ecolodge 🌿, me gustaría recibir más información sobre el servicio adicional "${serviceName}".`;
  const baseUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : 'https://wa.me/';
  return `${baseUrl}?text=${encodeURIComponent(msg)}`;
}

function AutoPlayReelVideo({ src, poster, onError, className }) {
  const ref = useRef(null);

  const tryPlay = useCallback(() => {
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
  }, []);

  useEffect(() => {
    tryPlay();
  }, [src, tryPlay]);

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
      onLoadedData={tryPlay}
      onCanPlay={tryPlay}
      onError={onError}
      className={className}
    />
  );
}

export default function ExperiencesSection({ onBookWithExperience }) {
  const { lang, pick } = useLanguage();
  const { sections, settings } = useSite();
  const data = sections.experiences || {};
  const items = data.items || [];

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

  // Start infinite leftward carousel only when there are more than 3 items (no duplicate cards for <= 3)
  const enableLoop = items.length > 3;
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
      const stepPx = firstCard ? firstCard.offsetWidth + 24 : 330;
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

  const scrollToCard = useCallback(
    (index) => {
      const container = trackRef.current;
      if (!container || items.length === 0) return;
      pauseUntilRef.current = Date.now() + 2600;
      const clamped = ((index % items.length) + items.length) % items.length;
      const firstCard = container.children[0];
      const stepPx = firstCard ? firstCard.offsetWidth + 24 : 330;
      container.scrollTo({ left: clamped * stepPx, behavior: 'smooth' });
      setActiveIndex(clamped);
    },
    [items.length]
  );

  const handleTrackScroll = () => {
    const container = trackRef.current;
    if (!container || items.length === 0) return;
    const firstCard = container.children[0];
    if (!firstCard) return;
    const stepPx = firstCard.offsetWidth + 24;
    if (stepPx <= 0) return;
    setActiveIndex(Math.round(container.scrollLeft / stepPx) % items.length);
  };

  // Continuous infinite leftward reel glide (wraps seamlessly back to start)
  useEffect(() => {
    if (!enableLoop || isPaused || viewerIndex !== null) return undefined;
    let rafId = 0;
    let lastTime = 0;
    const SPEED_PX_PER_SEC = 34;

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

  // Keyboard navigation for full-screen Reel Viewer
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

  const activeModalItem = viewerIndex !== null ? items[viewerIndex] : null;
  const activeModalPhotos = activeModalItem ? extractOrderedUrls(activeModalItem) : [];

  return (
    <section id="experiencias" className="bg-cream-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Carousel Controls */}
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="section-eyebrow">
              {pick(data, 'eyebrow') || 'SERVICIOS ADICIONALES & EXPERIENCIAS'}
            </span>
            <h2 className="section-title mt-3">{pick(data, 'title')}</h2>
            <p className="mt-4 whitespace-pre-line text-justify text-base text-ink-muted sm:text-lg">
              {pick(data, 'description')}
            </p>
          </div>

          {enableLoop && (
            <div className="hidden items-center gap-2.5 sm:flex">
              <button
                type="button"
                onClick={() => stepCarousel(-1)}
                aria-label={lang === 'en' ? 'Previous service' : 'Servicio anterior'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepCarousel(1)}
                aria-label={lang === 'en' ? 'Next service' : 'Siguiente servicio'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sage-300 bg-white text-sage-800 shadow-soft transition-all hover:border-sage-600 hover:bg-sage-600 hover:text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        {/* Continuous Infinite Leftward Vertical-Portrait Reel Track */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="no-scrollbar mt-10 flex gap-5 overflow-x-auto pb-4 pt-1 sm:mt-12 sm:gap-6"
        >
          {renderedItems.map((exp, loopIdx) => {
            const idx = loopIdx % items.length;
            const expVideoUrl = resolveMediaUrl(exp.video_url);
            const hasVideo = Boolean(expVideoUrl && !failedVideos[exp.id || idx]);
            const expPhotos = extractOrderedUrls(exp);
            const posterUrl = expPhotos[0] || '';
            const isComingSoon = Boolean(exp.coming_soon);
            const serviceName = pick(exp, 'name');

            return (
              <article
                key={`${exp.id || idx}-${loopIdx}`}
                className="group relative flex w-[80vw] max-w-[320px] shrink-0 flex-col overflow-hidden rounded-[2rem] border border-sage-200/80 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-luxury sm:w-[305px] lg:w-[320px]"
              >
                {/* Unobstructed Portrait Video or Photo Container */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-sage-950">
                  <button
                    type="button"
                    onClick={() => {
                      setViewerMuted(false);
                      setViewerIndex(idx);
                    }}
                    aria-label={serviceName}
                    className="h-full w-full text-left focus:outline-none"
                  >
                    {hasVideo ? (
                      <AutoPlayReelVideo
                        src={expVideoUrl}
                        poster={posterUrl || undefined}
                        onError={() => markVideoFailed(exp.id || idx)}
                        className="h-full w-full object-contain"
                      />
                    ) : posterUrl ? (
                      <img
                        src={posterUrl}
                        alt={serviceName}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sage-900 via-sage-800 to-sage-950 p-8">
                        <img
                          src="/images/brand/logo-cream.png"
                          alt={serviceName}
                          className="h-16 w-auto object-contain opacity-30"
                        />
                      </div>
                    )}
                  </button>

                  {/* Top Reel Badges */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3.5">
                    {isComingSoon ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/60 bg-amber-500/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm backdrop-blur-md">
                        <Sparkles className="h-3 w-3" />
                        {lang === 'en' ? 'Coming Soon' : 'Próximamente'}
                      </span>
                    ) : pick(exp, 'duration') ? (
                      <span className="inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                        <Clock className="h-3 w-3 shrink-0 text-gold-400" />
                        <span className="truncate">{pick(exp, 'duration')}</span>
                      </span>
                    ) : (
                      <span />
                    )}

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-black/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur-md">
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
                </div>

                {/* Below Media: Clean Editorial Title, Description, Price & Direct CTA */}
                <div className="flex flex-1 flex-col justify-between p-5 text-ink">
                  <button
                    type="button"
                    onClick={() => {
                      setViewerMuted(false);
                      setViewerIndex(idx);
                    }}
                    className="text-left focus:outline-none"
                  >
                    <h3 className="font-serif text-2xl font-semibold leading-snug text-ink">
                      {serviceName}
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-justify text-xs leading-relaxed text-ink-muted">
                      {pick(exp, 'desc')}
                    </p>
                  </button>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-sage-200/80 pt-3.5">
                    <div className="min-w-0">
                      {isComingSoon ? (
                        <span className="text-xs font-semibold text-amber-700">
                          {lang === 'en' ? 'New experience' : 'Nueva experiencia'}
                        </span>
                      ) : Number(exp.price) > 0 ? (
                        <span className="font-serif text-xl font-bold text-ink">
                          {formatCOP(exp.price)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-sage-700">
                          <Sparkles className="h-3.5 w-3.5 text-gold-500" />
                          {lang === 'en' ? 'On request' : 'Bajo solicitud'}
                        </span>
                      )}
                    </div>

                    {!isComingSoon && exp.addable_to_booking && onBookWithExperience ? (
                      <button
                        type="button"
                        onClick={() => onBookWithExperience(exp.id)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-sage-700"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span>{lang === 'en' ? 'Add to stay' : 'Añadir'}</span>
                      </button>
                    ) : (
                      <a
                        href={buildServiceWhatsAppUrl(
                          settings.whatsapp_number,
                          serviceName,
                          lang
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sage-300 bg-cream-50 px-3.5 py-1.5 text-xs font-semibold text-sage-800 transition-all hover:bg-sage-600 hover:text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>{lang === 'en' ? 'Inquire' : 'Consultar'}</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Pagination Dots */}
        {enableLoop && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {items.map((exp, idx) => (
              <button
                key={exp.id || idx}
                type="button"
                onClick={() => scrollToCard(idx)}
                aria-label={`Reel ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeIndex === idx ? 'w-7 bg-sage-600' : 'w-2 bg-sage-300 hover:bg-sage-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Full-Screen Vertical Reel Lightbox Modal */}
      {activeModalItem && (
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
            {/* Media Layer */}
            <div className="absolute inset-0">
              {resolveMediaUrl(activeModalItem.video_url) &&
              !failedVideos[activeModalItem.id || viewerIndex] ? (
                <video
                  key={resolveMediaUrl(activeModalItem.video_url)}
                  src={resolveMediaUrl(activeModalItem.video_url)}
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
                  alt={pick(activeModalItem, 'name')}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sage-900 via-sage-950 to-black">
                  <img
                    src="/images/brand/logo-cream.png"
                    alt="La Font Ecolodge"
                    className="h-20 w-auto object-contain opacity-30"
                  />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40" />
            </div>

            {/* Top Progress Segments + Controls */}
            <div className="relative z-10 p-4">
              <div className="mb-3 flex gap-1.5">
                {items.map((it, i) => (
                  <button
                    key={it.id || i}
                    type="button"
                    onClick={() => setViewerIndex(i)}
                    aria-label={`Reel ${i + 1}`}
                    className={`h-1 flex-1 rounded-full transition-all ${
                      i === viewerIndex ? 'bg-white' : 'bg-white/35'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between">
                {activeModalItem.coming_soon ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    <Sparkles className="h-3 w-3" />
                    {lang === 'en' ? 'Coming Soon' : 'Próximamente'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
                    <Clock className="h-3 w-3 text-gold-400" />
                    {pick(activeModalItem, 'duration') || 'La Font Ecolodge'}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  {activeModalItem.video_url &&
                    !failedVideos[activeModalItem.id || viewerIndex] && (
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

            {/* Side Prev / Next Tap Arrows */}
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

            {/* Bottom Caption & Action */}
            <div className="relative z-10 p-5 text-white">
              {(!activeModalItem.video_url || failedVideos[activeModalItem.id || viewerIndex]) &&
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
              <h3 className="font-serif text-2xl font-semibold leading-tight">
                {pick(activeModalItem, 'name')}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-cream-100/90">
                {pick(activeModalItem, 'desc')}
              </p>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                <div>
                  {activeModalItem.coming_soon ? (
                    <span className="text-xs font-semibold text-gold-400">
                      {lang === 'en' ? 'Available soon' : 'Disponible próximamente'}
                    </span>
                  ) : Number(activeModalItem.price) > 0 ? (
                    <span className="font-serif text-2xl font-bold text-white">
                      {formatCOP(activeModalItem.price)}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-cream-200">
                      {lang === 'en' ? 'On request' : 'Bajo solicitud'}
                    </span>
                  )}
                </div>

                {!activeModalItem.coming_soon &&
                activeModalItem.addable_to_booking &&
                onBookWithExperience ? (
                  <button
                    type="button"
                    onClick={() => {
                      const id = activeModalItem.id;
                      setViewerIndex(null);
                      onBookWithExperience(id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-white"
                  >
                    <PlusCircle className="h-4 w-4 text-sage-700" />
                    <span>{lang === 'en' ? 'Add to stay' : 'Agregar a reserva'}</span>
                  </button>
                ) : (
                  <a
                    href={buildServiceWhatsAppUrl(
                      settings.whatsapp_number,
                      pick(activeModalItem, 'name'),
                      lang
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1ebe5d]"
                  >
                    <MessageCircle className="h-4 w-4 fill-current" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
