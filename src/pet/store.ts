import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  PetState,
  PetStats,
  Species,
  Mood,
  TimeOfDay,
  Weather,
  DiaryEntry,
  WallTheme,
  FloorTheme,
  DecorSlot,
} from './types';
import { SPECIES, SHOP, shopItem, speciesDef, DIARY_LINES } from './data';

// ============================================================
// Tunable simulation constants (per real minute)
// ============================================================
export const HUNGER_DECAY = 0.9;
export const ENERGY_DECAY = 0.55;
export const ENERGY_REGEN = 3.2; // while asleep
export const HAPPY_DRIFT = 0.35; // baseline decline
/** Offline decay is capped so leaving for days is forgiving, not brutal. */
export const OFFLINE_CAP_MIN = 10 * 60; // 10 hours

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

// ============================================================
// Pure helpers (unit-tested)
// ============================================================

/** Advance the three needs by `minutes`. `asleep` regenerates energy. */
export function decayStats(stats: PetStats, minutes: number, asleep: boolean): PetStats {
  const m = Math.max(0, minutes);
  const hunger = clamp(stats.hunger - HUNGER_DECAY * m);
  const energy = clamp(stats.energy + (asleep ? ENERGY_REGEN : -ENERGY_DECAY) * m);

  // Happiness drifts down, faster when needs are unmet, and gently recovers
  // toward a comfortable baseline when the pet is fed and rested.
  let dh = -HAPPY_DRIFT * m;
  if (hunger < 25) dh -= 0.5 * m;
  if (energy < 20 && !asleep) dh -= 0.4 * m;
  if (hunger > 60 && energy > 45) dh += 0.5 * m; // contentment recovery
  const happiness = clamp(stats.happiness + dh);

  return { hunger, energy, happiness };
}

export const xpForLevel = (level: number) => 40 + (level - 1) * 30;

/** Apply xp, rolling over into levels. Returns new level/xp and levels gained. */
export function applyXp(level: number, xp: number, gain: number) {
  let lv = level;
  let x = xp + Math.max(0, gain);
  let gained = 0;
  while (x >= xpForLevel(lv)) {
    x -= xpForLevel(lv);
    lv += 1;
    gained += 1;
  }
  return { level: lv, xp: x, gained };
}

export function timeOfDay(now = Date.now()): TimeOfDay {
  const h = new Date(now).getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

// simple deterministic hash → [0,1)
function hash01(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Ambient weather. Changes every ~15 minutes so the room feels alive, but is
 * deterministic within a bucket. At night, clear skies become stars.
 */
export function deriveWeather(now = Date.now()): Weather {
  const bucket = Math.floor(now / (15 * 60 * 1000));
  const r = hash01(bucket);
  const night = timeOfDay(now) === 'night';
  let w: Weather;
  if (r < 0.5) w = 'sunny';
  else if (r < 0.7) w = 'cloudy';
  else if (r < 0.86) w = 'rain';
  else if (r < 0.94) w = 'snow';
  else w = 'storm';
  if (night && w === 'sunny') w = 'stars';
  return w;
}

/** Whether the pet is asleep, from stats + hour. */
export function isAsleep(stats: PetStats, personality: string, now = Date.now()): boolean {
  const tod = timeOfDay(now);
  if (stats.energy <= 3) return true;
  if (tod === 'night' && stats.energy < 55) return true;
  if (personality === 'sleepy' && stats.energy < 35) return true;
  return false;
}

/** Derive the pet's mood for the sprite + speech. */
export function deriveMood(
  stats: PetStats,
  personality: string,
  now = Date.now(),
  weather: Weather = 'sunny',
): Mood {
  if (weather === 'storm') return 'scared';
  if (isAsleep(stats, personality, now)) return 'asleep';
  if (stats.hunger < 22) return 'hungry';
  if (stats.energy < 20) return 'sleepy';
  if (stats.happiness < 28) return 'sad';
  if (stats.happiness > 82) return 'happy';
  if (stats.happiness > 55) return 'content';
  return 'content';
}

export const overallWellbeing = (s: PetStats) =>
  Math.round((s.happiness + s.hunger + s.energy) / 3);

// ============================================================
// Store
// ============================================================

const freshStats = (): PetStats => ({ happiness: 80, hunger: 75, energy: 85 });

const initialState = (): PetState => ({
  species: null,
  name: '',
  bornAt: 0,
  lastSeen: Date.now(),
  stats: freshStats(),
  level: 1,
  xp: 0,
  coins: 60,
  owned: { apple: 3, ball: 1 },
  outfit: null,
  placed: { plant: 'plant_fern', rug: 'rug_round' },
  wall: 'cream',
  floor: 'oak',
  diary: [],
  day: 1,
  gift: null,
  settings: { sound: true, reducedMotion: false },
});

interface PetActions {
  adopt: (species: Species, name: string) => void;
  /** Advance the simulation to `now`, applying elapsed-time decay + day rollover. */
  tick: (now?: number) => void;
  feed: (itemId: string) => void;
  petPet: () => void; // head pats
  nap: () => void; // toggle a long sleep
  rewardPlay: (coins: number, minutes: number) => void;
  buy: (itemId: string) => boolean;
  equipOutfit: (itemId: string | null) => void;
  placeDecor: (slot: DecorSlot, itemId: string | null) => void;
  setWall: (w: WallTheme) => void;
  setFloor: (f: FloorTheme) => void;
  addDiary: (text: string, emoji: string) => void;
  spawnGift: () => void;
  openGift: () => void;
  toggleSound: () => void;
  toggleReducedMotion: () => void;
  reset: () => void;
}

/** minutes between two ms timestamps */
const minutesBetween = (a: number, b: number) => Math.max(0, (b - a) / 60000);
const localDay = (ms: number) => new Date(ms).toDateString();

let diarySeq = 0;
const mkDiary = (day: number, text: string, emoji: string): DiaryEntry => ({
  id: `${Date.now()}-${diarySeq++}`,
  day,
  date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  text,
  emoji,
});

export const usePet = create<PetState & PetActions>()(
  persist(
    (set, get) => ({
      ...initialState(),

      adopt: (species, name) => {
        const def = speciesDef(species);
        const now = Date.now();
        set({
          species,
          name: name.trim() || def.suggestedNames[0],
          bornAt: now,
          lastSeen: now,
          stats: freshStats(),
          day: 1,
          diary: [mkDiary(1, `${name || def.suggestedNames[0]} moved into their cozy little room! 🏠`, '🌱')],
        });
      },

      tick: (now = Date.now()) => {
        const s = get();
        if (!s.species) return;
        const elapsed = Math.min(minutesBetween(s.lastSeen, now), OFFLINE_CAP_MIN);
        if (elapsed <= 0.001) return;

        const asleep = isAsleep(s.stats, speciesDef(s.species).personality, now);
        const stats = decayStats(s.stats, elapsed, asleep);

        // day rollover
        let day = s.day;
        const diary = [...s.diary];
        if (localDay(s.lastSeen) !== localDay(now)) {
          day += 1;
        }

        // "missed you" memory after a long absence
        if (elapsed > 90 && s.diary[0]?.emoji !== '🥺') {
          diary.unshift(mkDiary(day, DIARY_LINES.lonely(s.name), '🥺'));
        }

        set({ stats, day, lastSeen: now, diary: diary.slice(0, 60) });
      },

      feed: (itemId) => {
        const s = get();
        const item = shopItem(itemId);
        if (!item || item.kind !== 'food') return;
        if ((s.owned[itemId] ?? 0) <= 0) return;
        const owned = { ...s.owned, [itemId]: (s.owned[itemId] ?? 0) - 1 };
        const stats: PetStats = {
          hunger: clamp(s.stats.hunger + (item.hunger ?? 0)),
          happiness: clamp(s.stats.happiness + (item.happy ?? 0)),
          energy: clamp(s.stats.energy + (item.energy ?? 0)),
        };
        const { level, xp, gained } = applyXp(s.level, s.xp, 6);
        const diary = [mkDiary(s.day, DIARY_LINES.fed(s.name, item.name), item.emoji), ...s.diary];
        if (gained) diary.unshift(mkDiary(s.day, DIARY_LINES.levelUp(s.name, level), '✨'));
        set({ owned, stats, level, xp, diary: diary.slice(0, 60), lastSeen: Date.now() });
      },

      petPet: () => {
        const s = get();
        const stats = { ...s.stats, happiness: clamp(s.stats.happiness + 6) };
        const { level, xp, gained } = applyXp(s.level, s.xp, 3);
        // one diary entry per session of pats (avoid spam): only if last wasn't a pat
        let diary = s.diary;
        if (s.diary[0]?.emoji !== '💗') {
          diary = [mkDiary(s.day, DIARY_LINES.pet(s.name), '💗'), ...s.diary];
        }
        if (gained) diary = [mkDiary(s.day, DIARY_LINES.levelUp(s.name, level), '✨'), ...diary];
        set({ stats, level, xp, diary: diary.slice(0, 60), lastSeen: Date.now() });
      },

      nap: () => {
        const s = get();
        const stats = { ...s.stats, energy: clamp(s.stats.energy + 45), happiness: clamp(s.stats.happiness + 4) };
        let diary = s.diary;
        if (s.diary[0]?.emoji !== '💤') {
          diary = [mkDiary(s.day, DIARY_LINES.slept(s.name), '💤'), ...s.diary];
        }
        set({ stats, diary: diary.slice(0, 60), lastSeen: Date.now() });
      },

      rewardPlay: (coins, minutes) => {
        const s = get();
        const stats: PetStats = {
          happiness: clamp(s.stats.happiness + 16),
          energy: clamp(s.stats.energy - 10),
          hunger: clamp(s.stats.hunger - 5),
        };
        const { level, xp, gained } = applyXp(s.level, s.xp, 14);
        let diary = [mkDiary(s.day, DIARY_LINES.played(s.name, Math.max(1, Math.round(minutes))), '🎮'), ...s.diary];
        if (gained) diary = [mkDiary(s.day, DIARY_LINES.levelUp(s.name, level), '✨'), ...diary];
        set({ stats, level, xp, coins: s.coins + coins, diary: diary.slice(0, 60), lastSeen: Date.now() });
      },

      buy: (itemId) => {
        const s = get();
        const item = shopItem(itemId);
        if (!item) return false;
        if (item.unlockLevel && s.level < item.unlockLevel) return false;
        if (s.coins < item.price) return false;
        const owned = { ...s.owned, [itemId]: (s.owned[itemId] ?? 0) + 1 };
        set({ coins: s.coins - item.price, owned });
        return true;
      },

      equipOutfit: (itemId) => {
        const s = get();
        if (itemId && !(s.owned[itemId] > 0)) return;
        set({ outfit: s.outfit === itemId ? null : itemId, lastSeen: Date.now() });
      },

      placeDecor: (slot, itemId) => {
        const s = get();
        if (itemId && !(s.owned[itemId] > 0)) return;
        set({ placed: { ...s.placed, [slot]: itemId ?? undefined } });
      },

      setWall: (wall) => set({ wall }),
      setFloor: (floor) => set({ floor }),

      addDiary: (text, emoji) => {
        const s = get();
        set({ diary: [mkDiary(s.day, text, emoji), ...s.diary].slice(0, 60) });
      },

      spawnGift: () => {
        const s = get();
        if (s.gift) return;
        // pick a random affordable-tier item the pet doesn't already own (or food)
        const pool = SHOP.filter(
          (i) => (!i.unlockLevel || s.level >= i.unlockLevel) && (i.kind === 'food' || !(s.owned[i.id] > 0)),
        );
        if (!pool.length) return;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        set({ gift: { itemId: pick.id, reason: 'A little package arrived at the door.' } });
      },

      openGift: () => {
        const s = get();
        if (!s.gift) return;
        const item = shopItem(s.gift.itemId);
        if (!item) {
          set({ gift: null });
          return;
        }
        const owned = { ...s.owned, [item.id]: (s.owned[item.id] ?? 0) + 1 };
        const diary = [mkDiary(s.day, DIARY_LINES.gift(s.name, item.name), '🎁'), ...s.diary];
        set({ owned, gift: null, diary: diary.slice(0, 60) });
      },

      toggleSound: () => set((s) => ({ settings: { ...s.settings, sound: !s.settings.sound } })),
      toggleReducedMotion: () =>
        set((s) => ({ settings: { ...s.settings, reducedMotion: !s.settings.reducedMotion } })),

      reset: () => set({ ...initialState() }),
    }),
    {
      name: 'my-little-pet-v1',
      partialize: (s) => {
        // strip actions; persist state only
        const { ...state } = s;
        return state as PetState;
      },
    },
  ),
);

export const allSpecies = SPECIES;
