// V3 world generator. Keep JavaScript number arithmetic for save compatibility.
const CELL_W = 270,
  CELL_H = 230,
  WORLD_CENTER = 100000;
const originalAnimalEmoji = '🐎';
const originalLegChar = '│';

const BIOMES = [
  {
    id: 'meadow',
    name: 'Meadow',
    icon: '🌿',
    bg1: '#0f766e',
    bg2: '#22c55e',
    bg3: '#a7f3d0',
    accent: '#22c55e',
    accent2: '#facc15',
    particles: ['🌼', '🍃', '🦋', '✨'],
  },
  {
    id: 'candy',
    name: 'Candy Cloud',
    icon: '🍭',
    bg1: '#7c3aed',
    bg2: '#ec4899',
    bg3: '#fbcfe8',
    accent: '#ec4899',
    accent2: '#f9a8d4',
    particles: ['🍬', '🍭', '✨', '💖'],
  },
  {
    id: 'ocean',
    name: 'Bubble Sea',
    icon: '🌊',
    bg1: '#075985',
    bg2: '#0ea5e9',
    bg3: '#bae6fd',
    accent: '#38bdf8',
    accent2: '#2dd4bf',
    particles: ['🫧', '🐚', '💧', '✨'],
  },
  {
    id: 'space',
    name: 'Star Space',
    icon: '🪐',
    bg1: '#111827',
    bg2: '#312e81',
    bg3: '#9333ea',
    accent: '#a78bfa',
    accent2: '#facc15',
    particles: ['⭐', '🪐', '☄️', '✨'],
  },
  {
    id: 'snow',
    name: 'Snow Peaks',
    icon: '❄️',
    bg1: '#334155',
    bg2: '#60a5fa',
    bg3: '#e0f2fe',
    accent: '#93c5fd',
    accent2: '#ffffff',
    particles: ['❄️', '☃️', '✨', '🧊'],
  },
  {
    id: 'volcano',
    name: 'Volcano Valley',
    icon: '🌋',
    bg1: '#450a0a',
    bg2: '#dc2626',
    bg3: '#f97316',
    accent: '#fb7185',
    accent2: '#facc15',
    particles: ['🔥', '🌋', '💥', '✨'],
  },
  {
    id: 'jungle',
    name: 'Neon Jungle',
    icon: '🦜',
    bg1: '#052e16',
    bg2: '#16a34a',
    bg3: '#84cc16',
    accent: '#4ade80',
    accent2: '#bef264',
    particles: ['🌴', '🍃', '🦜', '✨'],
  },
];

const ANIMALS = [
  {
    emoji: originalAnimalEmoji,
    name: 'Horse',
    sound: 'neigh!',
    legs: `${originalLegChar}  ${originalLegChar}`,
    size: 66,
    rarity: 'common',
    xp: 8,
  },
  { emoji: '🦒', name: 'Giraffe', sound: 'tall mode!', legs: '┃  ┃', size: 68, rarity: 'common', xp: 8 },
  {
    emoji: '🐘',
    name: 'Elephant',
    sound: 'tiny stomp!',
    legs: '▌  ▐',
    size: 68,
    rarity: 'common',
    xp: 8,
  },
  { emoji: '🦙', name: 'Llama', sound: 'fancy!', legs: '╎  ╎', size: 66, rarity: 'common', xp: 8 },
  { emoji: '🐈', name: 'Cat', sound: 'mew!', legs: '╽  ╽', size: 62, rarity: 'common', xp: 8 },
  { emoji: '🐕', name: 'Dog', sound: 'woof!', legs: '│  │', size: 62, rarity: 'common', xp: 8 },
  { emoji: '🦊', name: 'Fox', sound: 'zoom!', legs: '╿  ╿', size: 63, rarity: 'rare', xp: 22 },
  { emoji: '🐸', name: 'Frog', sound: 'boing!', legs: '╲  ╱', size: 62, rarity: 'common', xp: 8 },
  { emoji: '🐼', name: 'Panda', sound: 'snack?', legs: '▎  ▎', size: 65, rarity: 'rare', xp: 22 },
  { emoji: '🐧', name: 'Penguin', sound: 'waddle!', legs: '╵  ╵', size: 62, rarity: 'common', xp: 8 },
  {
    emoji: '🦄',
    name: 'Unicorn',
    sound: 'sparkle!',
    legs: '╎  ╎',
    size: 68,
    rarity: 'legendary',
    xp: 60,
  },
  { emoji: '🐉', name: 'Dragon', sound: 'legend!', legs: '╏  ╏', size: 70, rarity: 'legendary', xp: 60 },
  { emoji: '🦖', name: 'Dino', sound: 'rawr!', legs: '┃  ┃', size: 70, rarity: 'rare', xp: 22 },
  { emoji: '🦘', name: 'Kangaroo', sound: 'bounce!', legs: '╱  ╲', size: 68, rarity: 'common', xp: 8 },
  { emoji: '🦥', name: 'Sloth', sound: 'slow magic!', legs: '╎  ╎', size: 66, rarity: 'rare', xp: 22 },
  { emoji: '🦦', name: 'Otter', sound: 'splash!', legs: '╵  ╵', size: 63, rarity: 'rare', xp: 22 },
  { emoji: '🐆', name: 'Leopard', sound: 'dash!', legs: '╿  ╿', size: 66, rarity: 'rare', xp: 22 },
  {
    emoji: '🐙',
    name: 'Octopus',
    sound: 'many legs!',
    legs: '╵╵╵╵',
    size: 66,
    rarity: 'legendary',
    xp: 60,
  },
];

const SPECIALS = ['⭐', '💎', '🌟', '🍀', '🏆', '🎈', '🪙'];

const QUESTS = [
  { title: 'First Finds', text: 'Collect 5 animals.', type: 'collect', target: 5, reward: 40 },
  { title: 'Long Legs', text: 'Travel 1,500 steps.', type: 'distance', target: 1500, reward: 50 },
  {
    title: 'Rare Spotter',
    text: 'Find 2 rare or legendary animals.',
    type: 'rare',
    target: 2,
    reward: 75,
  },
  { title: 'Biome Hopper', text: 'Visit 4 different biomes.', type: 'biomes', target: 4, reward: 80 },
  { title: 'Portal Jumper', text: 'Use 2 portals.', type: 'portals', target: 2, reward: 90 },
  { title: 'Safari Master', text: 'Collect 25 animals.', type: 'collect', target: 25, reward: 150 },
  { title: 'Treasure Trail', text: 'Open 3 different chests.', type: 'chests', target: 3, reward: 90 },
  { title: 'Around the World', text: 'Visit all 7 biomes.', type: 'biomes', target: 7, reward: 160 },
  {
    title: 'Living Legend',
    text: 'Find all 3 legendary species.',
    type: 'legendary',
    target: 3,
    reward: 200,
  },
  { title: 'Field Expert', text: 'Discover all 18 species.', type: 'species', target: 18, reward: 400 },
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function positiveMod(value, max) {
  return ((value % max) + max) % max;
}

function hashInt(x, y, salt = 0) {
  let h = x * 374761393 + y * 668265263 + salt * 2246822519;
  h = (h ^ (h >>> 13)) * 1274126177;
  return (h ^ (h >>> 16)) >>> 0;
}

function levelFromXp(value) {
  return Math.floor(Math.sqrt(value / 45)) + 1;
}

function pickBiome(worldY) {
  const band = Math.floor(worldY / (CELL_H * 6));
  return BIOMES[positiveMod(band, BIOMES.length)];
}

const species = Object.fromEntries(
  ['common', 'rare', 'legendary'].map((r) => [r, ANIMALS.filter((a) => a.rarity === r)]),
);
function pickAnimal(cx, cy) {
  if (classicMode) return ANIMALS[0];

  const h = hashInt(cx, cy, 7);

  if (h % 97 === 0) {
    return species.legendary[h % species.legendary.length];
  }

  if (h % 17 === 0) {
    return species.rare[h % species.rare.length];
  }

  return species.common[h % species.common.length];
}

function getObjectType(cx, cy) {
  const h = hashInt(cx, cy, 404);

  if (h % 43 === 0) return 'portal';
  if (h % 31 === 0) return 'chest';
  if (h % 37 === 0) return 'sign';
  if (h % 53 === 0) return 'balloon';

  return null;
}
