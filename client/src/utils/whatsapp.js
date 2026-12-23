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
        }${reservation.premiumNights} Premium Experience / weekend night (${formatCOP(reservation.premiumRate)})`
      : `*Detalle de noches:* ${
          reservation.standardNights > 0
            ? `${reservation.standardNights} entre semana (${formatCOP(reservation.standardRate)}) + `
            : ''
        }${reservation.premiumNights} Experiencia Premium / noche fin de semana (${formatCOP(reservation.premiumRate)})`
    : null;

  const lines = isEn
    ? [
        greeting || 'Hello La Font Ecolodge 🌿, I would like to confirm my reservation and coordinate payment:',
        '',
        `*Reservation Code:* ${reservation.code}`,
        `*Cabin / Suite:* ${cabinName}`,
        `*Check-in:* ${formatHumanDate(reservation.checkIn, 'en')}`,
        `*Check-out:* ${formatHumanDate(reservation.checkOut, 'en')}`,
        `*Nights:* ${reservation.nights}`,
        nightsBreakdownLine,
        `*Guests:* ${reservation.guestsCount}`,
        `*Add-on Experiences:*\n${extrasText}`,
        `*Estimated Total:* ${formatCOP(reservation.estimatedTotal)} COP`,
        '',
        `*Guest Name:* ${reservation.guestName}`,
        `*Email:* ${reservation.guestEmail}`,
        `*Phone:* ${reservation.guestPhone}`,
        reservation.specialRequests ? `*Special Requests:* ${reservation.specialRequests}` : '',
        '',
        'Please share the payment details to confirm my dates. Thank you!',
      ]
    : [
        greeting || 'Hola equipo de La Font Ecolodge 🌿, acabo de solicitar una reserva desde su web y deseo coordinar el pago para confirmarla:',
        '',
        `*Código de reserva:* ${reservation.code}`,
        `*Cabaña / Suite:* ${cabinName}`,
        `*Llegada (Check-in):* ${formatHumanDate(reservation.checkIn, 'es')}`,
        `*Salida (Check-out):* ${formatHumanDate(reservation.checkOut, 'es')}`,
        `*Noches:* ${reservation.nights}`,
        nightsBreakdownLine,
        `*Huéspedes:* ${reservation.guestsCount}`,
        `*Experiencias adicionales:*\n${extrasText}`,
        `*Valor total estimado:* ${formatCOP(reservation.estimatedTotal)} COP`,
        '',
        `*Titular:* ${reservation.guestName}`,
        `*Correo:* ${reservation.guestEmail}`,
        `*Teléfono:* ${reservation.guestPhone}`,
        reservation.specialRequests ? `*Solicitudes especiales:* ${reservation.specialRequests}` : '',
        '',
        'Quedo atento(a) a las instrucciones de pago para confirmar mi estadía. ¡Muchas gracias!',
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
