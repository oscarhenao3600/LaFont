import { formatCOP, formatHumanDate } from './format.js';

export function buildReservationWhatsAppUrl({ reservation, whatsappNumber, greeting, lang = 'es' }) {
  const cleanPhone = String(whatsappNumber || '').replace(/[^\d]/g, '');
  const isEn = lang === 'en';

  const cabinName = isEn ? reservation.cabinNameEn : reservation.cabinNameEs;
  const extrasText =
    reservation.extras && reservation.extras.length > 0
      ? reservation.extras
          .map((e) => `  • ${isEn ? e.name_en : e.name_es} (${formatCOP(e.price)})`)
          .join('\n')
      : isEn
        ? '  • None selected'
        : '  • Ninguna adicional';

  const hasPremiumBreakdown = Number(reservation.premiumNights) > 0;
  const nightsBreakdownLine = hasPremiumBreakdown
    ? isEn
      ? `*Nights Breakdown:* ${
          reservation.standardNights > 0
            ? `${reservation.standardNights} weekday (${formatCOP(reservation.standardRate)}) + `
            : ''
        }${reservation.premiumNights} Premium Experience Weekend (${formatCOP(reservation.premiumRate)})`
      : `*Detalle de noches:* ${
          reservation.standardNights > 0
            ? `${reservation.standardNights} entre semana (${formatCOP(reservation.standardRate)}) + `
            : ''
        }${reservation.premiumNights} Experiencia Premium Fin de Semana (${formatCOP(reservation.premiumRate)})`
    : null;

  const lines = isEn
    ? [
        '[DIRECT WEB BOOKING · LA FONT]',
        greeting || 'Hello La Font Ecolodge 🌿, I already reviewed the suite, photos, and stay policies on your website and generated my reservation request to coordinate payment:',
        '',
        `*Reservation Code:* ${reservation.code}`,
        `*Suite:* ${cabinName}`,
        `*Check-in:* ${formatHumanDate(reservation.checkIn, 'en')} (${reservation.checkIn})`,
        `*Check-out:* ${formatHumanDate(reservation.checkOut, 'en')} (${reservation.checkOut})`,
        `*Nights:* ${reservation.nights}`,
        nightsBreakdownLine,
        `*Guests:* ${reservation.guestsCount}`,
        `*Add-on Experiences:*\n${extrasText}`,
        `*Estimated Total:* ${formatCOP(reservation.estimatedTotal)} COP`,
        '',
        `*Full Name:* ${reservation.guestName}`,
        `*Contact Phone:* ${reservation.guestPhone}`,
        `*Email:* ${reservation.guestEmail}`,
        reservation.specialRequests ? `*Special Requests:* ${reservation.specialRequests}` : '',
        '',
        'Please confirm availability and share the payment details to finalize my booking. Thank you!',
      ]
    : [
        '[RESERVA WEB DIRECTA · LA FONT]',
        greeting || 'Hola equipo de La Font Ecolodge 🌿, ya revisé las fotos de la suite y las políticas en su página web y generé mi solicitud de reserva para coordinar el pago:',
        '',
        `*Código de reserva:* ${reservation.code}`,
        `*Suite:* ${cabinName}`,
        `*Llegada (Check-in):* ${formatHumanDate(reservation.checkIn, 'es')} (${reservation.checkIn})`,
        `*Salida (Check-out):* ${formatHumanDate(reservation.checkOut, 'es')} (${reservation.checkOut})`,
        `*Noches:* ${reservation.nights}`,
        nightsBreakdownLine,
        `*Cantidad de personas:* ${reservation.guestsCount}`,
        `*Experiencias adicionales:*\n${extrasText}`,
        `*Valor total estimado:* ${formatCOP(reservation.estimatedTotal)} COP`,
        '',
        `*Nombre:* ${reservation.guestName}`,
        `*Número de contacto:* ${reservation.guestPhone}`,
        `*Correo:* ${reservation.guestEmail}`,
        reservation.specialRequests ? `*Solicitudes especiales:* ${reservation.specialRequests}` : '',
        '',
        'Quedo atento(a) a la confirmación de disponibilidad y los datos de pago para cerrar mi reserva. ¡Muchas gracias!',
      ];

  const message = lines.filter((l) => l !== null && l !== undefined).join('\n').trim();
  const baseUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : 'https://wa.me/';
  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralWhatsAppUrl(whatsappNumber, lang = 'es') {
  const cleanPhone = String(whatsappNumber || '').replace(/[^\d]/g, '');
  const msg =
    lang === 'en'
      ? 'Hello La Font Ecolodge 🌿, I would like to inquire about availability and stays in Buenavista, Quindío.'
      : 'Hola La Font Ecolodge 🌿, me gustaría recibir información sobre disponibilidad y estadías en Buenavista, Quindío.';
  const baseUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : 'https://wa.me/';
  return `${baseUrl}?text=${encodeURIComponent(msg)}`;
}
