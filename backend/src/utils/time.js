export const JAKARTA_TIME_ZONE = 'Asia/Jakarta';
export const JAKARTA_OFFSET = '+07:00';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

export function todayInJakarta(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function parseDateOnly(value) {
  if (typeof value !== 'string') return null;

  const match = DATE_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return value;
}

export function parseTimeValue(value) {
  if (typeof value !== 'string') return null;

  const match = TIME_PATTERN.exec(value);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] || 0);
  const normalized =
    second === 0
      ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      : `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;

  return {
    normalized,
    minutes: hour * 60 + minute + second / 60,
  };
}

export function timeToMinutes(value) {
  const parsed = parseTimeValue(value);
  return parsed ? parsed.minutes : Number.NaN;
}

export function formatTime(value) {
  if (typeof value !== 'string') return value;
  if (value.length === 8 && value.endsWith(':00')) return value.slice(0, 5);
  return value;
}

export function dateTimeInJakarta(tanggal, jam) {
  const time = jam.length === 5 ? `${jam}:00` : jam;
  return new Date(`${tanggal}T${time}${JAKARTA_OFFSET}`);
}

export function isFutureBooking(tanggal, jamMulai, now = new Date()) {
  const today = todayInJakarta(now);
  if (tanggal < today) return false;
  if (tanggal > today) return true;
  return dateTimeInJakarta(tanggal, jamMulai).getTime() > now.getTime();
}

export function dateKey(tanggal) {
  return Number(String(tanggal).replaceAll('-', ''));
}
