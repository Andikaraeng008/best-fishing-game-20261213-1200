// Deep Lantern Abyss tuning: one place for every number the game balances on.
export const VIEW = { w: 1280, h: 720, surfaceY: 118, floorY: 692 };
export const MAX_DEPTH = 400; // metres, surface to abyss floor
export const PX_PER_M = (VIEW.floorY - VIEW.surfaceY) / MAX_DEPTH;
export const depthToY = (m) => VIEW.surfaceY + m * PX_PER_M;
export const yToDepth = (y) => Math.max(0, Math.min(MAX_DEPTH, (y - VIEW.surfaceY) / PX_PER_M));

export const DAY = { casts: 12, quota: 8, quotaStep: 2 };
export const SINK_SPEED = 95; // metres per second while the lure drops
export const STEER_SPEED = 340; // px per second sideways while sinking
export const BITE_WINDOW = 0.95; // seconds to strike when the "!" flashes
export const TENSION = { safeLo: 32, safeHi: 78, snap: 100 };
export const REEL_RATE = 26; // metres per second hauled in at full hold

// Depth zones paint the cross-section and gate which species can bite.
export const ZONES = [
  { from: 0, to: 60, name: 'Lantern Shallows', top: '#0b4d6e', bottom: '#073a5c' },
  { from: 60, to: 140, name: 'Twilight Drift', top: '#073a5c', bottom: '#052a4d' },
  { from: 140, to: 240, name: 'Violet Deep', top: '#052a4d', bottom: '#0a1e42' },
  { from: 240, to: 340, name: 'Abyss Garden', top: '#0a1e42', bottom: '#060f2e' },
  { from: 340, to: 400, name: 'The Starless Floor', top: '#060f2e', bottom: '#02061a' },
];
export const zoneAt = (depth) => ZONES.find((z) => depth >= z.from && depth < z.to) || ZONES[ZONES.length - 1];

// The four shop upgrades Sappo's brief names, in shop order (keys 1-4).
export const UPGRADES = [
  { id: 'lure', name: 'Glow Lure', icon: '✦', base: 40, max: 3,
    blurb: 'Brighter lure: fish bite sooner, rare fish notice you.' },
  { id: 'jelly', name: 'Abyss Jelly', icon: '◍', base: 55, max: 3,
    blurb: 'Sweet bait: deep species rise to meet the hook.' },
  { id: 'crystal', name: 'Deep Crystal', icon: '◆', base: 60, max: 3,
    blurb: 'Crystal line: wider safe tension, harder to snap.' },
  { id: 'oil', name: 'Lantern Oil', icon: '☀', base: 45, max: 3,
    blurb: 'Richer oil: lantern light reaches deeper, +value.' },
];
export const upgradePrice = (def, level) => Math.round(def.base * Math.pow(1.9, level));
