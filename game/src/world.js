// The abyss bestiary: ten glowing species, each owning a depth band.
// strength drives the reel fight, value is what the log/shop pays in coins.
export const SPECIES = [
  { id: 'sardine', name: 'Lantern Sardine', from: 4, to: 60, value: 6, strength: 0.35, size: 26, weight: 10,
    body: '#ffd76a', glow: '#ffb52e', fin: '#ff8a3d', note: 'A pocketful of lamplight.' },
  { id: 'minnow', name: 'Moon Minnow', from: 20, to: 90, value: 9, strength: 0.42, size: 24, weight: 8,
    body: '#cfe9ff', glow: '#7fd0ff', fin: '#4d9be6', note: 'It carries a crescent on its flank.' },
  { id: 'tetra', name: 'Glow Tetra', from: 60, to: 150, value: 15, strength: 0.55, size: 30, weight: 8,
    body: '#6ef2c8', glow: '#1fe0a8', fin: '#0fae86', note: 'Green fire, polite manners.' },
  { id: 'eel', name: 'Ribbon Eel', from: 90, to: 190, value: 22, strength: 0.7, size: 46, weight: 6,
    body: '#b78bff', glow: '#8a5cff', fin: '#5d38c9', note: 'A violet ribbon that argues.' },
  { id: 'puffer', name: 'Prism Puffer', from: 140, to: 250, value: 36, strength: 0.85, size: 38, weight: 5,
    body: '#ff9ad5', glow: '#ff5cb8', fin: '#d6338c', note: 'Inflates into a small sunrise.' },
  { id: 'viper', name: 'Violet Viperfish', from: 180, to: 290, value: 48, strength: 1.05, size: 44, weight: 4,
    body: '#7d6bff', glow: '#5a3dff', fin: '#3320a8', note: 'Teeth like a chandelier.' },
  { id: 'angler', name: 'Abyss Angler', from: 240, to: 350, value: 85, strength: 1.3, size: 56, weight: 3,
    body: '#ffb36b', glow: '#ff8a2e', fin: '#b3541e', note: 'It fishes the fishers.' },
  { id: 'koi', name: 'Ghost Koi', from: 260, to: 380, value: 115, strength: 1.2, size: 54, weight: 2.4,
    body: '#f4fbff', glow: '#bfe9ff', fin: '#8fc7e8', note: 'White as a remembered pond.' },
  { id: 'crown', name: 'Abyss Crownfish', from: 320, to: 400, value: 165, strength: 1.55, size: 64, weight: 1.6,
    body: '#ffe27a', glow: '#ffc21f', fin: '#e07b1f', note: 'Wears the floor\u2019s last crown.' },
  { id: 'starwhale', name: 'Starwhale Calf', from: 350, to: 400, value: 260, strength: 1.8, size: 84, weight: 0.8,
    body: '#9ad1ff', glow: '#4da3ff', fin: '#2b6fd6', note: 'A calf of the drowned sky.' },
];

export const speciesAt = (depth) => SPECIES.filter((s) => depth >= s.from && depth <= s.to);

// Weighted pick for a bite at `depth`. Glow Lure and Abyss Jelly levels tilt
// the odds toward the rarer, deeper names in the band.
export function pickSpecies(rng, depth, lureLevel, jellyLevel) {
  const band = speciesAt(depth);
  if (!band.length) return SPECIES[0];
  const rareBoost = 1 + lureLevel * 0.55 + jellyLevel * 0.7;
  let total = 0;
  const weights = band.map((s) => {
    const rarity = 12 / s.weight; // scarcer species gain most from upgrades
    const w = s.weight * (s.weight < 4 ? rareBoost * Math.min(2.2, rarity / 3) : 1);
    total += w;
    return w;
  });
  let roll = rng.next() * total;
  for (let i = 0; i < band.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return band[i];
  }
  return band[band.length - 1];
}

// Jellyfish drift in the mid-water: steer the sinking lure around them.
export function makeJellies(rng, count) {
  const jellies = [];
  for (let i = 0; i < count; i++) {
    jellies.push({
      x: rng.range(140, 1140),
      depth: rng.range(50, 330),
      r: rng.range(17, 27),
      phase: rng.range(0, Math.PI * 2),
      drift: rng.range(-9, 9),
      hue: rng.pick(['#ff9ad5', '#9ad1ff', '#c8a2ff', '#7df2d0']),
    });
  }
  return jellies;
}
