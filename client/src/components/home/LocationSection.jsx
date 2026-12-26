import React from 'react';
import {
  MapPin,
  Navigation,
  Clock,
  ShieldCheck,
  ExternalLink,
  LogIn,
  LogOut,
  Calendar,
  Dog,
  Cat,
  PawPrint,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import SocialLinks, { getActiveSocialNetworks } from '../layout/SocialLinks.jsx';

function formatCheckTime(raw, fallback) {
  const val = String(raw || fallback || '').trim();
  const m = val.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return val || fallback;
  const h = Number(m[1]);
  const mins = m[2];
  if (h === 12 && mins === '00') return '12:00 m.';
  if (h === 0) return `12:${mins} a. m.`;
  if (h < 12) return `${h}:${mins} a. m.`;
  return `${h === 12 ? 12 : h - 12}:${mins} p. m.`;
}

export default function LocationSection() {
  const { lang, t, pick } = useLanguage();
  const { sections, settings } = useSite();
  const policies = sections.policies || {};
  const distances = policies.distances || [];
  const rules = policies.rules || [];

  const lat = Number(settings.map_lat) || 4.3737728;
  const lng = Number(settings.map_lng) || -75.7306276;
  const googleEmbedUrl = `https://maps.google.com/maps?q=${lat},${lng}&hl=${lang === 'en' ? 'en' : 'es'}&z=17&output=embed`;
  const googleMapsUrl =
    'https://www.google.com/maps/place/La+Font+Ecolodge/@4.3737728,-75.7306276,17z/data=!4m9!3m8!1s0x8e3857135e404d2d:0xd3e9cda59760afd5!5m2!4m1!1i2!8m2!3d4.3737728!4d-75.7306276!16s%2Fg%2F11y523jbxs';

  return (
    <section id="politicas" className="scroll-mt-20 bg-cream-100/80 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="section-eyebrow">{pick(policies, 'eyebrow') || 'INFORMACIÓN PRÁCTICA'}</span>
          <h2 className="section-title mt-3">{pick(policies, 'title')}</h2>
        </div>

        <div className="mt-12 space-y-10 lg:mt-14 lg:space-y-12">
          {/* 1. Full-Width Responsive Policies & Check-in Info */}
          <div className="flex min-w-0 flex-col gap-6">
            {/* Editorial Check-in, Check-out & Late Check-out Showcase */}
            <div className="rounded-3xl border border-gold-400/50 bg-white/95 p-6 shadow-soft sm:p-8 lg:p-10">
              {/* Centered Title with subtle gold lines */}
              <div className="mx-auto max-w-2xl text-center">
                <div className="flex items-center justify-center gap-3 sm:gap-5">
                  <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold-500 sm:w-16" />
                  <h3 className="font-serif text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
                    {lang === 'en' ? 'Check-in & Check-out' : 'Check-in y Check-out'}
                  </h3>
                  <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold-500 sm:w-16" />
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {lang === 'en'
                    ? 'Review our arrival and departure times so you can plan your stay with peace of mind.'
                    : 'Conoce los horarios de ingreso y salida para que planifiques tu estadía con tranquilidad.'}
                </p>
              </div>

              {/* Check-in & Check-out Cards */}
              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="flex flex-col items-center rounded-2xl border border-gold-400/60 bg-cream-50/70 px-5 py-6 text-center shadow-sm">
                  <div className="flex items-center gap-2.5 text-sage-800">
                    <LogIn className="h-6 w-6 shrink-0 text-sage-700" />
                    <span className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                      Check-in
                    </span>
                  </div>
                  <div className="mt-4 inline-flex min-w-[11rem] items-center justify-center rounded-full bg-sage-800 px-7 py-2 font-serif text-2xl font-semibold tracking-wide text-white shadow-sm sm:text-3xl">
                    {formatCheckTime(settings.check_in_time, '15:00')}
                  </div>
                  <p className="mt-3.5 text-xs font-medium text-ink sm:text-sm">
                    {lang === 'en'
                      ? `Suite arrival starting at ${formatCheckTime(settings.check_in_time, '15:00')}`
                      : `Ingreso a la suite a partir de las ${formatCheckTime(settings.check_in_time, '15:00')}`}
                  </p>
                </div>

                <div className="flex flex-col items-center rounded-2xl border border-gold-400/60 bg-cream-50/70 px-5 py-6 text-center shadow-sm">
                  <div className="flex items-center gap-2.5 text-sage-800">
                    <LogOut className="h-6 w-6 shrink-0 text-sage-700" />
                    <span className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                      Check-out
                    </span>
                  </div>
                  <div className="mt-4 inline-flex min-w-[11rem] items-center justify-center rounded-full bg-sage-800 px-7 py-2 font-serif text-2xl font-semibold tracking-wide text-white shadow-sm sm:text-3xl">
                    {formatCheckTime(settings.check_out_time, '12:00')}
                  </div>
                  <p className="mt-3.5 text-xs font-medium text-ink sm:text-sm">
                    {lang === 'en'
                      ? `Suite departure at ${formatCheckTime(settings.check_out_time, '12:00')} (weekday rate)`
                      : `Salida de la suite a las ${formatCheckTime(settings.check_out_time, '12:00')} (tarifa entre semana)`}
                  </p>
                </div>
              </div>

              {/* Late Check-out Highlight Banner */}
              <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-2xl bg-sage-800 px-5 py-4 text-white shadow-soft sm:flex-row sm:px-7 sm:py-5">
                <div className="flex items-center gap-4 text-left">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-400/50 bg-sage-900/60 text-gold-400">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="border-l border-gold-400/40 pl-4">
                    <div className="font-serif text-xl font-semibold leading-tight text-white sm:text-2xl">
                      Late Check-out
                    </div>
                    <p className="mt-0.5 text-xs text-cream-100/90 sm:text-sm">
                      {lang === 'en'
                        ? 'Extend your stay until 1:30 p. m.'
                        : 'Extiende tu estadía hasta la 1:30 p. m.'}
                    </p>
                  </div>
                </div>

                <div className="w-full rounded-2xl border border-gold-400/40 bg-cream-50 px-4 py-2.5 text-center text-xs font-semibold leading-snug text-ink sm:w-auto sm:max-w-[230px]">
                  {lang === 'en'
                    ? 'Available with Weekend & Premium Experience rate'
                    : 'Disponible con Tarifa de fin de semana y Experiencia Premium'}
                </div>
              </div>

              {/* Recommendation Footnote */}
              <div className="mt-5 flex items-center justify-center gap-2 text-center text-xs font-medium text-ink-muted">
                <Calendar className="h-4 w-4 shrink-0 text-gold-600" />
                <span>
                  {lang === 'en'
                    ? 'We recommend keeping these schedules in mind when making your reservation.'
                    : 'Te recomendamos tener en cuenta estos horarios al momento de realizar tu reserva.'}
                </span>
              </div>
            </div>

            <div className="space-y-4 sm:space-y-5">
              {rules
                .filter((rule) => !/^check-in\s*\/\s*check-out$/i.test(String(pick(rule, 'title') || '').trim()))
                .map((rule, idx) => {
                  const titleText = pick(rule, 'title');
                  const isPetsPolicy =
                    rule.type === 'pets' || /mascota|pet/i.test(`${rule.title_es || ''} ${rule.title_en || ''}`);

                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border bg-white p-5 shadow-soft sm:p-7 ${
                        isPetsPolicy ? 'border-gold-400/60' : 'border-sage-200/80'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {isPetsPolicy ? (
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold-400/50 bg-cream-50 px-3 py-1.5 text-sage-800 shadow-sm">
                              <Dog className="h-4 w-4 text-sage-700" />
                              <Cat className="h-4 w-4 text-gold-600" />
                            </span>
                          ) : (
                            <ShieldCheck className="h-4 w-4 shrink-0 text-sage-600" />
                          )}
                          <h3 className="min-w-0 font-serif text-xl font-semibold text-ink sm:text-2xl">
                            {titleText}
                          </h3>
                        </div>

                        {isPetsPolicy && (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage-800 px-3 py-1 text-[11px] font-semibold tracking-wide text-cream-100">
                            <PawPrint className="h-3.5 w-3.5 text-gold-400" />
                            <span>Pet Friendly</span>
                          </span>
                        )}
                      </div>

                      <p className="mt-3 whitespace-pre-line text-justify text-sm font-medium leading-relaxed tracking-[0.005em] text-ink">
                        {pick(rule, 'body')}
                      </p>
                    </div>
                  );
                })}
            </div>

            <div className="whitespace-pre-line rounded-2xl bg-sage-800 p-5 text-justify text-xs leading-relaxed text-cream-100 sm:p-6 sm:text-sm">
              {pick(policies, 'concierge_note') ||
                (lang === 'en'
                  ? 'Need private airport transfer from El Edén (Armenia) or a tailor-made celebration? Include it directly in your reservation flow and our WhatsApp concierge will arrange every detail.'
                  : '¿Necesitas traslado privado desde el Aeropuerto El Edén (Armenia) o una decoración especial? Inclúyelo directamente al reservar y nuestra conserjería vía WhatsApp coordinará cada detalle.')}
            </div>
          </div>

          {/* 2. Full-Width Responsive Interactive Google Map + Distances */}
          <div id="ubicacion" className="min-w-0 scroll-mt-28 pt-4">
            <div className="mx-auto mb-8 max-w-3xl text-center">
              <span className="section-eyebrow">
                {lang === 'en' ? 'HOW TO GET HERE' : 'CÓMO LLEGAR'}
              </span>
              <h2 className="section-title mt-2">
                {lang === 'en' ? 'Location' : 'Ubicación'}
              </h2>
            </div>
            <div className="overflow-hidden rounded-3xl border border-sage-200 bg-white shadow-soft">
              <iframe
                title="Mapa Google — La Font Ecolodge"
                src={googleEmbedUrl}
                className="h-72 w-full border-0 sm:h-96 lg:h-[420px]"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sage-600" />
                    <div className="min-w-0">
                      <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
                        Buenavista, Quindío — Colombia
                      </h3>
                      <p className="text-sm text-ink-muted">
                        {pick(settings, 'address') || 'Vereda Las Gurrías Km 2.8, Buenavista, Quindío'}
                      </p>
                    </div>
                  </div>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-sage-500 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sage-600"
                  >
                    <Navigation className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('map_directions')}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>

                {/* Key Distances */}
                {distances.length > 0 && (
                  <div className="mt-6 grid grid-cols-1 gap-3 border-t border-sage-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                    {distances.map((d, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs"
                      >
                        <span className="min-w-0 font-medium text-ink">{pick(d, 'place')}</span>
                        <span className="shrink-0 font-semibold text-sage-700">{d.distance}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Active Social Media Links */}
                {getActiveSocialNetworks(settings).length > 0 && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-sage-100 pt-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-sage-700">
                      {lang === 'en' ? 'Follow La Font' : 'Síguenos en redes'}
                    </span>
                    <SocialLinks settings={settings} variant="light" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
