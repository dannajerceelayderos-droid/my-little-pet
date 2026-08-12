import { describe, it, expect, beforeEach } from 'vitest';
import {
  decayStats,
  applyXp,
  xpForLevel,
  deriveWeather,
  deriveMood,
  timeOfDay,
  isAsleep,
  overallWellbeing,
  usePet,
} from './store';

// jsdom/edge-runtime provides localStorage via zustand persist; guard if absent.
beforeEach(() => {
  usePet.getState().reset();
});

describe('decayStats', () => {
  it('lowers hunger and energy while awake', () => {
    const out = decayStats({ happiness: 80, hunger: 80, energy: 80 }, 10, false);
    expect(out.hunger).toBeLessThan(80);
    expect(out.energy).toBeLessThan(80);
  });

  it('regenerates energy while asleep', () => {
    const out = decayStats({ happiness: 50, hunger: 80, energy: 40 }, 10, true);
    expect(out.energy).toBeGreaterThan(40);
  });

  it('clamps to 0..100', () => {
    const out = decayStats({ happiness: 2, hunger: 1, energy: 1 }, 999, false);
    expect(out.hunger).toBe(0);
    expect(out.energy).toBe(0);
    expect(out.happiness).toBeGreaterThanOrEqual(0);
  });

  it('recovers happiness when well fed and rested', () => {
    const out = decayStats({ happiness: 40, hunger: 90, energy: 90 }, 5, false);
    expect(out.happiness).toBeGreaterThan(40);
  });
});

describe('applyXp / levels', () => {
  it('needs more xp at higher levels', () => {
    expect(xpForLevel(2)).toBeGreaterThan(xpForLevel(1));
  });
  it('levels up and carries remainder', () => {
    const need = xpForLevel(1);
    const r = applyXp(1, 0, need + 5);
    expect(r.level).toBe(2);
    expect(r.gained).toBe(1);
    expect(r.xp).toBe(5);
  });
  it('can gain multiple levels at once', () => {
    const r = applyXp(1, 0, 1000);
    expect(r.level).toBeGreaterThan(2);
  });
});

describe('weather', () => {
  it('is deterministic within a 15-minute bucket', () => {
    const t = Date.UTC(2026, 0, 1, 12, 3, 0);
    expect(deriveWeather(t)).toBe(deriveWeather(t + 60_000));
  });
  it('returns a valid weather value', () => {
    const valid = ['sunny', 'cloudy', 'rain', 'storm', 'snow', 'stars'];
    for (let i = 0; i < 50; i++) {
      expect(valid).toContain(deriveWeather(Date.UTC(2026, 0, 1) + i * 16 * 60_000));
    }
  });
});

describe('mood + time', () => {
  const noon = Date.UTC(2026, 0, 1, 12, 0, 0);
  it('reads hunger first when starving', () => {
    expect(deriveMood({ happiness: 90, hunger: 10, energy: 90 }, 'lazy', noon, 'sunny')).toBe('hungry');
  });
  it('is scared in a storm regardless of stats', () => {
    expect(deriveMood({ happiness: 90, hunger: 90, energy: 90 }, 'lazy', noon, 'storm')).toBe('scared');
  });
  it('sleeps at very low energy', () => {
    expect(isAsleep({ happiness: 50, hunger: 50, energy: 2 }, 'lazy', noon)).toBe(true);
  });
  it('classifies the hour', () => {
    expect(timeOfDay(Date.UTC(2026, 0, 1, 8, 0, 0))).toBeTypeOf('string');
  });
  it('averages wellbeing', () => {
    expect(overallWellbeing({ happiness: 60, hunger: 60, energy: 60 })).toBe(60);
  });
});

describe('store actions', () => {
  it('adopts a named pet and seeds a diary entry', () => {
    usePet.getState().adopt('bunny', 'Tofu');
    const s = usePet.getState();
    expect(s.species).toBe('bunny');
    expect(s.name).toBe('Tofu');
    expect(s.diary.length).toBe(1);
  });

  it('feeding consumes food, fills hunger, and gives xp', () => {
    usePet.getState().adopt('cat', 'Mochi');
    usePet.setState({ stats: { happiness: 50, hunger: 40, energy: 50 } });
    const before = usePet.getState().owned.apple ?? 0;
    usePet.getState().feed('apple');
    const s = usePet.getState();
    expect(s.owned.apple).toBe(before - 1);
    expect(s.stats.hunger).toBeGreaterThan(40);
  });

  it('will not feed food the pet does not own', () => {
    usePet.getState().adopt('cat', 'Mochi');
    usePet.setState({ owned: {}, stats: { happiness: 50, hunger: 40, energy: 50 } });
    usePet.getState().feed('apple');
    expect(usePet.getState().stats.hunger).toBe(40);
  });

  it('buying deducts coins and adds to inventory, and blocks when broke', () => {
    usePet.getState().adopt('puppy', 'Coco');
    usePet.setState({ coins: 50 });
    expect(usePet.getState().buy('bow')).toBe(true); // 40
    expect(usePet.getState().coins).toBe(10);
    expect(usePet.getState().buy('plushie')).toBe(false); // 45 > 10
  });

  it('respects level locks when buying', () => {
    usePet.getState().adopt('chick', 'Yolko');
    usePet.setState({ coins: 999, level: 1 });
    expect(usePet.getState().buy('crown')).toBe(false); // needs level 5
  });

  it('rewardPlay adds coins and happiness', () => {
    usePet.getState().adopt('cat', 'Mochi');
    usePet.setState({ coins: 0, stats: { happiness: 40, hunger: 50, energy: 50 } });
    usePet.getState().rewardPlay(12, 1);
    expect(usePet.getState().coins).toBe(12);
    expect(usePet.getState().stats.happiness).toBeGreaterThan(40);
  });

  it('tick applies offline decay based on elapsed time', () => {
    usePet.getState().adopt('cat', 'Mochi');
    usePet.setState({ stats: { happiness: 80, hunger: 80, energy: 80 }, lastSeen: Date.now() - 60 * 60 * 1000 });
    usePet.getState().tick();
    expect(usePet.getState().stats.hunger).toBeLessThan(80);
  });

  it('spawns and opens a gift into the inventory', () => {
    usePet.getState().adopt('cat', 'Mochi');
    usePet.setState({ gift: { itemId: 'cookie', reason: 'test' } });
    const before = usePet.getState().owned.cookie ?? 0;
    usePet.getState().openGift();
    expect(usePet.getState().owned.cookie).toBe(before + 1);
    expect(usePet.getState().gift).toBeNull();
  });
});
