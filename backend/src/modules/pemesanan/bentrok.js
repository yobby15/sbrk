import { timeToMinutes } from '../../utils/time.js';

export function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

export function isTimeOverlap(a, b) {
  return rangesOverlap(
    timeToMinutes(a.jam_mulai),
    timeToMinutes(a.jam_selesai),
    timeToMinutes(b.jam_mulai),
    timeToMinutes(b.jam_selesai),
  );
}
