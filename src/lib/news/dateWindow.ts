import type { OSINTItem } from '../../types';

// Never promote an unknown publication date to the time it was fetched.
export function newsByDate(items: OSINTItem[], days: number | null, now = Date.now()) {
  const start = days === null ? -Infinity : now - days * 86_400_000;
  return items.map(item => ({ item, time: Date.parse(item.publishedAt) }))
    .filter(({ time, item }) => {
      if (!Number.isFinite(time) || /^\d{4}(-\d\d)?$/.test(item.publishedAt)) return days === null && !(time > now);
      return time >= start && time <= now;
    })
    .sort((a, b) => (b.time || 0) - (a.time || 0) || b.item.importanceScore - a.item.importanceScore)
    .map(({ item }) => item);
}
