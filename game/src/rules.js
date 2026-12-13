// Deep Lantern Abyss run rules: the whole state machine, no DOM, no canvas.
// main.js feeds it input and drains `events` for sound; render.js only reads.
import { DAY, MAX_DEPTH, SINK_SPEED, STEER_SPEED, BITE_WINDOW, TENSION, REEL_RATE, UPGRADES, upgradePrice } from './config.js';
import { pickSpecies, makeJellies, speciesAt } from './world.js';
import { makeRng } from './random.js';

export function newGame(seed) {
  const rng = makeRng(seed);
  const g = {
    seed, rng, time: 0, state: 'title', panel: null, // panel: 'shop' | 'log' | null
    day: 1, quota: DAY.quota, castsLeft: DAY.casts, catches: 0,
    coins: 30, dayCoins: 0, totalCoins: 0, log: [], best: null,
    levels: { lure: 0, jelly: 0, crystal: 0, oil: 0 },
    targetDepth: 180, lure: { x: 640, depth: 0 }, aimX: 640,
    fish: null, tension: 0, surge: 0, surgeIn: 2.4, biteIn: 0, waitIn: 0, misses: 0,
    message: '', messageIn: 0, lastCatch: null, events: [],
    jellies: makeJellies(rng, 9), ambient: makeAmbient(rng),
  };
  return g;
}

function makeAmbient(rng) {
  const fish = [];
  for (let i = 0; i < 30; i++) {
    const depth = rng.range(12, 392);
    const band = speciesAt(depth);
    fish.push({
      species: band.length ? rng.pick(band) : null,
      x: rng.range(40, 1240), depth, dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(9, 30), phase: rng.range(0, Math.PI * 2),
    });
  }
  return fish.filter((f) => f.species);
}

export const safeHi = (g) => TENSION.safeHi + g.levels.crystal * 5;
export const snapAt = (g) => TENSION.snap + g.levels.crystal * 7;
export const lightDepth = (g) => 240 + g.levels.oil * 55; // lantern reach in metres
export const catchValue = (g, species) => Math.round(species.value * (1 + g.levels.oil * 0.12));

function say(g, text, secs = 2.6) { g.message = text; g.messageIn = secs; }
function emit(g, name) { g.events.push(name); }

export function startRun(g) {
  g.state = 'aim';
  say(g, 'Choose a depth, then CAST. Deeper water, richer light.', 4);
}

export function cast(g) {
  if (g.state !== 'aim' || g.panel) return false;
  if (g.castsLeft <= 0) { endDay(g); return false; }
  g.castsLeft -= 1;
  g.lure = { x: g.aimX, depth: 0 };
  g.misses = 0;
  g.state = 'sink';
  emit(g, 'cast');
  say(g, `Sinking to ${Math.round(g.targetDepth)} m — steer with ← →, dodge the jellies.`, 3);
  return true;
}

function endCast(g, text) {
  g.fish = null;
  g.tension = 0;
  say(g, text, 3.2);
  if (g.castsLeft <= 0) endDay(g);
  else g.state = 'aim';
}

function endDay(g) {
  g.state = 'dayend';
  g.panel = null;
  emit(g, 'dayEnd');
}

export function nextDay(g) {
  g.day += 1;
  g.quota = DAY.quota + (g.day - 1) * DAY.quotaStep;
  g.castsLeft = DAY.casts;
  g.catches = 0;
  g.dayCoins = 0;
  g.jellies = makeJellies(g.rng, 9 + Math.min(5, g.day));
  g.ambient = makeAmbient(g.rng);
  g.state = 'aim';
  say(g, `Day ${g.day}: land ${g.quota} fish before the lantern dies.`, 4);
}

function arriveAtDepth(g) {
  g.state = 'wait';
  const species = pickSpecies(g.rng, g.lure.depth, g.levels.lure, g.levels.jelly);
  const side = g.rng.chance(0.5) ? 1 : -1;
  g.fish = { species, x: g.lure.x + side * g.rng.range(190, 300), depth: g.lure.depth + g.rng.range(-9, 9), dir: -side, hooked: false };
  const base = g.rng.range(2.2, 4.6);
  g.waitIn = Math.max(0.9, base - g.levels.lure * 0.55 - g.levels.jelly * 0.3);
  say(g, 'Something glows nearby… wait for the !', 3);
}

export function strike(g) {
  if (g.state === 'title') { startRun(g); return; }
  if (g.state === 'aim') { cast(g); return; }
  if (g.state === 'bite') {
    g.state = 'reel';
    g.fish.hooked = true;
    g.hookDepth = g.lure.depth;
    g.tension = 42;
    g.surgeIn = g.rng.range(1.8, 3.2);
    g.surge = 0;
    emit(g, 'hook');
    say(g, `${g.fish.species.name} on the line! Hold to reel, ease off in the red.`, 3);
    return;
  }
  if (g.state === 'caught') {
    g.lastCatch = null;
    if (g.castsLeft <= 0) endDay(g); else g.state = 'aim';
    return;
  }
  if (g.state === 'dayend') { nextDay(g); }
}

export function buy(g, index) {
  const def = UPGRADES[index];
  if (!def) return false;
  const level = g.levels[def.id];
  if (level >= def.max) { emit(g, 'denied'); say(g, `${def.name} is already at its brightest.`); return false; }
  const price = upgradePrice(def, level);
  if (g.coins < price) { emit(g, 'denied'); say(g, `Need ${price} coins for ${def.name}.`); return false; }
  g.coins -= price;
  g.levels[def.id] = level + 1;
  emit(g, 'coin');
  say(g, `${def.name} raised to level ${level + 1}.`);
  return true;
}

function landFish(g) {
  const species = g.fish.species;
  const value = catchValue(g, species);
  const kg = Math.round(species.size / 10 * g.rng.range(0.8, 1.45) * 10) / 10;
  const entry = { name: species.name, depth: Math.round(g.hookDepth || g.lure.depth), value, kg, day: g.day, glow: species.glow };
  g.log.unshift(entry);
  g.catches += 1;
  g.coins += value;
  g.dayCoins += value;
  g.totalCoins += value;
  if (!g.best || value > g.best.value) g.best = entry;
  g.lastCatch = { species, value, kg };
  g.fish = null;
  g.tension = 0;
  g.state = 'caught';
  emit(g, 'caught');
  emit(g, 'coin');
}

export function update(g, dt, input) {
  g.time += dt;
  if (g.messageIn > 0) g.messageIn -= dt;
  for (const a of g.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x < -70) a.x = 1350;
    if (a.x > 1350) a.x = -70;
  }
  if (g.panel || g.state === 'title' || g.state === 'caught' || g.state === 'dayend') return;

  if (g.state === 'aim') {
    const speed = 150;
    if (input.up) g.targetDepth = Math.max(10, g.targetDepth - speed * dt);
    if (input.down) g.targetDepth = Math.min(MAX_DEPTH, g.targetDepth + speed * dt);
    if (input.left) g.aimX = Math.max(120, g.aimX - STEER_SPEED * dt);
    if (input.right) g.aimX = Math.min(1160, g.aimX + STEER_SPEED * dt);
    if (input.mouseX != null) g.aimX = Math.max(120, Math.min(1160, input.mouseX));
    if (input.mouseDepth != null) g.targetDepth = Math.max(10, Math.min(MAX_DEPTH, input.mouseDepth));
    g.lure = { x: g.aimX, depth: 0 };
    return;
  }

  if (g.state === 'sink') {
    g.lure.depth += SINK_SPEED * dt;
    if (input.left) g.lure.x -= STEER_SPEED * dt;
    if (input.right) g.lure.x += STEER_SPEED * dt;
    if (input.mouseX != null) g.lure.x += Math.max(-STEER_SPEED * dt, Math.min(STEER_SPEED * dt, input.mouseX - g.lure.x));
    g.lure.x = Math.max(70, Math.min(1210, g.lure.x));
    for (const j of g.jellies) {
      const jx = j.x + Math.sin(g.time * 0.5 + j.phase) * 14;
      const dx = g.lure.x - jx;
      const dy = (g.lure.depth - j.depth) * 1.45;
      if (dx * dx + dy * dy < (j.r + 9) * (j.r + 9)) {
        emit(g, 'sting');
        endCast(g, 'A jellyfish stung the lure bare. That cast is lost.');
        return;
      }
    }
    if (g.lure.depth >= g.targetDepth) {
      g.lure.depth = g.targetDepth;
      emit(g, 'splash');
      arriveAtDepth(g);
    }
    return;
  }

  if (g.state === 'wait') {
    const f = g.fish;
    f.x += Math.sign(g.lure.x - f.x) * 95 * dt;
    f.depth += (g.lure.depth - f.depth) * Math.min(1, dt * 2.2);
    g.waitIn -= dt;
    if (g.waitIn <= 0) {
      g.state = 'bite';
      g.biteIn = BITE_WINDOW + g.levels.lure * 0.08;
      f.x = g.lure.x + f.dir * -16;
      emit(g, 'bite');
    }
    return;
  }

  if (g.state === 'bite') {
    g.biteIn -= dt;
    if (g.biteIn <= 0) {
      g.misses += 1;
      emit(g, 'splash');
      if (g.misses >= 3) { endCast(g, 'Three strikes missed — the glow drifts away.'); return; }
      say(g, `Too slow! It circles back… (${g.misses}/3 misses)`, 2.4);
      arriveAtDepth(g);
    }
    return;
  }

  if (g.state === 'reel') {
    const f = g.fish;
    const s = f.species.strength;
    g.surgeIn -= dt;
    if (g.surgeIn <= 0 && g.surge <= 0) {
      g.surge = 0.85;
      g.surgeIn = g.rng.range(2.1, 3.6);
      emit(g, 'surge');
      say(g, 'It surges — ease off the line!', 1.1);
    }
    if (g.surge > 0) g.surge -= dt;
    const surging = g.surge > 0;
    if (input.hold) {
      g.tension += (24 + s * 15 + (surging ? 34 : 0)) * dt;
      const inSafe = g.tension >= TENSION.safeLo && g.tension <= safeHi(g);
      g.lure.depth -= REEL_RATE * (inSafe ? 1.18 : 0.78) / (0.55 + s * 0.5) * dt;
    } else {
      g.tension -= 38 * dt;
      g.lure.depth += (surging ? 13 : 3.5) * s * dt;
    }
    g.tension = Math.max(0, g.tension);
    f.x = g.lure.x + Math.sin(g.time * 7) * 26;
    f.depth = g.lure.depth + 4;
    f.dir = Math.cos(g.time * 7) >= 0 ? 1 : -1;
    if (g.tension >= snapAt(g)) {
      emit(g, 'snap');
      endCast(g, `The line snapped! The ${f.species.name} keeps the deep.`);
      return;
    }
    if (g.lure.depth >= MAX_DEPTH - 2) {
      emit(g, 'snap');
      endCast(g, `It dragged the lure to the floor and vanished.`);
      return;
    }
    if (g.lure.depth <= 2) {
      g.lure.depth = 0;
      landFish(g);
    }
  }
}
