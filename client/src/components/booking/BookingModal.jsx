import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  Calendar,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import AvailabilityCalendar from './AvailabilityCalendar.jsx';
import { calculateNights, formatCOP, formatUSD, formatHumanDate } from '../../utils/format.js';
import { calculateStayPricing } from '../../utils/pricing.js';
import { buildReservationWhatsAppUrl } from '../../utils/whatsapp.js';

export default function BookingModal({
  cabin,
  initialCheckIn = '',
  initialCheckOut = '',
  initialGuests = 2,
  initialExperienceIds = [],
  onClose,
}) {
  const { lang, t, pick } = useLanguage();
  const { settings, sections } = useSite();
  const usdRate = Number(settings.usd_exchange_rate) || 4100;

  const [step, setStep] = useState(1); // 1: Dates & Extras, 2: Guest Details, 3: WhatsApp Checkout
  const [blockedDates, setBlockedDates] = useState([]);
  const [loadingCal, setLoadingCal] = useState(true);

  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guestsCount, setGuestsCount] = useState(Math.min(initialGuests || 2, cabin.max_guests));
  const [selectedExtras, setSelectedExtras] = useState(initialExperienceIds);

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const addableExperiences = (sections.experiences?.items || []).filter(
    (item) => item.addable_to_booking && !item.coming_soon
  );

  useEffect(() => {
    let active = true;
    setLoadingCal(true);
    api
      .getCabinAvailability(cabin.id)
      .then((res) => {
        if (active) setBlockedDates(res.blockedDates || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCal(false);
      });
    return () => {
      active = false;
    };
  }, [cabin.id]);

  // Prevent background scroll when modal is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const nights = calculateNights(checkIn, checkOut);
  const stayPricing = calculateStayPricing(
    checkIn,
    checkOut,
    cabin.price_per_night,
    cabin.premium_price_per_night
  );
  const accommodationTotal = stayPricing.accommodationTotal;
  const extrasTotal = addableExperiences
    .filter((ex) => selectedExtras.includes(ex.id))
    .reduce((sum, ex) => sum + (Number(ex.price) || 0), 0);
  const estimatedTotal = accommodationTotal + extrasTotal;

  const toggleExtra = (id) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGoStep2 = () => {
    setError('');
    if (!checkIn || !checkOut || nights < 1) {
      setError(
        lang === 'en'
          ? 'Please select valid check-in and check-out dates on the calendar.'
          : 'Por favor selecciona tu fecha de llegada y salida en el calendario.'
      );
      return;
    }
    setStep(2);
  };

  const handleSubmitReservation = async (e) => {
    e.preventDefault();
    setError('');

    if (guestName.trim().length < 2) {
      setError(lang === 'en' ? 'Please enter your full name.' : 'Ingresa tu nombre completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
      setError(lang === 'en' ? 'Please enter a valid email.' : 'Ingresa un correo electrónico válido.');
      return;
    }
    if (guestPhone.trim().length < 6) {
      setError(lang === 'en' ? 'Please enter your phone/WhatsApp.' : 'Ingresa tu teléfono o WhatsApp.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.createReservation({
        cabinId: cabin.id,
        checkIn,
        checkOut,
        guestsCount: Number(guestsCount),
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        extras: selectedExtras,
        specialRequests: specialRequests.trim(),
        language: lang,
      });

      const waUrl = buildReservationWhatsAppUrl({
        reservation: data.reservation,
        whatsappNumber: data.whatsapp?.number || settings.whatsapp_number,
        greeting: data.whatsapp?.greeting,
        lang,
      });

      setCreatedResult({ ...data, waUrl });
      setStep(3);
    } catch (err) {
      setError(err.message || 'No se pudo procesar tu solicitud de reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2.5 backdrop-blur-sm sm:p-6"
    >
      <div className="relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-cream-50 shadow-2xl sm:rounded-[2rem]">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-sage-200 bg-white px-4 py-3.5 sm:px-8 sm:py-4">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-sage-600 sm:text-[11px] sm:tracking-[0.2em]">
              {lang === 'en' ? 'Direct Reservation' : 'Reserva Directa'} · La Font Ecolodge
            </p>
            <h2 className="truncate font-serif text-xl font-semibold text-ink sm:text-2xl">
              {pick(cabin, 'name')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="shrink-0 rounded-full p-2 text-ink-muted transition-colors hover:bg-sage-100 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="flex items-center justify-center gap-2.5 border-b border-sage-100 bg-cream-100/70 px-4 py-2.5 text-xs font-medium sm:gap-3 sm:px-6 sm:py-3">
          {[
            { num: 1, label: t('booking_step1') },
            { num: 2, label: t('booking_step2') },
            { num: 3, label: t('booking_step3') },
          ].map((s, idx) => (
            <React.Fragment key={s.num}>
              <div
                className={`inline-flex items-center gap-1.5 ${
                  step >= s.num ? 'font-semibold text-sage-800' : 'text-ink-muted/60'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                    step > s.num
                      ? 'bg-emerald-600 text-white'
                      : step === s.num
                        ? 'bg-sage-600 text-white'
                        : 'bg-sage-200 text-sage-700'
                  }`}
                >
                  {step > s.num ? '✓' : s.num}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {idx < 2 && <div className="h-px w-6 bg-sage-200 sm:w-10" />}
            </React.Fragment>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {error && (
            <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* STEP 1: Dates, Guests & Optional Experiences */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
              <div className="min-w-0 lg:col-span-7">
                <AvailabilityCalendar
                  blockedDates={blockedDates}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  loading={loadingCal}
                  hasPremiumRate={Number(cabin.premium_price_per_night) > 0}
                  onRangeChange={({ checkIn: ci, checkOut: co }) => {
                    setCheckIn(ci);
                    setCheckOut(co);
                    setError('');
                  }}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:col-span-5">
                {/* Guests */}
                <div className="min-w-0 rounded-2xl border border-sage-200 bg-white p-4">
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
                    <Users className="h-4 w-4 shrink-0" />
                    <span>{t('search_guests')}</span>
                  </label>
                  <select
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                    className="input-luxury py-2.5"
                  >
                    {Array.from({ length: cabin.max_guests }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? t('guest_singular') : t('guest_plural')}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Add-on Experiences */}
                {addableExperiences.length > 0 && (
                  <div className="rounded-2xl border border-sage-200 bg-white p-4">
                    <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-700">
                      <Sparkles className="h-3.5 w-3.5 text-gold-500" />
                      <span>
                        {lang === 'en' ? 'Optional Experiences' : 'Experiencias Opcionales'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {addableExperiences.map((exp) => {
                        const checked = selectedExtras.includes(exp.id);
                        return (
                          <label
                            key={exp.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                              checked
                                ? 'border-sage-500 bg-sage-50'
                                : 'border-sage-100 hover:bg-cream-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExtra(exp.id)}
                              className="mt-0.5 h-4 w-4 rounded border-sage-300 text-sage-600 focus:ring-sage-500"
                            />
                            <div className="flex-1">
                              <div className="font-semibold text-ink">{pick(exp, 'name')}</div>
                              <div className="text-sage-600">{formatCOP(exp.price)}</div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="rounded-2xl bg-sage-900 p-4 text-cream-100 sm:p-5">
                  {stayPricing.premiumNights > 0 ? (
                    <div className="space-y-1.5">
                      {stayPricing.standardNights > 0 && (
                        <div className="flex items-start justify-between gap-2 text-xs text-cream-200/80">
                          <span>
                            {formatCOP(stayPricing.standardRate)} × {stayPricing.standardNights}{' '}
                            {stayPricing.standardNights === 1
                              ? t('night_singular')
                              : t('night_plural')}{' '}
                            ({t('weekday_rate_label')})
                          </span>
                          <span className="shrink-0 font-medium">
                            {formatCOP(stayPricing.standardNights * stayPricing.standardRate)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-2 text-xs text-amber-200">
                        <span>
                          {formatCOP(stayPricing.premiumRate)} × {stayPricing.premiumNights}{' '}
                          {stayPricing.premiumNights === 1
                            ? t('night_singular')
                            : t('night_plural')}{' '}
                          ({t('premium_experience_label')})
                        </span>
                        <span className="shrink-0 font-medium">
                          {formatCOP(stayPricing.premiumNights * stayPricing.premiumRate)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2 text-xs text-cream-200/80">
                      <span>
                        {formatCOP(cabin.price_per_night)} × {nights}{' '}
                        {nights === 1 ? t('night_singular') : t('night_plural')}
                      </span>
                      <span className="shrink-0 font-medium">{formatCOP(accommodationTotal)}</span>
                    </div>
                  )}
                  {extrasTotal > 0 && (
                    <div className="mt-2 flex items-start justify-between gap-2 text-xs text-cream-200/80">
                      <span>{lang === 'en' ? 'Experiences' : 'Experiencias'}</span>
                      <span className="shrink-0 font-medium">{formatCOP(extrasTotal)}</span>
                    </div>
                  )}
                  <div className="mt-3 flex items-baseline justify-between border-t border-white/15 pt-3">
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      {lang === 'en' ? 'Estimated Total' : 'Total Estimado'}
                    </span>
                    <div className="text-right">
                      <div className="font-serif text-2xl font-bold text-white">
                        {formatCOP(estimatedTotal)}
                      </div>
                      {lang === 'en' && estimatedTotal > 0 && (
                        <div className="text-[11px] text-gold-400">
                          ≈ {formatUSD(estimatedTotal, usdRate)} USD
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Guest Information */}
          {step === 2 && (
            <form id="guest-booking-form" onSubmit={handleSubmitReservation} className="space-y-5">
              {/* Compact Stay Summary */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-200 bg-white p-4 text-sm">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-sage-600" />
                  <span className="font-semibold text-ink">
                    {formatHumanDate(checkIn, lang)} → {formatHumanDate(checkOut, lang)}
                  </span>
                  <span className="text-xs text-ink-muted">
                    ({nights} {nights === 1 ? t('night_singular') : t('night_plural')} · {guestsCount}{' '}
                    {guestsCount === 1 ? t('guest_singular') : t('guest_plural')})
                  </span>
                </div>
                <span className="font-serif text-xl font-bold text-sage-700">
                  {formatCOP(estimatedTotal)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0 sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-sage-700">
                    {lang === 'en' ? 'Full Name *' : 'Nombre completo *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g. Laura Gómez' : 'Ej. Laura Gómez'}
                    className="input-luxury"
                  />
                </div>

                <div className="min-w-0">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-sage-700">
                    {lang === 'en' ? 'Email Address *' : 'Correo electrónico *'}
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="nombre@correo.com"
                    className="input-luxury"
                  />
                </div>

                <div className="min-w-0">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-sage-700">
                    {lang === 'en' ? 'WhatsApp / Phone *' : 'Teléfono / WhatsApp *'}
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={40}
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+57 300 123 4567"
                    className="input-luxury"
                  />
                </div>

                <div className="min-w-0 sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-sage-700">
                    {lang === 'en'
                      ? 'Special Requests (Optional)'
                      : 'Solicitudes especiales (Opcional)'}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Arrival time, dietary preferences, anniversary celebration...'
                        : 'Hora estimada de llegada, alergias alimentarias, celebración especial...'
                    }
                    className="input-luxury"
                  />
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-900">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <p>{t('booking_whatsapp_note')}</p>
              </div>
            </form>
          )}

          {/* STEP 3: Created & Redirect to La Font WhatsApp for Payment */}
          {step === 3 && createdResult && (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <h3 className="mt-4 font-serif text-3xl font-semibold text-ink">
                {t('booking_success_title')}
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-ink-muted">
                {t('booking_success_desc')}
              </p>

              {/* Reservation Code Card */}
              <div className="mx-auto mt-6 max-w-md rounded-2xl border border-sage-200 bg-white p-5 text-left shadow-soft">
                <div className="flex items-center justify-between border-b border-sage-100 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {lang === 'en' ? 'Booking Reference' : 'Código de Reserva'}
                  </span>
                  <span className="rounded-lg bg-sage-100 px-3 py-1 font-mono text-sm font-bold text-sage-800">
                    {createdResult.reservation.code}
                  </span>
                </div>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-ink-muted">{lang === 'en' ? 'Cabin' : 'Cabaña'}:</span>
                    <span className="text-right font-semibold text-ink">{pick(cabin, 'name')}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-ink-muted">{lang === 'en' ? 'Dates' : 'Fechas'}:</span>
                    <span className="text-right font-medium text-ink">
                      {formatHumanDate(createdResult.reservation.checkIn, lang)} →{' '}
                      {formatHumanDate(createdResult.reservation.checkOut, lang)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="shrink-0 text-ink-muted">
                      {lang === 'en' ? 'Estimated Total' : 'Total estimado'}:
                    </span>
                    <span className="text-right font-serif text-lg font-bold text-sage-700">
                      {formatCOP(createdResult.reservation.estimatedTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Primary WhatsApp Payment Action */}
              <div className="mt-7 flex flex-col items-center gap-3">
                <a
                  href={createdResult.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full max-w-md items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-8 py-4 text-sm font-bold tracking-wide text-white shadow-luxury transition-all hover:scale-[1.01] hover:bg-[#1ebe5d]"
                >
                  <MessageCircle className="h-5 w-5 fill-current" />
                  <span>{t('open_whatsapp')}</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  {lang === 'en' ? 'Return to website' : 'Volver a la página'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        {step < 3 && (
          <div className="flex items-center justify-between gap-3 border-t border-sage-200 bg-white px-4 py-3.5 sm:px-8 sm:py-4">
            {step === 1 ? (
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-ink"
              >
                {lang === 'en' ? 'Cancel' : 'Cancelar'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-700 hover:text-sage-900"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>{t('booking_back')}</span>
              </button>
            )}

            {step === 1 ? (
              <button
                type="button"
                onClick={handleGoStep2}
                disabled={!checkIn || !checkOut}
                className="btn-luxury px-5 py-3 text-xs uppercase tracking-wider sm:px-7"
              >
                <span>{t('booking_continue')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            ) : (
              <button
                type="submit"
                form="guest-booking-form"
                disabled={submitting}
                className="inline-flex min-w-0 items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-white shadow-md transition-all hover:bg-[#1ebe5d] disabled:opacity-50 sm:px-7"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <MessageCircle className="h-4 w-4 shrink-0 fill-current" />
                )}
                <span className="truncate">{t('booking_submit')}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
