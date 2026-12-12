// Gloamdeck Atlas — a roguelike deckbuilder in three acts.
// You are a cartographer whose atlas fights back: climb a branching map of
// rooms, read every foe's intent, draft a 66-card pool into a deck, gather
// 18 relics, and beat the boss at the end of each act — or the run ends.
import { Rng, seedWord } from './rng.js';
import { CARDS, starterDeck, draftPool, needsTarget } from './data-cards.js';
import { ACTS, FOES, BOSSES, RELICS, POTIONS, EVENTS } from './data-world.js';
import { generateMap, reachable, NODE_INFO, ROWS } from './map.js';
import { startCombat, playCard, endTurn, usePotion, intentText, STATUS_INFO } from './combat.js';
import { W, H, INK, rr, text, wrap, panel, shadowPanel, button, background, drawCard, statusChips, hpBar, drawFoe, drawHero } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'title', overlay: null, mouse: { x: -99, y: -99 }, buttons: [],
  run: null, combat: null, selected: null, msg: '', msgT: 0, t: 0,
  draft: null, shop: null, event: null, restMode: null, treasure: null,
  relicChoice: null, afterDraft: 'map', floaters: [], cardRects: [], foeRects: [],
  deckScroll: 0, seedInput: '', victory: false, finalScore: 0, hoverTip: '',
};

function say(msg) {
  state.msg = msg; state.msgT = 3.2;
  if (state.combat && msg) { state.combat.log.push(msg); if (state.combat.log.length > 7) state.combat.log.shift(); }
}
const hasRelic = id => state.run.relics.includes(id);
const relicById = id => RELICS.find(r => r.id === id);

export function newRun(seedStr) {
  const rng = new Rng(seedStr);
  const run = {
    seed: seedStr, rng, hp: 75, maxhp: 75, gold: 99,
    deck: starterDeck(), relics: [], potions: [null, null, null],
    act: 0, map: generateMap(rng, 0), pos: null, floor: 0,
    kills: 0, elites: 0, bosses: 0, cardsDrafted: 0, phoenixUsed: false, removeCost: 75,
  };
  state.run = run; state.combat = null; state.selected = null; state.overlay = null;
  state.screen = 'map';
  say(`${ACTS[0].name}. Choose your first road.`);
  return run;
}

function score() {
  const r = state.run;
  return r.floor * 40 + r.kills * 25 + r.elites * 150 + r.bosses * 500
    + r.gold + r.deck.length * 10 + r.relics.length * 80 + r.hp * 2
    + (state.victory ? 2000 : 0);
}

function gainRelic(id) {
  const r = state.run;
  if (r.relics.includes(id)) { r.gold += 40; return `${relicById(id).name} again — sold for 40 gold.`; }
  r.relics.push(id);
  if (id === 'thick-atlas') { r.maxhp += 12; r.hp = Math.min(r.maxhp, r.hp + 12); }
  return `Relic gained: ${relicById(id).name}!`;
}
function randomRelic() {
  const pool = RELICS.filter(r => !state.run.relics.includes(r.id));
  return state.run.rng.pick(pool.length ? pool : RELICS).id;
}
function gainPotion() {
  const r = state.run;
  const slot = r.potions.indexOf(null);
  if (slot === -1) return 'Potion slots full — left behind.';
  const p = r.rng.pick(POTIONS);
  r.potions[slot] = p.id;
  return `Potion gained: ${p.name}.`;
}
function gainGold(base) {
  const amt = Math.round(base * (hasRelic('golden-quill') ? 1.25 : 1));
  state.run.gold += amt;
  return amt;
}

function foePack(kind) {
  const r = state.run, act = r.act;
  if (kind === 'boss') return [BOSSES[act]];
  const pool = FOES.filter(f => f.act === act && !f.elite);
  if (kind === 'elite') {
    const elite = FOES.find(f => f.act === act && f.elite);
    return act === 0 ? [elite] : [elite, r.rng.pick(pool)];
  }
  const n = r.floor < 2 ? r.rng.int(1, 2) : r.rng.int(1, 3);
  const pack = [];
  for (let i = 0; i < n; i++) pack.push(r.rng.pick(pool));
  return pack;
}

function enterNode(node) {
  const r = state.run;
  r.pos = { row: node.row, col: node.col };
  node.done = true;
  r.floor = r.act * ROWS + node.row + 1;
  state.selected = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    state.combat = startCombat(r, foePack(node.type), node.type, r.rng);
    state.screen = 'combat';
    if (node.type === 'boss') say(BOSSES[r.act].intro);
    else if (node.type === 'elite') say('An ELITE blocks the road — a relic is the prize.');
    sfx.attack();
  } else if (node.type === 'shop') { openShop(); state.screen = 'shop'; }
  else if (node.type === 'rest') { state.restMode = null; state.screen = 'rest'; }
  else if (node.type === 'event') {
    state.event = { def: r.rng.pick(EVENTS), result: null };
    state.screen = 'event';
  } else if (node.type === 'treasure') {
    state.treasure = { relic: randomRelic(), gold: r.rng.int(30, 70), claimed: false };
    state.screen = 'treasure';
  }
}

function combatWon() {
  const r = state.run, c = state.combat;
  r.kills += c.kills;
  if (hasRelic('iron-ration')) r.hp = Math.min(r.maxhp, r.hp + 4);
  const base = c.kind === 'boss' ? r.rng.int(90, 120) : c.kind === 'elite' ? r.rng.int(45, 65) : r.rng.int(18, 38);
  const gold = gainGold(base);
  sfx.win();
  let extra = '';
  if (c.kind === 'elite') { r.elites++; extra = ' ' + gainRelic(randomRelic()); }
  if (c.kind === 'boss') r.bosses++;
  const potionChance = (c.kind !== 'battle' && hasRelic('potion-belt')) ? 1 : c.kind === 'battle' ? 0.35 : 0.8;
  if (r.rng.chance(potionChance)) extra += ' ' + gainPotion();
  say(`Victory! +${gold} gold.${extra}`);
  state.combat = null;
  if (c.kind === 'boss') {
    // Boss reward: choose 1 of 3 relics, then draft, then next act / victory.
    const pool = r.rng.sample(RELICS.filter(x => !r.relics.includes(x.id)), 3);
    state.relicChoice = pool.length ? pool.map(x => x.id) : [randomRelic()];
    state.afterDraft = r.act >= 2 ? 'victory' : 'nextAct';
    state.screen = 'relicChoice';
  } else {
    openDraft('map');
  }
}

function openDraft(after) {
  const r = state.run;
  const n = hasRelic('lucky-coin') ? 4 : 3;
  const choices = [];
  while (choices.length < n) {
    const id = r.rng.pick(draftPool(r.rng.next()));
    if (!choices.includes(id)) choices.push(id);
  }
  state.draft = choices;
  state.afterDraft = after;
  state.screen = 'draft';
}

function finishDraft() {
  state.draft = null;
  const r = state.run;
  if (state.afterDraft === 'nextAct') {
    r.act++;
    r.map = generateMap(r.rng, r.act);
    r.pos = null;
    r.hp = Math.min(r.maxhp, r.hp + Math.floor(r.maxhp * 0.25));
    state.screen = 'map';
    say(`${ACTS[r.act].name}. You recover 25% HP. Choose a road.`);
  } else if (state.afterDraft === 'victory') {
    state.victory = true;
    state.finalScore = score();
    state.screen = 'over';
    sfx.win();
  } else {
    state.screen = 'map';
  }
}

function openShop() {
  const r = state.run;
  const discount = hasRelic('merchants-seal') ? 0.8 : 1;
  const price = base => Math.round(base * discount);
  const cards = [];
  while (cards.length < 5) {
    const id = r.rng.pick(draftPool(r.rng.next()));
    if (!cards.some(c => c.id === id)) {
      const rarity = CARDS[id].rarity;
      cards.push({ id, price: price(rarity === 'rare' ? r.rng.int(130, 170) : rarity === 'uncommon' ? r.rng.int(70, 95) : r.rng.int(40, 60)), sold: false });
    }
  }
  const relicPool = r.rng.sample(RELICS.filter(x => !r.relics.includes(x.id)), 2);
  state.shop = {
    cards,
    relics: relicPool.map(x => ({ id: x.id, price: price(r.rng.int(140, 190)), sold: false })),
    potions: r.rng.sample(POTIONS, 2).map(p => ({ id: p.id, price: price(r.rng.int(35, 55)), sold: false })),
  };
}

function applyEventChoice(choice) {
  const r = state.run, fx = choice.fx;
  let result = choice.result;
  if (fx.gamble) {
    if (r.gold < fx.gamble.stake) { say(`You need ${fx.gamble.stake} gold to bet.`); return; }
    r.gold -= fx.gamble.stake;
    if (r.rng.chance(0.5)) { r.gold += fx.gamble.win; result = `The fox lifts the cup — you win ${fx.gamble.win} gold!`; sfx.coin(); }
    else result = 'Empty cup. The fox bows and pockets your stake.';
  }
  if (fx.gold) {
    if (fx.gold < 0 && r.gold < -fx.gold) { say(`You need ${-fx.gold} gold for that.`); return; }
    r.gold += fx.gold; if (fx.gold > 0) sfx.coin();
  }
  if (fx.hp) r.hp += fx.hp;
  if (fx.heal) r.hp = Math.min(r.maxhp, r.hp + fx.heal);
  if (fx.maxhp) { r.maxhp += fx.maxhp; r.hp += fx.maxhp; }
  if (fx.remove && r.deck.length > 5) r.deck.splice(r.rng.int(0, r.deck.length - 1), 1);
  if (fx.upgrade) {
    const plain = r.deck.filter(d => !d.up);
    for (let i = 0; i < fx.upgrade && plain.length; i++) {
      const d = plain.splice(r.rng.int(0, plain.length - 1), 1)[0];
      d.up = true;
    }
  }
  if (fx.card) {
    const pool = fx.card === 'any'
      ? CARDS.map((c, i) => i)
      : CARDS.map((c, i) => ({ c, i })).filter(x => x.c.rarity === fx.card).map(x => x.i);
    const id = r.rng.pick(pool);
    r.deck.push({ id, up: false });
    result += ` (${CARDS[id].name} added to your deck.)`;
  }
  if (fx.relic) result += ' ' + gainRelic(randomRelic());
  if (fx.potion) result += ' ' + gainPotion();
  if (r.hp <= 0) {
    if (hasRelic('phoenix-feather') && !r.phoenixUsed) {
      r.phoenixUsed = true; r.hp = Math.floor(r.maxhp / 2);
      result += ' The Phoenix Feather saves you!';
    } else {
      r.hp = 0; state.victory = false; state.finalScore = score();
      state.event.result = result;
      setTimeout(() => { state.screen = 'over'; }, 900);
      return;
    }
  }
  state.event.result = result;
  sfx.draft();
}

function tryPlayCard(handIdx, targetIdx = null) {
  const c = state.combat;
  if (!c || c.over) return;
  const inst = c.hand[handIdx];
  if (!inst) return;
  const card = CARDS[inst.id];
  if (card.cost > c.energy) { say(`Need ${card.cost} Energy — you have ${c.energy}.`); return; }
  if (needsTarget(card, inst.up) && targetIdx == null) {
    state.selected = state.selected === handIdx ? null : handIdx;
    say(state.selected == null ? '' : `${card.name}: now click a foe (or press its number).`);
    sfx.click();
    return;
  }
  const res = playCard(state.run, c, handIdx, targetIdx, state.run.rng);
  if (res.ok) {
    state.selected = null;
    sfx[card.type === 'attack' ? 'attack' : 'card']();
    collectFx();
    checkCombatEnd();
  } else say(res.msg);
}

function collectFx() {
  const c = state.combat;
  if (!c) return;
  for (const e of c.fxEvents.splice(0)) {
    const pos = e.side === 'player' ? { x: 215, y: 300 } : (state.foeRects[e.idx] || { x: 900, y: 280 });
    state.floaters.push({ x: pos.x + (Math.random() * 50 - 25), y: pos.y - 90, text: e.text, color: e.color, t: 0 });
  }
}

function checkCombatEnd() {
  const c = state.combat;
  if (!c || !c.over) return;
  if (c.over === 'win') setTimeout(() => { if (state.combat === c) combatWon(); }, 850);
  else {
    sfx.lose();
    setTimeout(() => {
      state.victory = false; state.finalScore = score();
      state.combat = null; state.screen = 'over';
    }, 1000);
  }
}

function doEndTurn() {
  const c = state.combat;
  if (!c || c.over) return;
  state.selected = null;
  endTurn(state.run, c, state.run.rng);
  sfx.turn();
  collectFx();
  checkCombatEnd();
}

// ------------------------------------------------------------------ screens
function topBar() {
  const r = state.run;
  panel(ctx, 12, 10, W - 24, 54, 'rgba(255,251,233,0.96)');
  text(ctx, `♥ ${r.hp}/${r.maxhp}`, 30, 38, 21, '#c9184a', 'left', 900);
  text(ctx, `● ${r.gold} gold`, 175, 38, 19, '#9a7200', 'left', 800);
  text(ctx, `${ACTS[r.act].short} · Floor ${Math.max(1, r.floor)}`, 330, 38, 18, INK, 'left', 800);
  text(ctx, `Seed ${r.seed}`, 598, 38, 14.5, '#6b6486', 'left', 700);
  // Relic icons with hover names
  r.relics.slice(0, 9).forEach((id, i) => {
    const x = 838 + i * 34;
    ctx.beginPath(); ctx.arc(x, 37, 15, 0, 7);
    ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, relicById(id).motif, x, 38, 16, INK, 'center', 900);
    if (Math.abs(state.mouse.x - x) < 16 && Math.abs(state.mouse.y - 37) < 16) {
      state.hoverTip = `${relicById(id).name}: ${relicById(id).text}`;
    }
  });
  button(ctx, state, 1152, 18, 104, 38, `Deck ${r.deck.length}`, () => { state.overlay = 'deck'; state.deckScroll = 0; }, { size: 16 });
}

function msgBar(y = 678) {
  if (state.msgT > 0 && state.msg) {
    const w = Math.min(1100, 60 + state.msg.length * 9.2);
    panel(ctx, (W - w) / 2, y - 24, w, 44, '#241a3d', '#ffd166', 2.5);
    text(ctx, state.msg, W / 2, y - 1, 18, '#ffffff', 'center', 700);
  }
}

function screenTitle() {
  background(ctx, ACTS[2], state.t);
  // Hero and foes face off behind the title card fan.
  drawHero(ctx, 148, 420, 98, state.t);
  drawFoe(ctx, { def: BOSSES[2] }, 1132, 405, 98, state.t);
  drawFoe(ctx, { def: FOES[5] }, 1006, 478, 54, state.t + 2);
  shadowPanel(ctx, 290, 42, 700, 218, 'rgba(255,251,233,0.97)');
  text(ctx, 'GLOAMDECK ATLAS', W / 2, 102, 58, '#4b3a9e', 'center', 900);
  text(ctx, '3 Acts · 66 Cards · 18 Relics', W / 2, 152, 30, '#c9184a', 'center', 900);
  text(ctx, 'Branching Map & Intent-Reading Foes', W / 2, 192, 25, INK, 'center', 800);
  text(ctx, 'Draft a deck. Read every intent. Beat the boss of each act — or the run ends.', W / 2, 228, 17.5, '#55496e', 'center', 600);
  // Card fan
  const fan = [17, 40, 65, 23, 59];
  fan.forEach((id, i) => {
    drawCard(ctx, 282 + i * 132, 290 + Math.abs(i - 2) * 12, 146, 208, { id, up: i === 2 }, { angle: (i - 2) * 0.06 });
  });
  button(ctx, state, 470, 548, 340, 62, '▶  START A RUN', () => {
    newRun(state.seedInput || seedWord(new Rng((Date.now() % 100000) + '')));
    sfx.draft();
  }, { fill: '#2ecc71', hover: '#58e08f', size: 26 });
  button(ctx, state, 470, 622, 160, 46, 'How to play', () => { state.overlay = 'help'; }, { size: 17 });
  button(ctx, state, 650, 622, 160, 46, isMuted() ? 'Sound: OFF' : 'Sound: ON', () => toggleMute(), { size: 17 });
  text(ctx, state.seedInput ? `Seed: ${state.seedInput} (type to edit, Backspace clears)` : 'Type any seed, or just start — every run is reproducible.',
    W / 2, 692, 15, '#3a2f5e', 'center', 700);
}

function screenMap() {
  const r = state.run;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  text(ctx, ACTS[r.act].name, 40, 98, 27, INK, 'left', 900);
  text(ctx, 'Choose a highlighted room. Paths only climb — plan for the boss at the top.',
    40, 128, 17, '#55496e', 'left', 600);
  const reach = reachable(r.map, r.pos);
  const isReach = n => reach.some(x => x.row === n.row && x.col === n.col);
  const nodeXY = n => ({ x: 230 + n.x * 740, y: 648 - n.row * 31.5 });
  // Paths
  for (const row of r.map.rows) for (const n of row) {
    const a = nodeXY(n);
    for (const col of n.next) {
      const b = nodeXY(r.map.rows[n.row + 1][col]);
      const active = r.pos && r.pos.row === n.row && r.pos.col === n.col;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineWidth = active ? 5 : 3;
      ctx.strokeStyle = active ? '#ffd166' : 'rgba(36,26,61,0.4)';
      ctx.setLineDash(active ? [] : [7, 7]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const row of r.map.rows) for (const n of row) {
    const { x, y } = nodeXY(n);
    const info = NODE_INFO[n.type];
    const here = r.pos && r.pos.row === n.row && r.pos.col === n.col;
    const can = isReach(n);
    const rad = n.type === 'boss' ? 25 : 17;
    if (can) {
      ctx.beginPath(); ctx.arc(x, y, rad + 7 + Math.sin(state.t * 5) * 2.5, 0, 7);
      ctx.fillStyle = 'rgba(255,209,102,0.75)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7);
    ctx.fillStyle = n.done && !here ? '#b8b2cc' : info.color; ctx.fill();
    ctx.lineWidth = here ? 5 : 3; ctx.strokeStyle = here ? '#ffd166' : INK; ctx.stroke();
    text(ctx, info.glyph, x, y + 1, n.type === 'boss' ? 24 : 17, '#ffffff', 'center', 900);
    if (can || n.type === 'boss') text(ctx, info.label, x, y - rad - 13, 14.5, INK, 'center', 800);
    if (can) state.buttons.push({ x: x - 26, y: y - 26, w: 52, h: 52, action: () => enterNode(n) });
  }
  if (!r.pos) text(ctx, '▼ START — pick a Battle room ▼', W / 2, 682, 18, INK, 'center', 900);
  // Legend
  shadowPanel(ctx, 1010, 150, 232, 300);
  text(ctx, 'MAP LEGEND', 1126, 178, 18, INK, 'center', 900);
  Object.entries(NODE_INFO).forEach(([k, v], i) => {
    const y = 212 + i * 34;
    ctx.beginPath(); ctx.arc(1046, y, 14, 0, 7); ctx.fillStyle = v.color; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, v.glyph, 1046, y + 1, 14, '#fff', 'center', 900);
    text(ctx, v.label + (k === 'elite' ? ' → relic' : k === 'boss' ? ' → next act' : ''), 1072, y, 16.5, INK, 'left', 700);
  });
  drawHero(ctx, 105, 560, 58, state.t);
  msgBar(700);
}

function foePositions(c) {
  const n = c.foes.length;
  if (n === 1) return [{ x: 930, y: 318, s: c.foes[0].def.boss ? 112 : 92 }];
  if (n === 2) return [{ x: 810, y: 306, s: 80 }, { x: 1070, y: 306, s: 80 }];
  return [{ x: 725, y: 318, s: 66 }, { x: 955, y: 292, s: 72 }, { x: 1155, y: 318, s: 66 }];
}

function screenCombat() {
  const r = state.run, c = state.combat;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  const positions = foePositions(c);
  state.foeRects = positions;
  // Hero side
  drawHero(ctx, 178, 378, 88, state.t);
  text(ctx, 'You — the Cartographer', 178, 500, 16.5, INK, 'center', 800);
  hpBar(ctx, 68, 516, 220, r.hp, r.maxhp, c.playerBlock);
  statusChips(ctx, [['might', c.might], ['weak', c.weak], ['ven', c.ven], ['kind', c.kindled], ['frost', c.frost]], 178, 548);
  if (c.playerBlock > 0) {
    rr(ctx, 158, 234, 104, 28, 14); ctx.fillStyle = '#1a86c9'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, `⛨ Guard ${c.playerBlock}`, 210, 249, 15, '#ffffff', 'center', 800);
  }
  const powText = Object.entries(c.powers).filter(([, v]) => v > 0)
    .map(([k, v]) => `${k.replace('Turn', '/turn')} ${v}`).join(' · ');
  if (powText) text(ctx, 'Powers: ' + powText, 178, 592, 14, '#8e44ad', 'center', 700);
  // Potions (click to drink)
  r.potions.forEach((pid, i) => {
    const x = 56 + i * 78, y = 630;
    rr(ctx, x, y, 72, 52, 12);
    ctx.fillStyle = pid ? '#ffffff' : 'rgba(255,255,255,0.45)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    if (pid) {
      const p = POTIONS.find(x2 => x2.id === pid);
      ctx.beginPath(); ctx.arc(x + 36, y + 20, 13, 0, 7);
      ctx.fillStyle = `hsl(${p.hue} 80% 55%)`; ctx.fill(); ctx.stroke();
      text(ctx, p.name.split(' ')[0], x + 36, y + 42, 11.5, INK, 'center', 800);
      if (state.mouse.x >= x && state.mouse.x <= x + 72 && state.mouse.y >= y && state.mouse.y <= y + 52) {
        state.hoverTip = `${p.name}: ${p.text} (click to drink)`;
      }
      state.buttons.push({ x, y, w: 72, h: 52, action: () => {
        r.potions[i] = null; usePotion(r, c, p, r.rng); sfx.heal(); collectFx(); checkCombatEnd();
      } });
    } else text(ctx, 'potion', x + 36, y + 27, 12, '#8a84a6', 'center', 700);
  });
  // Foes with intent badges
  c.foes.forEach((foe, i) => {
    const p = positions[i];
    if (foe.hp <= 0) {
      text(ctx, '✕ defeated', p.x, p.y, 20, '#6b6486', 'center', 800);
      return;
    }
    const targetable = state.selected != null;
    if (targetable) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s + 26 + Math.sin(state.t * 6) * 4, 0, 7);
      ctx.fillStyle = 'rgba(255,209,102,0.55)'; ctx.fill();
    }
    drawFoe(ctx, foe, p.x, p.y, p.s, state.t + i * 1.7);
    const intent = intentText(foe);
    // Intent badge: the heart of the game — always visible, always honest.
    const bw = Math.max(120, intent.text.length * 13 + 44);
    shadowPanel(ctx, p.x - bw / 2, p.y - p.s - 92, bw, 46, '#fff3d6');
    text(ctx, `${intent.glyph} ${intent.text}`, p.x, p.y - p.s - 68, 23, '#c9184a', 'center', 900);
    text(ctx, foe.name + (foe.def.boss ? ` · Phase ${foe.phase}` : foe.def.elite ? ' · ELITE' : ''),
      p.x, p.y + p.s + 26, 18, INK, 'center', 900);
    hpBar(ctx, p.x - 95, p.y + p.s + 42, 190, foe.hp, foe.maxhp, foe.block);
    statusChips(ctx, [['might', foe.might], ['ven', foe.ven], ['kind', foe.kind], ['frost', foe.frost], ['weak', foe.weak], ['exp', foe.exp]],
      p.x, p.y + p.s + 72);
    if (state.mouse.x > p.x - p.s && state.mouse.x < p.x + p.s && state.mouse.y > p.y - p.s - 40 && state.mouse.y < p.y + p.s + 40) {
      state.hoverTip = `${foe.name} intends: ${intent.label}. Click to target with the selected card.`;
    }
    state.buttons.push({ x: p.x - p.s - 10, y: p.y - p.s - 50, w: p.s * 2 + 20, h: p.s * 2 + 90,
      action: () => { if (state.selected != null) tryPlayCard(state.selected, i); } });
  });
  // Combat log (also carries say() messages during combat)
  shadowPanel(ctx, 322, 84, 386, 112, 'rgba(255,251,233,0.94)');
  text(ctx, `Turn ${c.turn} · ${c.kind.toUpperCase()}`, 342, 105, 16, '#8e44ad', 'left', 900);
  c.log.slice(-4).forEach((line, i) =>
    text(ctx, line.length > 46 ? line.slice(0, 46) + '…' : line, 342, 130 + i * 18, 14.5, '#3a2f5e', 'left', 600));
  // Piles + energy: top-left, always clear of the hand.
  const pile = (x, label, n, color) => {
    rr(ctx, x, 84, 92, 66, 10); ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, label, x + 46, 104, 14.5, '#fff', 'center', 900);
    text(ctx, String(n), x + 46, 130, 24, '#fff', 'center', 900);
  };
  pile(24, 'DRAW PILE', c.draw.length, '#1a86c9');
  pile(126, 'DISCARD', c.discard.length, '#7d5ba6');
  if (c.exhaust.length) text(ctx, `Vanished: ${c.exhaust.length}`, 70, 168, 14, '#55496e', 'left', 700);
  for (let i = 0; i < Math.max(c.maxEnergy, c.energy); i++) {
    ctx.beginPath(); ctx.arc(48 + i * 46, 212, 20, 0, 7);
    ctx.fillStyle = i < c.energy ? '#ffd166' : '#d8d2e8'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, '◆', 48 + i * 46, 213, 18, i < c.energy ? '#b34a12' : '#8a84a6', 'center', 900);
  }
  text(ctx, `ENERGY ${c.energy}/${c.maxEnergy}`, 28, 248, 17, INK, 'left', 900);
  button(ctx, state, 1158, 540, 112, 140, 'END TURN', doEndTurn, { fill: '#e05252', hover: '#ff7b7b', color: '#ffffff', size: 17 });
  text(ctx, 'press E', 1214, 694, 14, '#55496e', 'center', 700);
  // Hand
  const hand = c.hand, cw = 150, ch = 214;
  const spacing = hand.length > 7 ? 112 : hand.length > 5 ? 134 : cw - 4;
  const totalW = hand.length ? (hand.length - 1) * spacing + cw : 0;
  const startX = Math.max(296, W / 2 - totalW / 2 + 72);
  state.cardRects = [];
  hand.forEach((inst, i) => {
    const x = startX + i * spacing;
    const hover = state.mouse.x >= x && state.mouse.x <= x + cw && state.mouse.y >= 500 && state.mouse.y <= 716;
    const y = 716 - ch + (hover ? -34 : 0) + (state.selected === i ? -26 : 0);
    state.cardRects.push({ x, y: 716 - ch, w: cw, h: ch, i });
    drawCard(ctx, x, y, cw, ch, inst, {
      selected: state.selected === i,
      unaffordable: CARDS[inst.id].cost > c.energy,
      keyLabel: String(i + 1),
      angle: (i - (hand.length - 1) / 2) * 0.022,
    });
  });
  if (!hand.length) text(ctx, 'No cards in hand — end your turn (E).', W / 2 + 60, 620, 19, INK, 'center', 800);
}

function screenDraft() {
  const r = state.run;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  shadowPanel(ctx, 240, 86, 800, 92);
  text(ctx, 'CHOOSE A CARD FOR YOUR DECK', W / 2, 122, 31, '#4b3a9e', 'center', 900);
  text(ctx, `Deck: ${r.deck.length} cards · Drafted this run: ${r.cardsDrafted} · Click a card, or skip for 15 gold.`,
    W / 2, 156, 17, '#55496e', 'center', 600);
  const n = state.draft.length, cw = 196, ch = 278;
  const startX = W / 2 - (n * cw + (n - 1) * 34) / 2;
  state.draft.forEach((id, i) => {
    const x = startX + i * (cw + 34);
    const hover = state.mouse.x >= x && state.mouse.x <= x + cw && state.mouse.y >= 216 && state.mouse.y <= 216 + ch;
    drawCard(ctx, x, 216 - (hover ? 14 : 0), cw, ch, { id, up: false }, { keyLabel: String(i + 1) });
    state.buttons.push({ x, y: 200, w: cw, h: ch + 30, action: () => {
      r.deck.push({ id, up: false }); r.cardsDrafted++;
      say(`${CARDS[id].name} added to your deck (${r.deck.length} cards).`);
      sfx.draft(); finishDraft();
    } });
  });
  button(ctx, state, 520, 540, 240, 54, 'Skip · +15 gold', () => {
    gainGold(15); sfx.coin(); say('Skipped the draft. +15 gold.'); finishDraft();
  }, { size: 19 });
  msgBar(660);
}

function screenRelicChoice() {
  const r = state.run;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  shadowPanel(ctx, 190, 86, 900, 100);
  text(ctx, `BOSS DEFEATED — CHOOSE A RELIC`, W / 2, 124, 33, '#b34a12', 'center', 900);
  text(ctx, state.afterDraft === 'victory' ? 'The atlas is complete. One last prize.' : 'Then draft a card and climb to the next act.',
    W / 2, 160, 18, '#55496e', 'center', 600);
  state.relicChoice.forEach((id, i) => {
    const x = 250 + i * 280, y = 240;
    const relic = relicById(id);
    const hover = state.mouse.x >= x && state.mouse.x <= x + 240 && state.mouse.y >= y && state.mouse.y <= y + 250;
    shadowPanel(ctx, x, y - (hover ? 10 : 0), 240, 250, hover ? '#fff3d6' : '#fffbe9');
    ctx.beginPath(); ctx.arc(x + 120, y + 66 - (hover ? 10 : 0), 42, 0, 7);
    ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, relic.motif, x + 120, y + 68 - (hover ? 10 : 0), 44, INK, 'center', 900);
    text(ctx, relic.name, x + 120, y + 140 - (hover ? 10 : 0), 21, INK, 'center', 900);
    wrap(ctx, relic.text, 16.5, 205).forEach((line, j) =>
      text(ctx, line, x + 120, y + 172 + j * 21 - (hover ? 10 : 0), 16.5, '#55496e', 'center', 600));
    state.buttons.push({ x, y, w: 240, h: 250, action: () => {
      say(gainRelic(id)); sfx.draft(); state.relicChoice = null; openDraft(state.afterDraft);
    } });
  });
  msgBar(600);
}

function screenShop() {
  const r = state.run, shop = state.shop;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  shadowPanel(ctx, 300, 78, 680, 84);
  text(ctx, 'THE ATLAS SHOP', W / 2, 110, 32, '#9a7200', 'center', 900);
  text(ctx, `You have ${r.gold} gold. Cards, relics, potions — and card removal.`, W / 2, 144, 17, '#55496e', 'center', 600);
  shop.cards.forEach((item, i) => {
    const x = 92 + i * 222, y = 188;
    if (item.sold) {
      panel(ctx, x, y, 196, 278, 'rgba(255,255,255,0.55)');
      text(ctx, 'SOLD', x + 98, y + 139, 26, '#8a84a6', 'center', 900);
    } else {
      drawCard(ctx, x, y, 196, 278, { id: item.id, up: false }, { unaffordable: r.gold < item.price });
      button(ctx, state, x + 28, y + 288, 140, 42, `Buy · ${item.price}g`, () => {
        if (r.gold < item.price) { say('Not enough gold.'); return; }
        r.gold -= item.price; item.sold = true; r.deck.push({ id: item.id, up: false }); r.cardsDrafted++;
        sfx.coin(); say(`${CARDS[item.id].name} added to your deck.`);
      }, { size: 17, disabled: r.gold < item.price });
    }
  });
  // Relics, potions, removal row
  let bx = 92;
  const buyBox = (title, sub, price, sold, action) => {
    shadowPanel(ctx, bx, 548, 210, 104, sold ? 'rgba(255,255,255,0.55)' : '#fffbe9');
    text(ctx, sold ? 'SOLD' : title, bx + 105, 576, 17.5, INK, 'center', 900);
    wrap(ctx, sub, 13.5, 190).slice(0, 2).forEach((line, j) =>
      text(ctx, line, bx + 105, 600 + j * 17, 13.5, '#55496e', 'center', 600));
    if (!sold) state.buttons.push({ x: bx, y: 548, w: 210, h: 104, action });
    if (!sold) text(ctx, `${price} gold`, bx + 105, 640, 15, '#9a7200', 'center', 900);
    bx += 228;
  };
  shop.relics.forEach(item => {
    const relic = relicById(item.id);
    buyBox(`★ ${relic.name}`, relic.text, item.price, item.sold, () => {
      if (r.gold < item.price) { say('Not enough gold.'); return; }
      r.gold -= item.price; item.sold = true; sfx.coin(); say(gainRelic(item.id));
    });
  });
  shop.potions.forEach(item => {
    const p = POTIONS.find(x => x.id === item.id);
    buyBox(`♥ ${p.name}`, p.text, item.price, item.sold, () => {
      if (r.gold < item.price) { say('Not enough gold.'); return; }
      if (!r.potions.includes(null)) { say('Potion slots full (3).'); return; }
      r.gold -= item.price; item.sold = true; sfx.coin(); say(gainPotionFixed(item.id));
    });
  });
  buyBox('✕ Remove a card', `Thin your deck. Next removal costs more.`, r.removeCost, false, () => {
    if (r.gold < r.removeCost) { say('Not enough gold.'); return; }
    if (r.deck.length <= 5) { say('Your deck is already lean (5).'); return; }
    state.overlay = 'remove';
  });
  button(ctx, state, 1052, 78, 180, 50, 'Leave shop →', () => { state.shop = null; state.screen = 'map'; }, { fill: '#2ecc71', size: 18 });
  msgBar(700);
}
function gainPotionFixed(id) {
  const slot = state.run.potions.indexOf(null);
  state.run.potions[slot] = id;
  return `${POTIONS.find(p => p.id === id).name} in your belt.`;
}

function screenRest() {
  const r = state.run;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  drawHero(ctx, 300, 430, 90, state.t);
  shadowPanel(ctx, 330, 110, 620, 110);
  text(ctx, 'REST SITE', W / 2, 148, 36, '#1e7a46', 'center', 900);
  text(ctx, 'A quiet margin of the map. Heal, or sharpen one card forever.', W / 2, 190, 18, '#55496e', 'center', 600);
  if (!state.restMode) {
    const healAmt = Math.floor(r.maxhp * (hasRelic('camp-kettle') ? 0.45 : 0.3));
    button(ctx, state, 400, 280, 480, 74, `✚  Rest — heal ${healAmt} HP (${r.hp}/${r.maxhp})`, () => {
      r.hp = Math.min(r.maxhp, r.hp + healAmt); sfx.heal();
      say(`You rest and heal ${healAmt} HP.`); state.screen = 'map';
    }, { fill: '#b8f0c9', size: 21 });
    button(ctx, state, 400, 380, 480, 74, '▲  Upgrade a card (permanent +)', () => { state.restMode = 'upgrade'; }, { fill: '#ffe3a3', size: 21 });
    button(ctx, state, 520, 490, 240, 50, 'Leave →', () => { state.screen = 'map'; }, { size: 18 });
  } else {
    text(ctx, 'Click a card to upgrade it:', W / 2, 252, 20, INK, 'center', 800);
    cardGrid(r.deck.map((d, i) => ({ d, i })).filter(x => !x.d.up), 292, inst => {
      inst.d.up = true; sfx.draft();
      say(`${CARDS[inst.d.id].name}+ — upgraded for the rest of the run.`);
      state.restMode = null; state.screen = 'map';
    });
  }
  msgBar(690);
}

// Scrollable-ish grid of small cards (deck view, upgrade, removal).
function cardGrid(items, y0, onPick) {
  const cw = 132, ch = 188, per = 8;
  const shown = items.slice(state.deckScroll * per, state.deckScroll * per + per * 2);
  shown.forEach((item, j) => {
    const x = 92 + (j % per) * (cw + 18), y = y0 + Math.floor(j / per) * (ch + 16);
    drawCard(ctx, x, y, cw, ch, item.d, {});
    if (onPick) state.buttons.push({ x, y, w: cw, h: ch, action: () => onPick(item) });
  });
  if (items.length > per * 2) {
    button(ctx, state, 520, y0 + 2 * ch + 36, 110, 40, '◀ Prev', () => {
      state.deckScroll = Math.max(0, state.deckScroll - 1);
    }, { size: 16 });
    button(ctx, state, 650, y0 + 2 * ch + 36, 110, 40, 'Next ▶', () => {
      state.deckScroll = Math.min(Math.ceil(items.length / per) - 2, state.deckScroll + 1);
    }, { size: 16 });
  }
}

function screenEvent() {
  const r = state.run, ev = state.event;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  shadowPanel(ctx, 290, 120, 700, 300);
  text(ctx, ev.def.motif, W / 2, 185, 54, '#e67e22', 'center', 900);
  text(ctx, ev.def.name, W / 2, 248, 34, INK, 'center', 900);
  wrap(ctx, ev.def.text, 19, 620).forEach((line, i) =>
    text(ctx, line, W / 2, 296 + i * 26, 19, '#55496e', 'center', 600));
  if (ev.result) {
    wrap(ctx, ev.result, 19, 640).forEach((line, i) =>
      text(ctx, line, W / 2, 462 + i * 26, 19, '#1e7a46', 'center', 800));
    button(ctx, state, 520, 560, 240, 56, 'Continue →', () => { state.event = null; state.screen = 'map'; },
      { fill: '#2ecc71', size: 20 });
  } else {
    ev.def.choices.forEach((choice, i) => {
      button(ctx, state, 390, 452 + i * 68, 500, 56, choice.label, () => applyEventChoice(choice), { size: 19 });
    });
  }
  msgBar(700);
}

function screenTreasure() {
  const r = state.run, tr = state.treasure;
  background(ctx, ACTS[r.act], state.t);
  topBar();
  // Chest
  const cx = W / 2, cy = 360;
  rr(ctx, cx - 150, cy - 60, 300, 170, 18); ctx.fillStyle = '#a05a2c'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  rr(ctx, cx - 150, cy - 130, 300, 84, 40); ctx.fillStyle = '#c47a3a'; ctx.fill(); ctx.stroke();
  rr(ctx, cx - 26, cy - 52, 52, 66, 10); ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.stroke();
  text(ctx, '★', cx, cy - 18, 34, '#9a7200', 'center', 900);
  shadowPanel(ctx, 340, 96, 600, 96);
  text(ctx, 'TREASURE ROOM', W / 2, 132, 34, '#c0392b', 'center', 900);
  const relic = relicById(tr.relic);
  text(ctx, `Inside: ${relic.name} and ${tr.gold} gold.`, W / 2, 168, 18, '#55496e', 'center', 600);
  shadowPanel(ctx, 440, 492, 400, 76);
  text(ctx, `★ ${relic.name}`, W / 2, 516, 20, INK, 'center', 900);
  text(ctx, relic.text, W / 2, 544, 15.5, '#55496e', 'center', 600);
  button(ctx, state, 500, 592, 280, 56, 'Claim treasure', () => {
    const g = gainGold(tr.gold);
    say(`${gainRelic(tr.relic)} +${g} gold.`);
    sfx.coin(); state.treasure = null; state.screen = 'map';
  }, { fill: '#ffd166', size: 20 });
  msgBar(700);
}

function screenOver() {
  const r = state.run;
  background(ctx, ACTS[state.victory ? 2 : r.act], state.t);
  shadowPanel(ctx, 290, 70, 700, 470);
  text(ctx, state.victory ? '★ ATLAS COMPLETE ★' : 'THE RUN ENDS', W / 2, 140, 46,
    state.victory ? '#1e7a46' : '#c9184a', 'center', 900);
  text(ctx, state.victory
    ? 'All three bosses beaten. Every road in the atlas is yours.'
    : `You fell in ${ACTS[r.act].short}, floor ${r.floor}. The atlas keeps your page.`,
    W / 2, 192, 18.5, '#55496e', 'center', 600);
  const rows = [
    ['Final score', state.finalScore], ['Seed', r.seed],
    ['Floors climbed', r.floor], ['Foes defeated', r.kills],
    ['Elites beaten', r.elites], ['Bosses beaten', `${r.bosses} / 3`],
    ['Deck size', r.deck.length], ['Relics held', r.relics.length],
    ['Gold', r.gold], ['HP left', `${r.hp}/${r.maxhp}`],
  ];
  rows.forEach(([k, v], i) => {
    const x = i % 2 === 0 ? 400 : 700, y = 248 + Math.floor(i / 2) * 52;
    text(ctx, k, x, y, 17, '#55496e', 'left', 600);
    text(ctx, String(v), x + 190, y, 19, INK, 'right', 900);
  });
  if (state.victory) drawHero(ctx, W / 2, 612, 52, state.t);
  button(ctx, state, 440, 566, 400, 60, '↻  NEW RUN (new seed)', () => {
    newRun(seedWord(new Rng((Date.now() % 100000) + 'x'))); sfx.draft();
  }, { fill: '#2ecc71', size: 22 });
  button(ctx, state, 540, 640, 200, 44, 'Title screen', () => { state.screen = 'title'; }, { size: 16 });
}

// ----------------------------------------------------------------- overlays
function overlayShade() { ctx.fillStyle = 'rgba(36,26,61,0.55)'; ctx.fillRect(0, 0, W, H); }

function drawOverlay() {
  if (!state.overlay) return;
  overlayShade();
  if (state.overlay === 'help') {
    shadowPanel(ctx, 240, 56, 800, 608);
    text(ctx, 'HOW TO PLAY', W / 2, 102, 34, '#4b3a9e', 'center', 900);
    const lines = [
      ['Goal', 'Climb 3 acts of branching maps. Beat each act boss. If your HP hits 0, the run ends.'],
      ['Map', 'Click a glowing room: Battle, Elite (relic!), Event, Rest, Shop, Treasure, Boss.'],
      ['Combat', 'You have 3 Energy and draw 5 cards each turn. Click a card, then click its target foe.'],
      ['Intents', 'The badge over each foe shows its NEXT move and value. Block big hits with Guard cards.'],
      ['Statuses', 'Venom ticks down, Kindled burns then halves, Frostbit weakens attacks,'],
      ['', 'Weakened deals -25%, Exposed takes +50%, Might adds damage per hit.'],
      ['Keywords', 'Vanish: leaves combat. Fleeting: vanishes if held. Keepsake: stays in hand.'],
      ['', 'Firstlight: always in your opening hand. Powers last the whole combat.'],
      ['Grow', 'Draft 1 of 3 cards after battles, buy in shops, upgrade at rest sites, collect 18 relics.'],
      ['Keys', '1-9 play/select card · E end turn · M map · D deck · P/Esc pause · ? help'],
    ];
    lines.forEach(([k, v], i) => {
      text(ctx, k, 300, 152 + i * 40, 17.5, '#c9184a', 'left', 900);
      text(ctx, v, 430, 152 + i * 40, 16.5, INK, 'left', 600);
    });
    button(ctx, state, 520, 582, 240, 52, 'Close (Esc)', () => { state.overlay = null; }, { fill: '#2ecc71', size: 19 });
  } else if (state.overlay === 'pause') {
    shadowPanel(ctx, 440, 180, 400, 340);
    text(ctx, 'PAUSED', W / 2, 240, 38, INK, 'center', 900);
    button(ctx, state, 520, 292, 240, 54, 'Resume', () => { state.overlay = null; }, { fill: '#2ecc71', size: 20 });
    button(ctx, state, 520, 362, 240, 54, isMuted() ? 'Sound: OFF' : 'Sound: ON', () => toggleMute(), { size: 18 });
    button(ctx, state, 520, 432, 240, 54, 'Abandon run', () => {
      state.overlay = null; state.victory = false;
      state.finalScore = state.run ? score() : 0; state.screen = 'over';
    }, { fill: '#ffb3b3', size: 18 });
  } else if (state.overlay === 'deck' || state.overlay === 'remove') {
    const r = state.run;
    shadowPanel(ctx, 52, 40, W - 104, 640);
    text(ctx, state.overlay === 'remove' ? `REMOVE A CARD (${r.removeCost} gold)` : `YOUR DECK — ${r.deck.length} cards`,
      W / 2, 82, 28, '#4b3a9e', 'center', 900);
    const counts = {};
    for (const d of r.deck) counts[CARDS[d.id].type] = (counts[CARDS[d.id].type] || 0) + 1;
    text(ctx, `Attacks ${counts.attack || 0} · Skills ${counts.skill || 0} · Powers ${counts.power || 0} · Upgraded ${r.deck.filter(d => d.up).length}`,
      W / 2, 116, 16.5, '#55496e', 'center', 700);
    cardGrid(r.deck.map((d, i) => ({ d, i })), 140, state.overlay === 'remove' ? item => {
      r.gold -= r.removeCost; r.removeCost += 25;
      const [gone] = r.deck.splice(item.i, 1);
      say(`${CARDS[gone.id].name} removed from your deck.`);
      sfx.coin(); state.overlay = null;
    } : null);
    button(ctx, state, 1060, 56, 130, 44, 'Close', () => { state.overlay = null; }, { size: 17 });
  }
}

// -------------------------------------------------------------------- input
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * W / rect.width, y: (e.clientY - rect.top) * H / rect.height };
}
canvas.addEventListener('mousemove', e => { state.mouse = toGame(e); });
canvas.addEventListener('click', e => {
  const p = toGame(e);
  // Hand cards first (they overlap the foe buttons' lower edge).
  if (state.screen === 'combat' && !state.overlay) {
    for (let i = state.cardRects.length - 1; i >= 0; i--) {
      const r = state.cardRects[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 40 && p.y <= r.y + r.h) {
        tryPlayCard(r.i);
        return;
      }
    }
  }
  for (let i = state.buttons.length - 1; i >= 0; i--) {
    const b = state.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
});
window.addEventListener('keydown', e => {
  const key = e.key;
  if (state.screen === 'title' && !state.overlay) {
    if (key === 'Backspace') state.seedInput = state.seedInput.slice(0, -1);
    else if (key === 'Enter') newRun(state.seedInput || seedWord(new Rng((Date.now() % 100000) + '')));
    else if (/^[a-zA-Z0-9-]$/.test(key) && state.seedInput.length < 18) state.seedInput += key.toUpperCase();
    return;
  }
  if (key === 'Escape' || key.toLowerCase() === 'p') {
    state.overlay = state.overlay ? null : 'pause';
    return;
  }
  if (key === '?') { state.overlay = state.overlay === 'help' ? null : 'help'; return; }
  if (state.overlay) return;
  const k = key.toLowerCase();
  if (k === 'd' && state.run) { state.overlay = 'deck'; state.deckScroll = 0; return; }
  if (k === 'm' && state.run && state.screen !== 'combat') { state.screen = 'map'; return; }
  if (state.screen === 'combat') {
    if (k === 'e') doEndTurn();
    else if (/^[1-9]$/.test(key)) {
      const idx = Number(key) - 1;
      if (state.selected != null && state.combat.foes[idx]?.hp > 0) tryPlayCard(state.selected, idx);
      else tryPlayCard(idx);
    }
  } else if (state.screen === 'draft' && /^[1-9]$/.test(key)) {
    const b = state.buttons[Number(key) - 1];
    if (b) b.action();
  }
});

// --------------------------------------------------------------------- loop
const SCREENS = {
  title: screenTitle, map: screenMap, combat: screenCombat, draft: screenDraft,
  shop: screenShop, rest: screenRest, event: screenEvent, treasure: screenTreasure,
  relicChoice: screenRelicChoice, over: screenOver,
};
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.t += dt;
  if (state.msgT > 0) state.msgT -= dt;
  state.buttons = [];
  state.hoverTip = '';
  (SCREENS[state.screen] || screenTitle)();
  drawOverlay();
  if (state.hoverTip && !state.overlay) {
    const w = Math.min(900, 50 + state.hoverTip.length * 8.4);
    panel(ctx, (W - w) / 2, 70, w, 40, '#ffffff');
    text(ctx, state.hoverTip, W / 2, 91, 16.5, INK, 'center', 700);
  }
  // Floating combat text
  state.floaters = state.floaters.filter(f => f.t < 1.15);
  for (const f of state.floaters) {
    f.t += dt;
    ctx.globalAlpha = 1 - f.t / 1.15;
    text(ctx, f.text, f.x, f.y - f.t * 62, 25, f.color, 'center', 900);
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------- screenshot / demo scenes
// ?shot=cover|combat|map|shop renders a real, deterministic scene of the game
// itself (same code paths as play) for the entry screenshots.
function setupShot(kind) {
  if (kind === 'cover') { state.screen = 'title'; return; }
  const run = newRun('GLOAM-FOX-123');
  run.gold = 186; run.hp = 63;
  run.relics = ['ember-locket', 'brass-compass', 'guard-bell'];
  run.potions = ['ember-tonic', 'venom-flask', null];
  run.deck.push({ id: 17, up: true }, { id: 52, up: false }, { id: 40, up: false }, { id: 10, up: true });
  if (kind === 'map') {
    run.floor = 6;
    run.map.rows.slice(0, 5).forEach(row => row.forEach(n => { n.done = true; }));
    run.pos = { row: 4, col: 1 };
    if (!run.map.rows[4][1]) run.pos = { row: 4, col: 0 };
    state.screen = 'map';
    say('Act I — choose your next room. Elites guard relics; the boss waits at the top.');
  } else if (kind === 'shop') {
    openShop();
    state.screen = 'shop';
    say('Spend gold on cards, relics and potions — or remove a weak card.');
  } else { // combat
    run.floor = 9;
    state.combat = startCombat(run, [FOES[5], FOES[3]], 'elite', run.rng);
    const c = state.combat;
    c.foes[0].ven = 5; c.foes[0].exp = 2; c.foes[1].kind = 4;
    c.playerBlock = 9; c.might = 1; c.energy = 3;
    state.screen = 'combat';
    say('Block the big hit — punish the Exposed knight!');
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
requestAnimationFrame(frame);
window.__gloamdeck = { state, newRun, enterNode };
