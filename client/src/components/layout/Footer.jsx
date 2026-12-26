import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone, ExternalLink, ShieldCheck, MessageCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { buildGeneralWhatsAppUrl } from '../../utils/whatsapp.js';
import SocialLinks from './SocialLinks.jsx';

export default function Footer() {
  const { lang, t, pick } = useLanguage();
  const { settings } = useSite();

  const waUrl = buildGeneralWhatsAppUrl(settings.whatsapp_number, lang);

  return (
    <footer className="bg-sage-950 text-cream-100">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <img
              src="/images/brand/logo-white.png"
              alt="La Font Ecolodge"
              className="h-20 w-auto object-contain"
            />
            <p className="mt-5 max-w-md text-sm leading-relaxed text-cream-200/80">
              {pick(settings, 'tagline') ||
                (lang === 'en'
                  ? 'Luxury Mountain Sanctuary in Buenavista, Quindío, Colombia.'
                  : 'Santuario de lujo en las montañas de Buenavista, Quindío, Colombia.')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-sage-500 px-5 py-2.5 text-xs font-semibold tracking-wider text-white transition-colors hover:bg-sage-400"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t('footer_concierge')}</span>
              </a>
              {settings.booking_url && (
                <a
                  href={settings.booking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2.5 text-xs font-medium text-cream-100 transition-colors hover:border-white/50 hover:bg-white/10"
                >
                  <span>Booking.com ({settings.booking_score || '9.9'}/10)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="mt-5">
              <SocialLinks settings={settings} variant="dark" />
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              {t('footer_explore')}
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-cream-200/80">
              <li>
                <a href="#cabanas" className="transition-colors hover:text-white">
                  {t('nav_cabins')}
                </a>
              </li>
              <li>
                <a href="#gastronomia" className="transition-colors hover:text-white">
                  {t('nav_gastronomy')}
                </a>
              </li>
              <li>
                <a href="#experiencias" className="transition-colors hover:text-white">
                  {t('nav_experiences')}
                </a>
              </li>
              <li>
                <a href="#galeria" className="transition-colors hover:text-white">
                  {t('nav_gallery')}
                </a>
              </li>
              <li>
                <a href="#politicas" className="transition-colors hover:text-white">
                  {t('nav_policies')}
                </a>
              </li>
              <li>
                <a href="#ubicacion" className="transition-colors hover:text-white">
                  {t('nav_location')}
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              {t('footer_contact')}
            </h3>
            <ul className="mt-5 space-y-3.5 text-sm text-cream-200/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage-400" />
                <span>{pick(settings, 'address') || 'Vereda Las Gurrías Km 2.8, Buenavista, Quindío'}</span>
              </li>
              {settings.contact_phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-sage-400" />
                  <span>{settings.contact_phone}</span>
                </li>
              )}
              {settings.contact_email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-sage-400" />
                  <span>{settings.contact_email}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-cream-200/60 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.brand_name || 'La Font Ecolodge'}. {t('footer_rights')}
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-cream-200/70 transition-colors hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{lang === 'en' ? 'Owner Admin Access' : 'Acceso Administrador'}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
