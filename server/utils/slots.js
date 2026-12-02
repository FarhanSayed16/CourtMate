const TIME_RX = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RX = /^(\d{4})-(\d{2})-(\d{2})$/;

const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const toStr = (m) =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

/** Return true if time string is valid 24-hour HH:mm. */
exports.validTime = (t) => typeof t === 'string' && TIME_RX.test(t);

/** Return true if date string is valid YYYY-MM-DD on the calendar. */
exports.validDate = (d) => {
  if (typeof d !== 'string') return false;
  const match = DATE_RX.exec(d);
  if (!match) return false;
  const [, y, m, day] = match.map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day;
};

/** Validate court openTime, closeTime, and slotDuration fit; return error message or null. */
exports.validateHours = (openTime, closeTime, slotDuration) => {
  if (!exports.validTime(openTime) || !exports.validTime(closeTime)) {
    return 'Opening and closing times must be in HH:mm format';
  }
  const openMin = toMin(openTime);
  const closeMin = toMin(closeTime);
  if (closeMin <= openMin) {
    return 'Closing time must be after opening time';
  }
  const dur = Number(slotDuration);
  if (![30, 60, 90, 120].includes(dur)) {
    return 'Slot duration must be 30, 60, 90, or 120 minutes';
  }
  if (closeMin - openMin < dur) {
    return 'Operating hours must fit at least one slot';
  }
  return null;
};

/** Generate discrete { startTime, endTime } windows between openTime and closeTime. */
exports.generateSlots = (openTime, closeTime, duration) => {
  if (!exports.validTime(openTime) || !exports.validTime(closeTime) || !duration || duration <= 0) {
    return [];
  }
  const slots = [];
  const end = toMin(closeTime);
  for (let s = toMin(openTime); s + duration <= end; s += duration) {
    slots.push({ startTime: toStr(s), endTime: toStr(s + duration) });
  }
  return slots;
};

/** Return true if the given local YYYY-MM-DD + HH:mm has already started or passed. */
exports.isPast = (date, time) => new Date(`${date}T${time}:00`) <= new Date();

/** Escape regex metacharacters in user search terms. */
exports.escapeRegex = (s) => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
