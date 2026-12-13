// Screenshot scenes (?shot=cover|cast|shop|caught): real game states posed
// deterministically so screenshots/ are renders of this code, never mockups.
import { SPECIES } from './world.js';

const byId = (id) => SPECIES.find((s) => s.id === id);
const SAMPLE_LOG = [
  { name: 'Abyss Angler', depth: 285, value: 102, kg: 6.4, day: 2, glow: '#ff8a2e' },
  { name: 'Ghost Koi', depth: 318, value: 138, kg: 5.9, day: 2, glow: '#bfe9ff' },
  { name: 'Prism Puffer', depth: 196, value: 43, kg: 4.1, day: 2, glow: '#ff5cb8' },
  { name: 'Ribbon Eel', depth: 132, value: 26, kg: 4.8, day: 2, glow: '#8a5cff' },
  { name: 'Glow Tetra', depth: 96, value: 18, kg: 3.2, day: 2, glow: '#1fe0a8' },
];

function midDay(g) {
  g.day = 2; g.quota = 10; g.catches = 5; g.castsLeft = 6;
  g.coins = 214; g.dayCoins = 327; g.totalCoins = 512;
  g.log = SAMPLE_LOG.map((e) => ({ ...e }));
  g.best = { ...SAMPLE_LOG[1] };
  g.levels = { lure: 2, jelly: 1, crystal: 1, oil: 2 };
  g.time = 14.25;
}

export function applyShot(g, name) {
  if (!name) return false;
  midDay(g);
  if (name === 'cover') {
    g.state = 'reel';
    g.targetDepth = 285;
    g.lure = { x: 700, depth: 168 };
    g.fish = { species: byId('angler'), x: 726, depth: 172, dir: 1, hooked: true };
    g.tension = 58;
    g.message = 'Abyss Angler on the line! Hold to reel, ease off in the red.';
    g.messageIn = 9;
  } else if (name === 'cast') {
    g.state = 'sink';
    g.targetDepth = 340;
    g.lure = { x: 560, depth: 214 };
    g.message = 'Sinking to 340 m — steer with ← →, dodge the jellies.';
    g.messageIn = 9;
  } else if (name === 'shop') {
    g.state = 'aim';
    g.panel = 'shop';
    g.targetDepth = 260;
    g.aimX = 640;
  } else if (name === 'caught') {
    g.state = 'caught';
    g.catches = 6;
    g.lastCatch = { species: byId('starwhale'), value: 312, kg: 11.8 };
    g.log.unshift({ name: 'Starwhale Calf', depth: 372, value: 312, kg: 11.8, day: 2, glow: '#4da3ff' });
  } else if (name === 'log') {
    g.state = 'aim';
    g.panel = 'log';
    g.targetDepth = 260;
  } else {
    return false;
  }
  return true;
}
