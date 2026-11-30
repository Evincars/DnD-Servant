import { applyHitPointChange, parseHitPoints } from './hit-points.util';

describe('parseHitPoints', () => {
  it('parses "current/max" with or without spaces', () => {
    expect(parseHitPoints('46/46')).toEqual({ current: 46, max: 46 });
    expect(parseHitPoints(' 20 / 32 ')).toEqual({ current: 20, max: 32 });
  });

  it('treats a single number as full health', () => {
    expect(parseHitPoints('12')).toEqual({ current: 12, max: 12 });
  });

  it('returns nulls for empty or free text', () => {
    expect(parseHitPoints('')).toEqual({ current: null, max: null });
    expect(parseHitPoints(undefined)).toEqual({ current: null, max: null });
    expect(parseHitPoints('hodně')).toEqual({ current: null, max: null });
  });
});

describe('applyHitPointChange', () => {
  it('heals up to max only', () => {
    expect(applyHitPointChange({ current: 40, max: 46, temp: 0 }, 10)).toEqual({ current: 46, max: 46, temp: 0 });
  });

  it('drains temporary hit points before current', () => {
    expect(applyHitPointChange({ current: 46, max: 46, temp: 5 }, -8)).toEqual({ current: 43, max: 46, temp: 0 });
    expect(applyHitPointChange({ current: 46, max: 46, temp: 5 }, -3)).toEqual({ current: 46, max: 46, temp: 2 });
  });

  it('never drops below zero', () => {
    expect(applyHitPointChange({ current: 4, max: 46, temp: 0 }, -20)).toEqual({ current: 0, max: 46, temp: 0 });
  });
});
