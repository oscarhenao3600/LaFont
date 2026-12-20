import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useSite } from '../../context/SiteContext.jsx';
import { buildGeneralWhatsAppUrl } from '../../utils/whatsapp.js';

export default function WhatsAppFloat() {
  const { lang } = useLanguage();
  const { settings } = useSite();

  const url = buildGeneralWhatsAppUrl(settings.whatsapp_number, lang);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp La Font Ecolodge"
      className="group fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-white shadow-luxury transition-all duration-300 hover:scale-105 hover:bg-[#1ebe5d] sm:bottom-6 sm:right-6 sm:px-5"
    >
      <MessageCircle className="h-5 w-5 shrink-0 fill-current" />
      <span className="text-xs font-semibold tracking-wide">WhatsApp</span>
    </a>
  );
}
