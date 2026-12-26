import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Globe, ShieldCheck, Calendar } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import SocialLinks from './SocialLinks.jsx';

export default function Navbar({ onQuickBook }) {
  const { lang, toggleLang, t } = useLanguage();
  const { settings } = useSite();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const solid = scrolled || !isHome || mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const navLinks = [
    { href: '#inicio', label: t('nav_home') },
    { href: '#cabanas', label: t('nav_cabins') },
    { href: '#gastronomia', label: t('nav_gastronomy') },
    { href: '#experiencias', label: t('nav_experiences') },
    { href: '#galeria', label: t('nav_gallery') },
    { href: '#politicas', label: t('nav_policies') },
    { href: '#ubicacion', label: t('nav_location') },
  ];

  const handleAnchor = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    if (!isHome) {
      navigate('/');
      setTimeout(() => {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        solid
          ? 'glass-panel border-b border-sage-200/70 py-2.5 shadow-soft'
          : 'bg-gradient-to-b from-black/55 via-black/25 to-transparent py-4'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Official Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-3 focus:outline-none">
          <img
            src={solid ? '/images/brand/logo-sage.png' : '/images/brand/logo-cream.png'}
            alt="La Font Ecolodge"
            className="h-10 w-auto object-contain transition-all duration-300 sm:h-12 md:h-14"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 lg:flex xl:gap-7" aria-label="Principal">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchor(e, item.href)}
              className={`text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                solid
                  ? 'text-ink hover:text-sage-600'
                  : 'text-white/90 hover:text-cream-200'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions: Language Switcher, Admin Portal, Book CTA */}
        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Cambiar idioma / Switch language"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wider transition-all ${
              solid
                ? 'border-sage-200 bg-white text-sage-800 hover:border-sage-500'
                : 'border-white/35 bg-white/10 text-white hover:bg-white/25'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === 'es' ? 'ES · EN' : 'EN · ES'}</span>
          </button>

          <Link
            to="/admin"
            title={lang === 'en' ? 'Owner Admin Panel' : 'Panel de Administrador'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              solid
                ? 'text-ink-muted hover:bg-sage-100 hover:text-sage-800'
                : 'text-white/80 hover:bg-white/15 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t('nav_admin')}</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (onQuickBook) onQuickBook();
              else {
                navigate('/');
                setTimeout(() => document.querySelector('#cabanas')?.scrollIntoView({ behavior: 'smooth' }), 100);
              }
            }}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-all ${
              solid
                ? 'bg-sage-500 text-white hover:bg-sage-600 shadow-sm'
                : 'bg-cream-200 text-ink hover:bg-white shadow-md'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{t('nav_book')}</span>
          </button>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleLang}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              solid
                ? 'border-sage-200 bg-white text-sage-800'
                : 'border-white/40 bg-white/15 text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Abrir menú"
            className={`rounded-full p-2.5 transition-colors ${
              solid ? 'text-ink hover:bg-sage-100' : 'text-white hover:bg-white/15'
            }`}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-sage-200/80 bg-cream-50/98 px-6 pb-8 pt-6 shadow-xl lg:hidden">
          <nav className="flex flex-col space-y-4">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleAnchor(e, item.href)}
                className="font-serif text-2xl font-medium text-ink transition-colors hover:text-sage-600"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-6 flex flex-col gap-3 border-t border-sage-200 pt-6">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (onQuickBook) onQuickBook();
                else document.querySelector('#cabanas')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn-luxury w-full justify-center"
            >
              <Calendar className="h-4 w-4" />
              <span>{t('nav_book')}</span>
            </button>

            <Link
              to="/admin"
              className="btn-luxury-outline w-full justify-center text-xs"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{lang === 'en' ? 'Administrator Portal' : 'Panel de Administrador'}</span>
            </Link>

            <div className="flex justify-center pt-2">
              <SocialLinks settings={settings} variant="light" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
