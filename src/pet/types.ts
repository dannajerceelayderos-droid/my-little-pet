// ============================================================
// My Little Pet — core domain types
// A cozy desktop-pet game. Fully self-contained (no assets):
// the pet, room and weather are all inline SVG + CSS.
// ============================================================

/** The five pets, each with its own look and personality. */
export type Species = 'cat' | 'hamster' | 'bunny' | 'puppy' | 'chick';

export type Personality =
  | 'sleepy' // Sleepy Cat — always wants to nap
  | 'chaotic' // Chaotic Hamster — steals little things
  | 'shy' // Shy Bunny — hides at first
  | 'energetic' // Energetic Puppy — wants to play constantly
  | 'lazy'; // Lazy Chick — does nothing 90% of the day

export interface SpeciesDef {
  id: Species;
  name: string; // display species name, e.g. "Cat"
  emoji: string;
  personality: Personality;
  personalityLabel: string; // "Sleepy Cat"
  blurb: string; // one-line character description
  suggestedNames: string[];
  /** Base palette for the SVG body. */
  palette: {
    body: string;
    bodyShade: string;
    belly: string;
    ear: string; // inner ear / accent
    cheek: string; // blush
    detail: string; // nose/paws
  };
}

/** How the pet is currently behaving. Drives the sprite + speech. */
export type Mood =
  | 'happy'
  | 'content'
  | 'sad'
  | 'hungry'
  | 'sleepy'
  | 'asleep'
  | 'playing'
  | 'scared' // storms
  | 'excited';

/** Ambient behaviours the pet performs when idle. */
export type Activity =
  | 'idle'
  | 'walk'
  | 'sleep'
  | 'hum'
  | 'clean'
  | 'window' // looking outside (rain)
  | 'chase' // chasing a bug
  | 'hide'; // under the bed (storm / shy first meeting)

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type Weather = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'stars';

export interface PetStats {
  happiness: number; // 0..100
  hunger: number; // 0..100 (100 = full)
  energy: number; // 0..100
}

export type ItemKind = 'food' | 'toy' | 'outfit' | 'decor';

export interface ShopItem {
  id: string;
  kind: ItemKind;
  name: string;
  emoji: string;
  price: number;
  desc: string;
  /** food effects */
  hunger?: number;
  happy?: number;
  energy?: number;
  /** decor: which slot of the room it fills */
  slot?: DecorSlot;
  /** unlock gate by pet level */
  unlockLevel?: number;
}

export type DecorSlot = 'rug' | 'plant' | 'poster' | 'lamp' | 'shelf' | 'bed';

export type WallTheme = 'cream' | 'sage' | 'blush' | 'sky' | 'lilac';
export type FloorTheme = 'oak' | 'walnut' | 'mint' | 'rose';

export interface DiaryEntry {
  id: string;
  day: number; // in-game day number
  date: string; // human date string
  text: string;
  emoji: string;
}

export interface GiftBox {
  /** a pending package the pet found / that arrived. */
  itemId: string;
  reason: string;
}

export interface PetState {
  /** null until the player has chosen & named a pet. */
  species: Species | null;
  name: string;
  bornAt: number; // ms timestamp
  lastSeen: number; // ms timestamp of last activity (for offline decay + greeting)

  stats: PetStats;
  level: number;
  xp: number;
  coins: number;

  /** owned item ids -> count (food is consumable, others are 1). */
  owned: Record<string, number>;
  outfit: string | null; // equipped outfit item id
  placed: Partial<Record<DecorSlot, string>>; // slot -> decor item id
  wall: WallTheme;
  floor: FloorTheme;

  diary: DiaryEntry[];
  day: number;

  /** transient-ish: a package waiting to be opened. */
  gift: GiftBox | null;

  settings: {
    sound: boolean;
    reducedMotion: boolean;
  };
}
