// Four-Season Acres: every number the game balances on.
// One file, one job: the crop table, the seasons, the weather and the layout.
export const CANVAS = { width: 1280, height: 800 };

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', star: 'radish', blurb: 'Radishes pay double' },
  { name: 'Summer', color: '#f2b705', star: 'tomato', blurb: 'Tomatoes pay double' },
  { name: 'Autumn', color: '#e07b39', star: 'pumpkin', blurb: 'Pumpkins pay double' },
  { name: 'Winter', color: '#7fb3d5', star: 'moonberry', blurb: 'Moonberries pay double' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 28

// A crop pays off on its own schedule: radish is fast and cheap, moonberry is
// slow and rich. `days` is how many watered nights it takes to ripen.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Ruby Radish', short: 'Radish',
    days: 2, seedCost: 3, sell: 8,
    leaf: '#3fae5a', fruit: '#e5484d', seed: '#f6d8a0',
  },
  tomato: {
    id: 'tomato', name: 'Sun Tomato', short: 'Tomato',
    days: 4, seedCost: 6, sell: 18,
    leaf: '#2f9e44', fruit: '#e03131', seed: '#ffd43b',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', short: 'Pumpkin',
    days: 6, seedCost: 10, sell: 32,
    leaf: '#2b8a3e', fruit: '#f08c00', seed: '#ffa94d',
  },
  moonberry: {
    id: 'moonberry', name: 'Star Moonberry', short: 'Moonberry',
    days: 5, seedCost: 12, sell: 45,
    leaf: '#6741d9', fruit: '#b197fc', seed: '#d0bfff',
  },
};
export const CROP_ORDER = ['radish', 'tomato', 'pumpkin', 'moonberry'];

export const WEATHER = {
  sunny: { name: 'Sunny', weight: 60, rain: 0, dry: 0 },
  rain: { name: 'Rain', weight: 25, rain: 50, dry: 0 },
  heat: { name: 'Heatwave', weight: 15, rain: 0, dry: 30 },
};

export const GRID = { cols: 4, rows: 4, x: 228, y: 128, w: 836, h: 556 };
export const START_COINS = 24;
export const START_SEEDS = { radish: 4, tomato: 3, pumpkin: 2, moonberry: 1 };
export const CAN_CHARGES = 5;
export const WATER_PER_POUR = 60;
export const THIRSTY_BELOW = 25;
export const NIGHT_DRY = 25; // one full watering (100) buys three growth nights
export const PEST_CHANCE = 0.12;
export const BEE_CHANCE = 0.3;
export const NEIGHBOUR_BONUS = 0.25; // same-crop neighbours pay +25% each (max 2)
export const STAR_MULTIPLIER = 2;

export const TOOLS = {
  seed_radish: { id: 'seed_radish', key: '1', label: 'Radish seed' },
  seed_tomato: { id: 'seed_tomato', key: '2', label: 'Tomato seed' },
  seed_pumpkin: { id: 'seed_pumpkin', key: '3', label: 'Pumpkin seed' },
  seed_moonberry: { id: 'seed_moonberry', key: '4', label: 'Moonberry seed' },
  can: { id: 'can', key: '5', label: 'Watering can' },
  shovel: { id: 'shovel', key: '6', label: 'Shovel' },
};
export const TOOL_ORDER = ['seed_radish', 'seed_tomato', 'seed_pumpkin', 'seed_moonberry', 'can', 'shovel'];

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function cropForTool(toolId) {
  return toolId.startsWith('seed_') ? toolId.slice(5) : null;
}
