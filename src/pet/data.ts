import type {
  SpeciesDef,
  ShopItem,
  WallTheme,
  FloorTheme,
  Species,
} from './types';

// ============================================================
// The five pets
// ============================================================

export const SPECIES: SpeciesDef[] = [
  {
    id: 'cat',
    name: 'Cat',
    emoji: '🐱',
    personality: 'sleepy',
    personalityLabel: 'Sleepy Cat',
    blurb: 'Always looking for the sunniest spot to nap.',
    suggestedNames: ['Mochi', 'Biscuit', 'Miso', 'Cloud', 'Pudding'],
    palette: {
      body: '#c9a98b',
      bodyShade: '#b7936f',
      belly: '#f3e6d4',
      ear: '#e7b7ad',
      cheek: '#e79aa0',
      detail: '#7a5c46',
    },
  },
  {
    id: 'hamster',
    name: 'Hamster',
    emoji: '🐹',
    personality: 'chaotic',
    personalityLabel: 'Chaotic Hamster',
    blurb: 'A tiny gremlin who "borrows" things from the room.',
    suggestedNames: ['Peanut', 'Nibbles', 'Gizmo', 'Waffle', 'Sprout'],
    palette: {
      body: '#e8c48f',
      bodyShade: '#d9ad72',
      belly: '#fbf1de',
      ear: '#e7b7ad',
      cheek: '#eda3a3',
      detail: '#8a6a45',
    },
  },
  {
    id: 'bunny',
    name: 'Bunny',
    emoji: '🐰',
    personality: 'shy',
    personalityLabel: 'Shy Bunny',
    blurb: 'Hides when you first arrive — warms up with kindness.',
    suggestedNames: ['Marshmallow', 'Clover', 'Bun', 'Momo', 'Tofu'],
    palette: {
      body: '#efe7dd',
      bodyShade: '#ddd0c2',
      belly: '#fdfaf5',
      ear: '#f0c3c0',
      cheek: '#eaa1a6',
      detail: '#9a8574',
    },
  },
  {
    id: 'puppy',
    name: 'Puppy',
    emoji: '🐶',
    personality: 'energetic',
    personalityLabel: 'Energetic Puppy',
    blurb: 'Never runs out of zoomies. Wants to play NOW.',
    suggestedNames: ['Biscuit', 'Coco', 'Bandit', 'Pixel', 'Scout'],
    palette: {
      body: '#d8b48a',
      bodyShade: '#c39c6f',
      belly: '#f5e8d6',
      ear: '#a9825d',
      cheek: '#e79aa0',
      detail: '#6f5138',
    },
  },
  {
    id: 'chick',
    name: 'Chick',
    emoji: '🐥',
    personality: 'lazy',
    personalityLabel: 'Lazy Chick',
    blurb: 'Does absolutely nothing for 90% of the day. Perfect.',
    suggestedNames: ['Yolko', 'Butter', 'Sunny', 'Nugget', 'Pip'],
    palette: {
      body: '#f6d772',
      bodyShade: '#eec24d',
      belly: '#fdf1c4',
      ear: '#f3b24a',
      cheek: '#f0a56b',
      detail: '#e08a2c',
    },
  },
];

export const speciesDef = (id: Species): SpeciesDef =>
  SPECIES.find((s) => s.id === id) ?? SPECIES[0];

// ============================================================
// Shop — food (consumable), toys, outfits, decorations
// ============================================================

export const SHOP: ShopItem[] = [
  // --- food ---
  { id: 'apple', kind: 'food', name: 'Apple', emoji: '🍎', price: 6, desc: 'A crisp, healthy snack.', hunger: 18, happy: 4 },
  { id: 'strawberry', kind: 'food', name: 'Strawberry', emoji: '🍓', price: 10, desc: 'Sweet and a little fancy.', hunger: 14, happy: 12 },
  { id: 'cookie', kind: 'food', name: 'Cookie', emoji: '🍪', price: 12, desc: 'Warm, gooey, irresistible.', hunger: 22, happy: 10 },
  { id: 'fish', kind: 'food', name: 'Fish Snack', emoji: '🐟', price: 16, desc: 'A hearty, filling meal.', hunger: 40, happy: 6 },
  { id: 'cake', kind: 'food', name: 'Slice of Cake', emoji: '🍰', price: 24, desc: 'A birthday-level treat.', hunger: 30, happy: 22, unlockLevel: 3 },
  { id: 'boba', kind: 'food', name: 'Boba Tea', emoji: '🧋', price: 20, desc: 'Chewy, sweet, energising.', hunger: 12, happy: 14, energy: 16, unlockLevel: 2 },

  // --- toys ---
  { id: 'ball', kind: 'toy', name: 'Bouncy Ball', emoji: '⚽', price: 30, desc: 'Great for a game of fetch.' },
  { id: 'plushie', kind: 'toy', name: 'Plushie', emoji: '🧸', price: 45, desc: 'A cuddly friend for naps.' },
  { id: 'yarn', kind: 'toy', name: 'Ball of Yarn', emoji: '🧶', price: 35, desc: 'Endless batting fun.' },
  { id: 'kite', kind: 'toy', name: 'Tiny Kite', emoji: '🪁', price: 60, desc: 'For very windy zoomies.', unlockLevel: 4 },

  // --- outfits ---
  { id: 'bow', kind: 'outfit', name: 'Ribbon Bow', emoji: '🎀', price: 40, desc: 'A dapper little bow.' },
  { id: 'hat', kind: 'outfit', name: 'Party Hat', emoji: '🎉', price: 55, desc: 'Every day is a celebration.' },
  { id: 'crown', kind: 'outfit', name: 'Tiny Crown', emoji: '👑', price: 120, desc: 'Royalty, obviously.', unlockLevel: 5 },
  { id: 'scarf', kind: 'outfit', name: 'Cozy Scarf', emoji: '🧣', price: 50, desc: 'Warm and stylish.', unlockLevel: 2 },
  { id: 'glasses', kind: 'outfit', name: 'Cool Shades', emoji: '🕶️', price: 70, desc: 'Too cool for this room.', unlockLevel: 3 },

  // --- decor (room slots) ---
  { id: 'rug_round', kind: 'decor', name: 'Round Rug', emoji: '🟤', price: 40, desc: 'A soft place to sit.', slot: 'rug' },
  { id: 'plant_fern', kind: 'decor', name: 'Leafy Fern', emoji: '🪴', price: 35, desc: 'A breath of green.', slot: 'plant' },
  { id: 'plant_cactus', kind: 'decor', name: 'Little Cactus', emoji: '🌵', price: 30, desc: 'Low-maintenance charm.', slot: 'plant', unlockLevel: 2 },
  { id: 'poster_rainbow', kind: 'decor', name: 'Rainbow Poster', emoji: '🌈', price: 45, desc: 'Brightens the wall.', slot: 'poster' },
  { id: 'poster_moon', kind: 'decor', name: 'Moon Poster', emoji: '🌙', price: 45, desc: 'Dreamy wall art.', slot: 'poster', unlockLevel: 3 },
  { id: 'lamp_lava', kind: 'decor', name: 'Lava Lamp', emoji: '🔮', price: 65, desc: 'Hypnotic evening glow.', slot: 'lamp', unlockLevel: 2 },
  { id: 'shelf_books', kind: 'decor', name: 'Bookshelf', emoji: '📚', price: 80, desc: 'For a well-read pet.', slot: 'shelf', unlockLevel: 4 },
  { id: 'bed_deluxe', kind: 'decor', name: 'Deluxe Bed', emoji: '🛏️', price: 100, desc: 'The comfiest sleep in town.', slot: 'bed', unlockLevel: 5 },
];

export const shopItem = (id: string): ShopItem | undefined =>
  SHOP.find((i) => i.id === id);

// ============================================================
// Room themes
// ============================================================

export const WALLS: Record<WallTheme, { name: string; wall: string; wallShade: string }> = {
  cream: { name: 'Cream', wall: '#f3e3c9', wallShade: '#e7d2b1' },
  sage: { name: 'Sage', wall: '#d9e3cf', wallShade: '#c4d3b5' },
  blush: { name: 'Blush', wall: '#f4dcd8', wallShade: '#e9c6c1' },
  sky: { name: 'Sky', wall: '#d6e6ee', wallShade: '#bfd7e3' },
  lilac: { name: 'Lilac', wall: '#e2dcee', wallShade: '#cfc6e2' },
};

export const FLOORS: Record<FloorTheme, { name: string; floor: string; floorShade: string }> = {
  oak: { name: 'Oak', floor: '#e0c39a', floorShade: '#cda878' },
  walnut: { name: 'Walnut', floor: '#c19a6b', floorShade: '#a97f52' },
  mint: { name: 'Mint', floor: '#cfe4d2', floorShade: '#b6d3ba' },
  rose: { name: 'Rose', floor: '#eccdcb', floorShade: '#dcb1af' },
};

// ============================================================
// Diary line pools — small, personality-flavoured memories
// ============================================================

export const DIARY_LINES = {
  fed: (name: string, food: string) => `${name} enjoyed a ${food} today. 😋`,
  played: (name: string, mins: number) => `We played together for ${mins} little minutes! 🎮`,
  pet: (name: string) => `${name} got lots of head pats and purred happily. 💗`,
  slept: (name: string) => `${name} curled up for a long, cozy nap. 💤`,
  gift: (name: string, item: string) => `A package arrived — inside was a ${item}! 🎁`,
  levelUp: (name: string, lvl: number) => `${name} grew up a little. Now level ${lvl}! ✨`,
  chaotic: (name: string) => `${name} knocked something over. Nobody saw. 🙈`,
  rainy: (name: string) => `${name} watched the rain from the window for a while. 🌧️`,
  storm: (name: string) => `A storm rolled in and ${name} hid under the bed. ⛈️`,
  bug: (name: string) => `${name} chased a little bug around the room. 🐛`,
  lonely: (name: string) => `${name} missed you while you were away. 🥺`,
};
