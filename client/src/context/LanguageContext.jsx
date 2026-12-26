import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const UI_STRINGS = {
  es: {
    nav_home: 'Inicio',
    nav_cabins: 'Suites',
    nav_gastronomy: 'Gastronomía',
    nav_experiences: 'Experiencias',
    nav_gallery: 'Galería',
    nav_policies: 'Políticas',
    nav_location: 'Ubicación',
    nav_book: 'Reservar',
    nav_admin: 'Admin',
    search_checkin: 'Llegada',
    search_checkout: 'Salida',
    search_guests: 'Huéspedes',
    search_cta: 'Ver Disponibilidad',
    search_reset: 'Limpiar filtro',
    guest_singular: 'Huésped',
    guest_plural: 'Huéspedes',
    night_singular: 'noche',
    night_plural: 'noches',
    per_night: '/ noche',
    available_badge: 'Disponible para tus fechas',
    unavailable_badge: 'Sin disponibilidad en esas fechas',
    view_details: 'Ver Detalles y Calendario',
    book_cabin: 'Reservar Cabaña',
    cabins_eyebrow: 'ALOJAMIENTOS DE AUTOR',
    cabins_title: 'Refugios diseñados para el descanso profundo',
    cabins_subtitle:
      'Cada cabaña combina privacidad absoluta, ventanales panorámicos y desayuno artesanal incluido. Consulta disponibilidad en tiempo real y reserva directo.',
    no_cabins_match: 'No hay cabañas con capacidad para esa cantidad de huéspedes. Prueba ajustando tu búsqueda.',
    back_to_cabins: 'Volver a Cabañas',
    calendar_title: 'Consulta de Disponibilidad',
    calendar_available: 'Disponible',
    calendar_selected: 'Tu estadía',
    calendar_blocked: 'No disponible',
    calendar_select_checkin: 'Selecciona tu fecha de llegada',
    calendar_select_checkout: 'Ahora selecciona tu fecha de salida',
    booking_step1: 'Fechas',
    booking_step2: 'Tus Datos',
    booking_step3: 'Confirmar vía WhatsApp',
    booking_continue: 'Continuar',
    booking_back: 'Atrás',
    booking_submit: 'Generar Reserva e Ir a WhatsApp',
    booking_whatsapp_note:
      'Tu solicitud quedará registrada al instante y serás dirigido al WhatsApp oficial de La Font Ecolodge para coordinar el pago seguro y confirmar tu estadía.',
    booking_success_title: '¡Solicitud de reserva creada!',
    booking_success_desc:
      'Haz clic en el botón de WhatsApp para enviar el resumen de tu reserva y coordinar el pago con nuestro equipo de conserjería.',
    open_whatsapp: 'Finalizar Pago en WhatsApp',
    footer_rights: 'Todos los derechos reservados.',
    footer_concierge: 'WhatsApp',
    footer_explore: 'Explorar',
    footer_contact: 'Contacto y Ubicación',
    reviews_score_label: 'Excepcional en Booking.com',
    google_score_label: 'Calificación en Google',
    map_directions: 'Abrir en Google Maps',
    add_experience: 'Agregar a mi reserva',
    added_experience: 'Incluida',
    included_breakfast: 'Desayuno incluido',
    weekday_rate_label: 'Entre semana',
    premium_experience_label: 'Experiencia Premium Fin de Semana',
    weekend_rate_hint: 'Vie–Sáb, Sáb–Dom o Dom–Lun festivo',
  },
  en: {
    nav_home: 'Home',
    nav_cabins: 'Suites',
    nav_gastronomy: 'Dining',
    nav_experiences: 'Experiences',
    nav_gallery: 'Gallery',
    nav_policies: 'Policies',
    nav_location: 'Location',
    nav_book: 'Book Now',
    nav_admin: 'Admin',
    search_checkin: 'Check-in',
    search_checkout: 'Check-out',
    search_guests: 'Guests',
    search_cta: 'Check Availability',
    search_reset: 'Clear filter',
    guest_singular: 'Guest',
    guest_plural: 'Guests',
    night_singular: 'night',
    night_plural: 'nights',
    per_night: '/ night',
    available_badge: 'Available for your dates',
    unavailable_badge: 'Unavailable for selected dates',
    view_details: 'Details & Calendar',
    book_cabin: 'Book Cabin',
    cabins_eyebrow: 'SIGNATURE ACCOMMODATIONS',
    cabins_title: 'Sanctuaries crafted for deep rest',
    cabins_subtitle:
      'Every cabin blends total privacy, panoramic mountain glass, and complimentary artisanal breakfast. Check real-time availability and book direct.',
    no_cabins_match: 'No cabins match that guest count. Try adjusting your search criteria.',
    back_to_cabins: 'Back to Cabins',
    calendar_title: 'Live Availability Calendar',
    calendar_available: 'Available',
    calendar_selected: 'Your stay',
    calendar_blocked: 'Unavailable',
    calendar_select_checkin: 'Select your check-in date',
    calendar_select_checkout: 'Now select your check-out date',
    booking_step1: 'Dates',
    booking_step2: 'Guest Details',
    booking_step3: 'WhatsApp Checkout',
    booking_continue: 'Continue',
    booking_back: 'Back',
    booking_submit: 'Create Booking & Open WhatsApp',
    booking_whatsapp_note:
      'Your request is registered immediately and you will be redirected to La Font Ecolodge’s official WhatsApp to coordinate payment and confirm your stay.',
    booking_success_title: 'Reservation Request Ready!',
    booking_success_desc:
      'Click the WhatsApp button below to send your complete booking summary and finalize payment with our concierge.',
    open_whatsapp: 'Complete Payment on WhatsApp',
    footer_rights: 'All rights reserved.',
    footer_concierge: 'WhatsApp',
    footer_explore: 'Explore',
    footer_contact: 'Contact & Location',
    reviews_score_label: 'Exceptional on Booking.com',
    google_score_label: 'Rating on Google',
    map_directions: 'Open in Google Maps',
    add_experience: 'Add to stay',
    added_experience: 'Selected',
    included_breakfast: 'Breakfast included',
    weekday_rate_label: 'Weekdays',
    premium_experience_label: 'Premium Experience Weekend',
    weekend_rate_hint: 'Fri–Sat, Sat–Sun or Sun–Holiday Mon',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('lafont_lang');
      if (saved === 'es' || saved === 'en') return saved;
    } catch {
      // ignore storage restrictions
    }
    return 'es';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('lafont_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'es' ? 'en' : 'es'));
  }, []);

  const t = useCallback(
    (key) => UI_STRINGS[lang]?.[key] ?? UI_STRINGS.es[key] ?? key,
    [lang]
  );

  // Helper for bilingual database objects like { name_es, name_en } or { es, en }
  const pick = useCallback(
    (obj, baseField) => {
      if (!obj) return '';
      if (!baseField) {
        return obj[lang] || obj.es || obj.en || '';
      }
      return obj[`${baseField}_${lang}`] || obj[`${baseField}_es`] || obj[`${baseField}_en`] || '';
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, pick }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
