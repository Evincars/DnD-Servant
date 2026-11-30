/** Parses "46/46", "20 / 20" or "46" into current / max hit points. */
export function parseHitPoints(raw: string | null | undefined): { current: number | null; max: number | null } {
  const text = (raw ?? '').trim();
  const pair = text.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (pair) return { current: +pair[1], max: +pair[2] };
  const single = text.match(/^(-?\d+)$/);
  if (single) return { current: +single[1], max: +single[1] };
  return { current: null, max: null };
}

/** Applies healing (positive) or damage (negative) — damage drains temporary HP first. */
export function applyHitPointChange(
  hp: { current: number; max: number; temp: number },
  amount: number,
): { current: number; max: number; temp: number } {
  if (amount >= 0) {
    return { ...hp, current: Math.min(hp.max, hp.current + amount) };
  }
  const damage = -amount;
  const absorbed = Math.min(hp.temp, damage);
  return { ...hp, temp: hp.temp - absorbed, current: Math.max(0, hp.current - (damage - absorbed)) };
}
