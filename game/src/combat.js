// Combat engine: energy, hand, piles, intents, statuses, powers, relics.
// Pure logic with a log + fx events; render.js draws it, main.js drives it,
// and the same code is exercised headlessly in Node tests.
import { CARDS, cardFx, needsTarget } from './data-cards.js';

export const STATUS_INFO = {
  ven: { label: 'Venom', color: '#1e9e4a', tip: 'Takes this much damage each turn, then -1.' },
  kind: { label: 'Kindled', color: '#e85d04', tip: 'Burns for this much each turn, then halves.' },
  frost: { label: 'Frostbit', color: '#1a86c9', tip: 'Attacks deal this much less per hit. -1 each turn.' },
  weak: { label: 'Weakened', color: '#7d5ba6', tip: 'Deals 25% less damage.' },
  exp: { label: 'Exposed', color: '#c9184a', tip: 'Takes 50% more damage.' },
  might: { label: 'Might', color: '#b34a12', tip: 'Attacks deal +this much per hit.' },
};

const has = (run, id) => run.relics.includes(id);

export function intentOf(foe) {
  const moves = foe.phase === 2 && foe.def.phase2 ? foe.def.phase2 : foe.def.moves;
  return moves[foe.moveIdx % moves.length];
}
export function intentText(foe) {
  const m = intentOf(foe);
  const dmg = Math.max(0, Math.floor((m.v + foe.might) * (foe.weak > 0 ? 0.75 : 1)) - foe.frost);
  if (m.k === 'atk') return { glyph: '⚔', text: m.h > 1 ? `${dmg}×${m.h}` : `${dmg}`, label: `Attack ${dmg}${m.h > 1 ? ' × ' + m.h : ''}` };
  if (m.k === 'atkguard') return { glyph: '⚔', text: `${dmg}+⛨${m.b}`, label: `Attack ${dmg}, gain ${m.b} Guard` };
  if (m.k === 'guard') return { glyph: '⛨', text: `${m.v}`, label: `Gain ${m.v} Guard` };
  if (m.k === 'might') return { glyph: '▲', text: `+${m.v}`, label: `Gain ${m.v} Might` };
  return { glyph: '✦', text: `${STATUS_INFO[m.what].label} ${m.v}`, label: `Inflict ${m.v} ${STATUS_INFO[m.what].label}` };
}

function log(c, msg) { c.log.push(msg); if (c.log.length > 7) c.log.shift(); }
function fx(c, side, idx, text, color) { c.fxEvents.push({ side, idx, text, color, t: 0 }); }

export function startCombat(run, foeDefs, kind, rng) {
  const c = {
    kind, turn: 1, energy: 3, maxEnergy: 3, playerBlock: 0, might: 0,
    weak: 0, ven: 0, kindled: 0, frost: 0, powers: {}, log: [], fxEvents: [],
    draw: [], hand: [], discard: [], exhaust: [], over: null, kills: 0,
    foes: foeDefs.map(def => {
      const hp = rng.int(def.hp[0], def.hp[1]);
      return { def, name: def.name, hp, maxhp: hp, block: 0, might: 0, ven: 0, kind: 0,
        frost: 0, weak: 0, exp: 0, moveIdx: rng.int(0, def.moves.length - 1), phase: 1 };
    }),
  };
  // Relic openers.
  if (has(run, 'guard-bell')) c.playerBlock += 10;
  if (has(run, 'war-drum')) c.might += 1;
  if (has(run, 'thorn-brooch')) c.powers.thorns = (c.powers.thorns || 0) + 2;
  if (has(run, 'sovereign-crown')) c.powers.mightTurn = (c.powers.mightTurn || 0) + 1;
  if (has(run, 'moon-shard')) c.maxEnergy += 1;
  c.energy = c.maxEnergy + (has(run, 'sun-shard') ? 1 : 0);
  for (const foe of c.foes) {
    if (has(run, 'ember-locket')) foe.kind += 3;
    if (has(run, 'venom-sac')) foe.ven += 4;
    if (has(run, 'frost-prism')) foe.frost += 2;
  }
  // Deck in, Firstlight cards guaranteed, then draw the opening hand.
  const deck = rng.shuffle(run.deck.map(d => ({ ...d })));
  const first = deck.filter(d => CARDS[d.id].kw.includes('firstlight'));
  c.draw = deck.filter(d => !CARDS[d.id].kw.includes('firstlight'));
  c.hand = first.slice(0, 10);
  drawCards(run, c, 5 + (has(run, 'brass-compass') ? 1 : 0) - c.hand.length, rng);
  log(c, kind === 'boss' ? `${c.foes[0].name} blocks the road!` : 'Foes approach — read their intents!');
  return c;
}

export function drawCards(run, c, n, rng) {
  for (let i = 0; i < n; i++) {
    if (c.draw.length === 0) {
      if (c.discard.length === 0) return;
      c.draw = rng.shuffle(c.discard); c.discard = [];
      log(c, 'Discard pile shuffled into the draw pile.');
    }
    const card = c.draw.pop();
    if (c.hand.length >= 10) { c.discard.push(card); log(c, 'Hand full — a card is discarded.'); }
    else c.hand.push(card);
  }
}

function damageFoe(run, c, foe, idx, raw, ignoreBlock = false) {
  if (foe.hp <= 0) return;
  let dmg = raw;
  if (!ignoreBlock && foe.block > 0) {
    const absorbed = Math.min(foe.block, dmg);
    foe.block -= absorbed; dmg -= absorbed;
    if (absorbed) fx(c, 'foe', idx, `⛨-${absorbed}`, '#1a86c9');
  }
  foe.hp -= dmg;
  if (dmg > 0) fx(c, 'foe', idx, `-${dmg}`, '#c9184a');
  if (foe.def.boss && foe.phase === 1 && foe.hp > 0 && foe.hp <= foe.maxhp / 2) {
    foe.phase = 2; foe.moveIdx = 0;
    log(c, `${foe.name} enters PHASE II!`);
    fx(c, 'foe', idx, 'PHASE II!', '#8e44ad');
  }
  if (foe.hp <= 0) { foe.hp = 0; c.kills++; log(c, `${foe.name} is defeated!`); fx(c, 'foe', idx, 'DEFEATED', '#1e7a46'); }
}

export function damagePlayer(run, c, raw) {
  let dmg = raw;
  if (c.playerBlock > 0) {
    const absorbed = Math.min(c.playerBlock, dmg);
    c.playerBlock -= absorbed; dmg -= absorbed;
    if (absorbed) fx(c, 'player', 0, `⛨-${absorbed}`, '#1a86c9');
  }
  if (dmg > 0) {
    run.hp -= dmg;
    fx(c, 'player', 0, `-${dmg}`, '#c9184a');
    if (run.hp <= 0) {
      if (has(run, 'phoenix-feather') && !run.phoenixUsed) {
        run.phoenixUsed = true;
        run.hp = Math.floor(run.maxhp / 2);
        log(c, 'The Phoenix Feather burns — you revive!');
        fx(c, 'player', 0, 'REVIVED!', '#e85d04');
      } else { run.hp = 0; c.over = 'lose'; }
    }
  }
}

function applyFx(run, c, fxv, targetIdx, rng, sourceName) {
  const alive = c.foes.map((f, i) => ({ f, i })).filter(x => x.f.hp > 0);
  const targets = fxv.all ? alive : (targetIdx != null && c.foes[targetIdx]?.hp > 0 ? [{ f: c.foes[targetIdx], i: targetIdx }] : []);
  if (fxv.d) {
    for (const { f, i } of targets) {
      for (let h = 0; h < (fxv.h || 1); h++) {
        if (f.hp <= 0) break;
        let dmg = fxv.d + c.might - c.frost;
        if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (f.exp > 0) dmg = Math.floor(dmg * 1.5);
        damageFoe(run, c, f, i, Math.max(0, dmg));
      }
    }
  }
  for (const { f } of targets) {
    if (fxv.ven) f.ven += fxv.ven;
    if (fxv.kind) f.kind += fxv.kind;
    if (fxv.frost) f.frost += fxv.frost;
    if (fxv.weak) f.weak += fxv.weak;
    if (fxv.exp) f.exp += fxv.exp;
  }
  if (fxv.b) { c.playerBlock += fxv.b; fx(c, 'player', 0, `⛨+${fxv.b}`, '#1a86c9'); }
  if (fxv.str) { c.might += fxv.str; fx(c, 'player', 0, `Might +${fxv.str}`, '#b34a12'); }
  if (fxv.heal) { run.hp = Math.min(run.maxhp, run.hp + fxv.heal); fx(c, 'player', 0, `+${fxv.heal} HP`, '#1e9e4a'); }
  if (fxv.e) c.energy += fxv.e;
  if (fxv.gold) run.gold += fxv.gold;
  if (fxv.pow) for (const [k, v] of Object.entries(fxv.pow)) c.powers[k] = (c.powers[k] || 0) + v;
  if (fxv.dr) drawCards(run, c, fxv.dr, rng);
  if (sourceName) log(c, sourceName);
  if (c.foes.every(f => f.hp <= 0) && !c.over) c.over = 'win';
}

export function playCard(run, c, handIdx, targetIdx, rng) {
  const inst = c.hand[handIdx];
  if (!inst || c.over) return { ok: false, msg: 'No card.' };
  const card = CARDS[inst.id];
  if (card.cost > c.energy) return { ok: false, msg: `Need ${card.cost} Energy — you have ${c.energy}.` };
  if (needsTarget(card, inst.up) && (targetIdx == null || c.foes[targetIdx]?.hp <= 0)) {
    return { ok: false, msg: 'Choose a target foe.' };
  }
  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  applyFx(run, c, cardFx(card, inst.up), targetIdx, rng, `You play ${card.name}${inst.up ? '+' : ''}.`);
  if (card.type === 'power' || card.kw.includes('vanish')) c.exhaust.push(inst);
  else c.discard.push(inst);
  return { ok: true };
}

export function usePotion(run, c, potion, rng) {
  applyFx(run, c, potion.fx, null, rng, `You drink ${potion.name}.`);
  return { ok: true };
}

export function endTurn(run, c, rng) {
  if (c.over) return;
  // Hand fate: Keepsake stays, Fleeting vanishes, the rest discard.
  const keep = [];
  for (const inst of c.hand) {
    const kw = CARDS[inst.id].kw;
    if (kw.includes('keepsake')) keep.push(inst);
    else if (kw.includes('fleeting')) c.exhaust.push(inst);
    else c.discard.push(inst);
  }
  c.hand = keep;
  // Foes burn and poison first, then act on their shown intent.
  c.foes.forEach((foe, i) => {
    if (foe.hp <= 0) return;
    if (foe.ven > 0) { damageFoe(run, c, foe, i, foe.ven, true); foe.ven -= 1; }
    if (foe.hp > 0 && foe.kind > 0) { damageFoe(run, c, foe, i, foe.kind, true); foe.kind = Math.floor(foe.kind / 2); }
  });
  if (c.foes.every(f => f.hp <= 0)) { c.over = 'win'; return; }
  c.foes.forEach((foe, i) => {
    if (foe.hp <= 0 || c.over) return;
    foe.block = 0;
    const m = intentOf(foe);
    const hit = () => {
      let dmg = m.v + foe.might - foe.frost;
      if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
      damagePlayer(run, c, Math.max(0, dmg));
      if (c.powers.thorns) damageFoe(run, c, foe, i, c.powers.thorns, true);
    };
    if (m.k === 'atk') { for (let h = 0; h < (m.h || 1); h++) hit(); log(c, `${foe.name} attacks.`); }
    else if (m.k === 'atkguard') { hit(); foe.block += m.b; log(c, `${foe.name} attacks and guards.`); }
    else if (m.k === 'guard') { foe.block += m.v; log(c, `${foe.name} gains ${m.v} Guard.`); }
    else if (m.k === 'might') { foe.might += m.v; log(c, `${foe.name} gains ${m.v} Might.`); }
    else if (m.k === 'hex') {
      if (m.what === 'weak') c.weak += m.v;
      if (m.what === 'ven') c.ven += m.v;
      if (m.what === 'kind') c.kindled += m.v;
      if (m.what === 'frost') c.frost += m.v;
      log(c, `${foe.name} inflicts ${m.v} ${STATUS_INFO[m.what].label}.`);
      fx(c, 'player', 0, `${STATUS_INFO[m.what].label} ${m.v}`, STATUS_INFO[m.what].color);
    }
    foe.moveIdx++;
    if (foe.weak > 0) foe.weak--;
    if (foe.exp > 0) foe.exp--;
    if (foe.frost > 0) foe.frost--;
  });
  if (c.over) return;
  if (c.foes.every(f => f.hp <= 0)) { c.over = 'win'; return; }
  // New player turn: statuses tick, Guard falls, powers pay out.
  c.turn++;
  if (c.ven > 0) { damagePlayer(run, c, c.ven); c.ven--; }
  if (c.kindled > 0 && !c.over) { damagePlayer(run, c, c.kindled); c.kindled = Math.floor(c.kindled / 2); }
  if (c.over) return;
  c.playerBlock = 0;
  if (c.weak > 0) c.weak--;
  if (c.frost > 0) c.frost--;
  const p = c.powers;
  if (p.regen) run.hp = Math.min(run.maxhp, run.hp + p.regen);
  if (p.blockTurn) c.playerBlock += p.blockTurn;
  if (p.mightTurn) c.might += p.mightTurn;
  c.foes.forEach(foe => {
    if (foe.hp <= 0) return;
    if (p.venomTurn) foe.ven += p.venomTurn;
    if (p.kindTurn) foe.kind += p.kindTurn;
  });
  c.energy = c.maxEnergy + (p.energyTurn || 0);
  drawCards(run, c, 5 + (p.drawTurn || 0), rng);
  log(c, `— Turn ${c.turn}: your move. —`);
}
