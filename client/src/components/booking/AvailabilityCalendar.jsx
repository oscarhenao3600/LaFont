import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { getTodayIso } from '../../utils/format.js';
import { isPremiumNight } from '../../utils/pricing.js';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toIso(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function AvailabilityCalendar({
  blockedDates = [],
  checkIn,
  checkOut,
  onRangeChange,
  loading = false,
  hasPremiumRate = false,
}) {
  const { lang, t } = useLanguage();
  const todayIso = getTodayIso();
  const blockedSet = useMemo(() => new Set(blockedDates), [blockedDates]);

  const initialDate = checkIn ? new Date(`${checkIn}T12:00:00Z`) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getUTCMonth());
  const [rangeError, setRangeError] = useState('');

  const months = lang === 'en' ? MONTHS_EN : MONTHS_ES;
  const weekdays = lang === 'en' ? WEEKDAYS_EN : WEEKDAYS_ES;

  const daysGrid = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const totalDays = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    // Monday-based offset (0 = Mon ... 6 = Sun)
    const offset = (firstDay.getUTCDay() + 6) % 7;

    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push({ day: d, iso: toIso(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const hasBlockedBetween = (startIso, endIso) => {
    const cur = new Date(`${startIso}T00:00:00Z`);
    const end = new Date(`${endIso}T00:00:00Z`);
    while (cur < end) {
      const iso = cur.toISOString().slice(0, 10);
      if (blockedSet.has(iso)) return true;
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return false;
  };

  const handleDayClick = (iso) => {
    setRangeError('');
    if (iso < todayIso) return;

    // Starting a new selection or picking check-in
    if (!checkIn || (checkIn && checkOut) || iso <= checkIn) {
      if (blockedSet.has(iso)) return;
      onRangeChange({ checkIn: iso, checkOut: '' });
      return;
    }

    // Picking check-out (note: check-out day itself CAN be blocked because guest leaves by 12:00 PM,
    // only the nights [checkIn, checkOut) must be free!)
    if (hasBlockedBetween(checkIn, iso)) {
      setRangeError(
        lang === 'en'
          ? 'Your selected range includes unavailable dates. Please pick another check-out date.'
          : 'El rango elegido incluye fechas ocupadas. Por favor selecciona otras fechas.'
      );
      return;
    }

    onRangeChange({ checkIn, checkOut: iso });
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const now = new Date();
  const canGoPrev =
    viewYear > now.getFullYear() || (viewYear === now.getFullYear() && viewMonth > now.getMonth());

  return (
    <div className="min-w-0 rounded-2xl border border-sage-200 bg-white p-3.5 sm:p-5">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between sm:mb-4">
        <button
          type="button"
          onClick={prevMonth}
          disabled={!canGoPrev}
          aria-label="Mes anterior"
          className="rounded-full p-2 text-sage-700 transition-colors hover:bg-sage-100 disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="font-serif text-lg font-semibold text-ink sm:text-xl">
          {months[viewMonth]} {viewYear}
        </div>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Mes siguiente"
          className="rounded-full p-2 text-sage-700 transition-colors hover:bg-sage-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Helper Prompt */}
      <p className="mb-3 text-center text-xs font-medium text-sage-600">
        {!checkIn
          ? t('calendar_select_checkin')
          : !checkOut
            ? t('calendar_select_checkout')
            : `${checkIn} → ${checkOut}`}
      </p>

      {/* Weekdays */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-ink-muted sm:text-[11px]">
        {weekdays.map((wd) => (
          <div key={wd} className="py-1">
            {wd}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className={`mt-1 grid grid-cols-7 gap-1 ${loading ? 'opacity-50' : ''}`}>
        {daysGrid.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const { day, iso } = cell;
          const isPast = iso < todayIso;
          const isBlocked = blockedSet.has(iso);
          const isStart = checkIn === iso;
          const isEnd = checkOut === iso;
          const isInRange = checkIn && checkOut && iso > checkIn && iso < checkOut;
          const isPremium = hasPremiumRate && isPremiumNight(iso);

          // Allow clicking a blocked date ONLY if choosing check-out and all prior nights are free
          const canSelectAsCheckout =
            Boolean(checkIn && !checkOut && iso > checkIn && !hasBlockedBetween(checkIn, iso));
          const disabled = isPast || (isBlocked && !canSelectAsCheckout);

          let cellClasses =
            'relative flex h-9 sm:h-10 w-full flex-col items-center justify-center rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all ';
          if (isStart || isEnd) {
            cellClasses += 'bg-sage-600 text-white shadow-sm font-semibold';
          } else if (isInRange) {
            cellClasses += 'bg-sage-100 text-sage-900';
          } else if (isPast) {
            cellClasses += 'text-gray-300 cursor-not-allowed';
          } else if (isBlocked && !canSelectAsCheckout) {
            cellClasses +=
              'bg-rose-50 text-rose-400 line-through decoration-rose-300 cursor-not-allowed';
          } else {
            cellClasses += 'text-ink hover:bg-cream-200 hover:text-sage-900 cursor-pointer';
          }

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => handleDayClick(iso)}
              title={isPremium && !disabled ? t('premium_experience_label') : undefined}
              className={cellClasses}
            >
              <span>{day}</span>
              {isPremium && !isPast && !(isBlocked && !canSelectAsCheckout) && (
                <span
                  className={`mt-0.5 h-1 w-1 rounded-full ${
                    isStart || isEnd ? 'bg-gold-400' : 'bg-amber-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {rangeError && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {rangeError}
        </p>
      )}

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 border-t border-sage-100 pt-3 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-sage-300 bg-white" />
          {t('calendar_available')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sage-600" />
          {t('calendar_selected')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-200" />
          {t('calendar_blocked')}
        </span>
        {hasPremiumRate && (
          <span className="inline-flex items-center gap-1.5 text-amber-800">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            {t('premium_experience_label')}
          </span>
        )}
      </div>
    </div>
  );
}
