import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Maximize2,
  BedDouble,
  Mountain,
  Check,
  Calendar,
  MessageCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import WhatsAppFloat from '../components/layout/WhatsAppFloat.jsx';
import AvailabilityCalendar from '../components/booking/AvailabilityCalendar.jsx';
import BookingModal from '../components/booking/BookingModal.jsx';
import { api } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { formatCOP, formatUSD, calculateNights } from '../utils/format.js';
import { calculateStayPricing } from '../utils/pricing.js';

export default function CabinDetailPage() {
  const { slug } = useParams();
  const { lang, t, pick } = useLanguage();
  const { settings } = useSite();
  const usdRate = Number(settings.usd_exchange_rate) || 4100;

  const [cabin, setCabin] = useState(null);
  const [blockedDates, setBlockedDates] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [openModal, setOpenModal] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    api
      .getCabin(slug)
      .then((res) => {
        setCabin(res.cabin);
        return api.getCabinAvailability(res.cabin.id);
      })
      .then((avail) => {
        setBlockedDates(avail.blockedDates || []);
      })
      .catch((err) => setError(err.message || 'Cabaña no encontrada'))
      .finally(() => setLoading(false));
  }, [slug]);

  const nights = calculateNights(checkIn, checkOut);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50">
        <p className="text-sm text-sage-600">{lang === 'en' ? 'Loading suite...' : 'Cargando cabaña...'}</p>
      </div>
    );
  }

  if (error || !cabin) {
    return (
      <div className="min-h-screen bg-cream-50">
        <Navbar />
        <div className="mx-auto max-w-xl px-4 py-36 text-center">
          <h1 className="font-serif text-4xl font-semibold text-ink">
            {lang === 'en' ? 'Cabin not found' : 'Cabaña no encontrada'}
          </h1>
          <Link to="/" className="btn-luxury mt-6">
            <ArrowLeft className="h-4 w-4" />
            <span>{t('back_to_cabins')}</span>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const images = Array.isArray(cabin.images)
    ? cabin.images.filter(
        (u) => typeof u === 'string' && u.trim() && !u.includes('/images/ecolodge/')
      )
    : [];
  const hasPremiumPrice = Number(cabin.premium_price_per_night) > 0;
  const stayPricing = calculateStayPricing(
    checkIn,
    checkOut,
    cabin.price_per_night,
    cabin.premium_price_per_night
  );

  return (
    <div className="min-h-screen bg-cream-50">
      <Navbar onQuickBook={() => setOpenModal(true)} />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <Link
          to="/#cabanas"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sage-600 hover:text-sage-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('back_to_cabins')}</span>
        </Link>

        {/* Title & Rate Header */}
        <div className="mt-5 flex flex-col justify-between gap-4 border-b border-sage-200 pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-serif text-4xl font-semibold text-ink sm:text-5xl">
              {pick(cabin, 'name')}
            </h1>
            <p className="mt-2 text-base text-sage-700">{pick(cabin, 'subtitle')}</p>
          </div>
          <div className="flex flex-col gap-2 text-left md:items-end md:text-right">
            <div>
              {hasPremiumPrice && (
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t('weekday_rate_label')}
                </span>
              )}
              <span className="font-serif text-3xl font-bold text-ink">
                {formatCOP(cabin.price_per_night)}
              </span>
              <span className="ml-1 text-sm text-ink-muted">{t('per_night')}</span>
              {lang === 'en' && (
                <p className="text-xs text-sage-600">≈ {formatUSD(cabin.price_per_night, usdRate)} USD</p>
              )}
            </div>

            {hasPremiumPrice && (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-gold-400/50 bg-amber-50/80 px-4 py-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  {t('premium_experience_label')}
                </span>
                <span className="text-xs text-amber-800/80">({t('weekend_rate_hint')})</span>
                <span className="font-serif text-xl font-bold text-ink">
                  {formatCOP(cabin.premium_price_per_night)}
                </span>
                <span className="text-xs text-ink-muted">{t('per_night')}</span>
                {lang === 'en' && (
                  <span className="text-[11px] text-sage-700">
                    (≈ {formatUSD(cabin.premium_price_per_night, usdRate)} USD)
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Ordered Multi-photo Gallery (#1 Principal, #2 Secundaria, #3...) */}
        <div className="mt-8 space-y-3">
          <div className="relative overflow-hidden rounded-3xl bg-cream-200/70 shadow-luxury sm:rounded-[2rem]">
            {images.length > 0 ? (
              <img
                src={images[activeImg] || images[0]}
                alt={`${pick(cabin, 'name')} — ${activeImg + 1}`}
                className="aspect-[16/10] max-h-[560px] w-full object-contain transition-all duration-300"
              />
            ) : (
              <div className="flex aspect-[16/10] max-h-[560px] w-full items-center justify-center bg-gradient-to-br from-sage-900 via-sage-800 to-sage-950 p-12">
                <img
                  src="/images/brand/logo-cream.png"
                  alt={pick(cabin, 'name')}
                  className="h-24 w-auto object-contain opacity-35"
                />
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImg((i) => (i - 1 + images.length) % images.length)}
                  aria-label="Foto anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2.5 text-white backdrop-blur-md transition-colors hover:bg-black/70 sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImg((i) => (i + 1) % images.length)}
                  aria-label="Siguiente foto"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2.5 text-white backdrop-blur-md transition-colors hover:bg-black/70 sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute bottom-3 right-4 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {activeImg + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 pt-1 sm:gap-3">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border-2 transition-all sm:h-24 sm:w-36 ${
                    activeImg === i
                      ? 'border-sage-600 shadow-md ring-2 ring-sage-500/30'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${pick(cabin, 'name')} ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Content + Interactive Availability Sidebar */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:mt-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Narrative & Amenities */}
          <div className="min-w-0 space-y-8 lg:col-span-7">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <div className="min-w-0 rounded-2xl border border-sage-200 bg-white p-4">
                <Users className="h-5 w-5 text-sage-600" />
                <div className="mt-2 text-xs text-ink-muted">{t('search_guests')}</div>
                <div className="font-semibold text-ink">Máx. {cabin.max_guests}</div>
              </div>
              <div className="min-w-0 rounded-2xl border border-sage-200 bg-white p-4">
                <Maximize2 className="h-5 w-5 text-sage-600" />
                <div className="mt-2 text-xs text-ink-muted">{lang === 'en' ? 'Area' : 'Área'}</div>
                <div className="font-semibold text-ink">{cabin.size_sqm} m²</div>
              </div>
              <div className="min-w-0 rounded-2xl border border-sage-200 bg-white p-4">
                <BedDouble className="h-5 w-5 text-sage-600" />
                <div className="mt-2 text-xs text-ink-muted">{lang === 'en' ? 'Bed' : 'Cama'}</div>
                <div className="text-xs font-semibold text-ink">{pick(cabin, 'bed_type')}</div>
              </div>
              <div className="min-w-0 rounded-2xl border border-sage-200 bg-white p-4">
                <Mountain className="h-5 w-5 text-sage-600" />
                <div className="mt-2 text-xs text-ink-muted">{lang === 'en' ? 'View' : 'Vista'}</div>
                <div className="text-xs font-semibold text-ink">{pick(cabin, 'view')}</div>
              </div>
            </div>

            <div>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                {lang === 'en' ? 'About this sanctuary' : 'Acerca de este refugio'}
              </h2>
              <p className="mt-4 whitespace-pre-line text-justify text-base leading-relaxed text-ink-muted">
                {pick(cabin, 'description')}
              </p>
            </div>

            {cabin.amenities?.length > 0 && (
              <div>
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  {lang === 'en' ? 'Included Amenities' : 'Amenidades Incluidas'}
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {cabin.amenities.map((am, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 rounded-xl border border-sage-100 bg-white px-4 py-3 text-sm text-ink"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span>{pick(am)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Live Availability & Instant WhatsApp Booking Card */}
          <div className="min-w-0 lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-3xl border border-sage-200 bg-white p-4 shadow-luxury sm:rounded-[2rem] sm:p-6">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 shrink-0 text-sage-600" />
                <h2 className="font-serif text-2xl font-semibold text-ink">{t('calendar_title')}</h2>
              </div>

              <AvailabilityCalendar
                blockedDates={blockedDates}
                checkIn={checkIn}
                checkOut={checkOut}
                hasPremiumRate={hasPremiumPrice}
                onRangeChange={({ checkIn: ci, checkOut: co }) => {
                  setCheckIn(ci);
                  setCheckOut(co);
                }}
              />

              {nights > 0 && (
                <div className="space-y-1.5 rounded-2xl bg-sage-50 px-4 py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sage-800">
                      {nights} {nights === 1 ? t('night_singular') : t('night_plural')}
                    </span>
                    <span className="font-serif text-xl font-bold text-sage-900">
                      {formatCOP(stayPricing.accommodationTotal)}
                    </span>
                  </div>
                  {stayPricing.premiumNights > 0 && (
                    <div className="text-[11px] text-sage-700">
                      {stayPricing.standardNights > 0 && (
                        <span>
                          {stayPricing.standardNights} {t('weekday_rate_label').toLowerCase()} (
                          {formatCOP(stayPricing.standardRate)}) ·{' '}
                        </span>
                      )}
                      <span className="font-semibold text-amber-900">
                        {stayPricing.premiumNights} {t('premium_experience_label')} (
                        {formatCOP(stayPricing.premiumRate)})
                      </span>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setOpenModal(true)}
                className="btn-luxury w-full py-4 text-xs uppercase tracking-widest"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {nights > 0
                    ? lang === 'en'
                      ? 'Continue Booking to WhatsApp'
                      : 'Continuar Reserva hacia WhatsApp'
                    : t('book_cabin')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />

      {openModal && (
        <BookingModal
          cabin={cabin}
          initialCheckIn={checkIn}
          initialCheckOut={checkOut}
          initialGuests={2}
          onClose={() => setOpenModal(false)}
        />
      )}
    </div>
  );
}
