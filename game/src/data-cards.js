// The 66-card pool of Gloamdeck Atlas: 24 attacks, 28 skills, 14 powers.
// Effects are data; combat.js interprets them and describeCard() prints them,
// so the text on a card can never disagree with what the card does.
// fx keys: d damage, h hits, all = every enemy, b block (Guard), dr draw,
// e energy, heal, ven Venom, kind Kindled, frost Frostbit, weak Weakened,
// exp Exposed, str Might, gold, pow = lasting power for this combat.
// Keywords (our own names): vanish = leaves the combat after use,
// fleeting = vanishes if still in hand at end of turn, keepsake = stays in
// hand at end of turn, firstlight = always in the opening hand.
const C = (name, cost, type, rarity, motif, hue, fx, up, kw = []) =>
  ({ name, cost, type, rarity, motif, hue, fx, up, kw });

export const CARDS = [
  // ---- 24 attacks ----
  C('Lantern Jab', 1, 'attack', 'common', '★', 18, { d: 6 }, { d: 9 }),
  C('Compass Cut', 1, 'attack', 'common', '◆', 205, { d: 8 }, { d: 11 }),
  C('Thorn Lash', 1, 'attack', 'common', '♣', 130, { d: 5, ven: 3 }, { d: 7, ven: 4 }),
  C('Ember Arc', 1, 'attack', 'common', '☀', 28, { d: 7, kind: 2 }, { d: 9, kind: 3 }),
  C('Frost Needle', 1, 'attack', 'common', '✦', 195, { d: 5, frost: 2 }, { d: 7, frost: 3 }),
  C('Twin Quills', 1, 'attack', 'common', '♠', 265, { d: 4, h: 2 }, { d: 5 }),
  C('Heavy Folio', 2, 'attack', 'common', '■', 35, { d: 14 }, { d: 18 }),
  C('Sweeping Index', 1, 'attack', 'common', '▲', 160, { d: 6, all: 1 }, { d: 9 }),
  C('Glass Dagger', 0, 'attack', 'common', '◇', 180, { d: 4 }, { d: 6 }),
  C("Mapmaker's Maul", 2, 'attack', 'uncommon', '●', 20, { d: 16, weak: 2 }, { d: 20, weak: 3 }),
  C('Venom Quill', 1, 'attack', 'uncommon', '♣', 120, { d: 4, ven: 5 }, { d: 6, ven: 7 }),
  C('Kindled Brand', 1, 'attack', 'uncommon', '☀', 12, { d: 9, kind: 4 }, { d: 12, kind: 5 }),
  C('Glacier Spike', 2, 'attack', 'uncommon', '✦', 200, { d: 12, frost: 3 }, { d: 16, frost: 4 }),
  C('Needle Rain', 2, 'attack', 'uncommon', '♠', 280, { d: 3, h: 3, all: 1 }, { d: 4 }),
  C("Duelist's Margin", 1, 'attack', 'uncommon', '♥', 340, { d: 10, dr: 1 }, { d: 13 }),
  C('Siphon Ink', 1, 'attack', 'uncommon', '☾', 300, { d: 7, heal: 3 }, { d: 10, heal: 4 }),
  C('Shatter Sigil', 2, 'attack', 'uncommon', '◆', 45, { d: 11, exp: 2 }, { d: 15, exp: 3 }),
  C('Avalanche Page', 3, 'attack', 'rare', '▲', 210, { d: 24, all: 1 }, { d: 30 }),
  C('Starfall Atlas', 3, 'attack', 'rare', '★', 250, { d: 10, h: 3 }, { d: 13 }),
  C("Executioner's Bookmark", 2, 'attack', 'rare', '♠', 0, { d: 18 }, { d: 26 }, ['vanish']),
  C('Gloam Reaper', 2, 'attack', 'rare', '☾', 275, { d: 13, heal: 5 }, { d: 18, heal: 7 }, ['vanish']),
  C('Chrono Slash', 1, 'attack', 'rare', '✦', 190, { d: 9, e: 1 }, { d: 12 }, ['vanish']),
  C('Thorn Crown', 2, 'attack', 'rare', '♣', 140, { d: 8, ven: 8 }, { d: 11, ven: 11 }),
  C('Final Chapter', 4, 'attack', 'rare', '■', 320, { d: 40 }, { d: 52 }, ['vanish']),
  // ---- 28 skills ----
  C('Paper Guard', 1, 'skill', 'common', '◆', 215, { b: 8 }, { b: 11 }),
  C('Sidestep', 1, 'skill', 'common', '▲', 170, { b: 6, dr: 1 }, { b: 9 }),
  C('Ink Shield', 1, 'skill', 'common', '●', 260, { b: 10 }, { b: 13 }, ['fleeting']),
  C('Field Notes', 1, 'skill', 'common', '♥', 45, { dr: 2 }, { dr: 3 }),
  C('Deep Breath', 0, 'skill', 'common', '☀', 90, { e: 1 }, { dr: 1 }, ['vanish', 'firstlight']),
  C('Bandage Sketch', 1, 'skill', 'common', '✚', 350, { heal: 5 }, { heal: 8 }, ['vanish']),
  C('Tripwire', 1, 'skill', 'common', '♣', 100, { weak: 2, b: 4 }, { weak: 3, b: 6 }),
  C('Expose Seam', 1, 'skill', 'common', '◇', 55, { exp: 2 }, { exp: 3, dr: 1 }),
  C('Venom Vial', 1, 'skill', 'common', '♣', 125, { ven: 6 }, { ven: 9 }),
  C('Kindling', 1, 'skill', 'common', '☀', 25, { kind: 5 }, { kind: 8 }),
  C('Frost Ward', 1, 'skill', 'common', '✦', 198, { b: 7, frost: 2 }, { b: 10, frost: 3 }),
  C('Aegis Fold', 2, 'skill', 'common', '◆', 225, { b: 16 }, { b: 21 }),
  C('Keepsake Guard', 1, 'skill', 'uncommon', '♥', 330, { b: 9 }, { b: 13 }, ['keepsake']),
  C("Cartographer's Dodge", 1, 'skill', 'uncommon', '▲', 150, { b: 10, dr: 1 }, { b: 14 }, ['fleeting']),
  C('Second Draft', 1, 'skill', 'uncommon', '■', 40, { dr: 3 }, { dr: 4 }, ['fleeting']),
  C("Alchemist's Margin", 1, 'skill', 'uncommon', '✚', 145, { heal: 4, dr: 1 }, { heal: 6, dr: 2 }),
  C('Smoke Atlas', 1, 'skill', 'uncommon', '☾', 240, { b: 12, weak: 1, all: 1 }, { b: 16, weak: 2 }),
  C('Thornmail Sketch', 2, 'skill', 'uncommon', '♣', 115, { pow: { thorns: 3 }, b: 6 }, { pow: { thorns: 5 }, b: 9 }),
  C('Gloam Veil', 2, 'skill', 'uncommon', '☾', 285, { b: 18 }, { b: 24 }),
  C('Weakening Verse', 1, 'skill', 'uncommon', '♥', 310, { weak: 3, all: 1 }, { weak: 4 }),
  C('Exposing Light', 1, 'skill', 'uncommon', '☀', 50, { exp: 2, all: 1 }, { exp: 3 }),
  C('Venom Cloud', 2, 'skill', 'uncommon', '♣', 135, { ven: 5, all: 1 }, { ven: 7 }),
  C('Kindled Storm', 2, 'skill', 'uncommon', '☀', 15, { kind: 4, all: 1, b: 6 }, { kind: 6, b: 8 }),
  C('Frost Nova', 2, 'skill', 'uncommon', '✦', 205, { frost: 3, all: 1, b: 8 }, { frost: 4, b: 11 }),
  C('Renewal', 2, 'skill', 'rare', '✚', 160, { heal: 12 }, { heal: 18 }, ['vanish']),
  C('Time Pocket', 0, 'skill', 'rare', '★', 185, { e: 2, dr: 1 }, { dr: 2 }, ['vanish', 'fleeting']),
  C('Perfect Guard', 2, 'skill', 'rare', '◆', 230, { b: 25 }, { b: 32 }, ['keepsake']),
  C('Atlas Unfolded', 3, 'skill', 'rare', '■', 35, { dr: 4 }, { dr: 5, e: 1 }),
  // ---- 14 powers ----
  C('Ember Heart', 1, 'power', 'uncommon', '☀', 18, { pow: { kindTurn: 2 } }, { pow: { kindTurn: 3 } }),
  C('Thorn Garden', 1, 'power', 'uncommon', '♣', 130, { pow: { thorns: 3 } }, { pow: { thorns: 5 } }),
  C('Regrowth Margin', 1, 'power', 'uncommon', '✚', 150, { pow: { regen: 3 } }, { pow: { regen: 5 } }),
  C('Bulwark Rhythm', 1, 'power', 'uncommon', '◆', 220, { pow: { blockTurn: 4 } }, { pow: { blockTurn: 6 } }),
  C('Curious Atlas', 2, 'power', 'uncommon', '★', 45, { pow: { drawTurn: 1 } }, { pow: { drawTurn: 1 }, dr: 2 }),
  C('Venomous Ink', 1, 'power', 'uncommon', '♣', 120, { pow: { venomTurn: 3 } }, { pow: { venomTurn: 5 } }),
  C('Rising Might', 2, 'power', 'uncommon', '▲', 8, { pow: { mightTurn: 1 } }, { pow: { mightTurn: 1 }, str: 1 }),
  C('Sun Lantern', 3, 'power', 'rare', '☀', 42, { pow: { energyTurn: 1 } }, { pow: { energyTurn: 1 }, e: 1 }),
  C('Aegis Engine', 2, 'power', 'rare', '◆', 235, { pow: { blockTurn: 7 } }, { pow: { blockTurn: 10 } }),
  C('Phoenix Margin', 2, 'power', 'rare', '♥', 20, { pow: { regen: 6 }, heal: 6 }, { pow: { regen: 8 }, heal: 9 }),
  C('Storm Atlas', 2, 'power', 'rare', '✦', 255, { pow: { kindTurn: 3, venomTurn: 2 } }, { pow: { kindTurn: 4, venomTurn: 3 } }),
  C('Iron Spine', 2, 'power', 'rare', '♠', 210, { pow: { thorns: 6 }, b: 8 }, { pow: { thorns: 9 }, b: 12 }),
  C('Infinite Index', 3, 'power', 'rare', '■', 275, { pow: { drawTurn: 2 } }, { pow: { drawTurn: 2 }, dr: 2 }),
  C('Gloam Sovereign', 3, 'power', 'rare', '☾', 290, { str: 2, pow: { thorns: 4, regen: 2 } }, { str: 3, pow: { thorns: 6, regen: 3 } }),
];

export const KEYWORD_TEXT = {
  vanish: 'Vanish: leaves this combat after use.',
  fleeting: 'Fleeting: vanishes if held at turn end.',
  keepsake: 'Keepsake: stays in hand at turn end.',
  firstlight: 'Firstlight: in your opening hand.',
};

export function cardFx(card, upgraded) {
  if (!upgraded) return card.fx;
  const fx = { ...card.fx, ...card.up };
  if (card.fx.pow || card.up.pow) fx.pow = { ...(card.fx.pow || {}), ...(card.up.pow || {}) };
  return fx;
}

const POW_TEXT = {
  thorns: v => `Thorns ${v}: attackers take ${v}.`,
  regen: v => `Regen ${v}: heal ${v} each turn.`,
  blockTurn: v => `Gain ${v} Guard each turn.`,
  drawTurn: v => `Draw ${v} extra card${v > 1 ? 's' : ''} each turn.`,
  venomTurn: v => `All foes gain ${v} Venom each turn.`,
  kindTurn: v => `All foes gain ${v} Kindled each turn.`,
  mightTurn: v => `Gain ${v} Might each turn.`,
  energyTurn: v => `Gain ${v} extra Energy each turn.`,
};

export function describeCard(card, upgraded) {
  const fx = cardFx(card, upgraded);
  const lines = [];
  const who = fx.all ? ' to ALL foes' : '';
  if (fx.d) lines.push(`Deal ${fx.d} damage${fx.h > 1 ? ` × ${fx.h} hits` : ''}${who}.`);
  if (fx.b) lines.push(`Gain ${fx.b} Guard.`);
  if (fx.ven) lines.push(`Apply ${fx.ven} Venom${who}.`);
  if (fx.kind) lines.push(`Apply ${fx.kind} Kindled${who}.`);
  if (fx.frost) lines.push(`Apply ${fx.frost} Frostbit${who}.`);
  if (fx.weak) lines.push(`Apply ${fx.weak} Weakened${who}.`);
  if (fx.exp) lines.push(`Apply ${fx.exp} Exposed${who}.`);
  if (fx.str) lines.push(`Gain ${fx.str} Might.`);
  if (fx.heal) lines.push(`Heal ${fx.heal} HP.`);
  if (fx.dr) lines.push(`Draw ${fx.dr} card${fx.dr > 1 ? 's' : ''}.`);
  if (fx.e) lines.push(`Gain ${fx.e} Energy.`);
  if (fx.gold) lines.push(`Gain ${fx.gold} gold.`);
  if (fx.pow) for (const [k, v] of Object.entries(fx.pow)) lines.push(POW_TEXT[k](v));
  for (const kw of card.kw) lines.push(KEYWORD_TEXT[kw]);
  return lines;
}

export function needsTarget(card, upgraded) {
  const fx = cardFx(card, upgraded);
  if (fx.all) return false;
  return !!(fx.d || fx.ven || fx.kind || fx.frost || fx.weak || fx.exp);
}

export function starterDeck() {
  const byName = n => CARDS.findIndex(c => c.name === n);
  return [
    ...Array(5).fill(byName('Lantern Jab')),
    ...Array(4).fill(byName('Paper Guard')),
    byName('Compass Cut'), byName('Deep Breath'), byName('Field Notes'),
  ].map(i => ({ id: i, up: false }));
}

export function draftPool(rarityRoll) {
  const rarity = rarityRoll < 0.62 ? 'common' : rarityRoll < 0.92 ? 'uncommon' : 'rare';
  return CARDS.map((c, i) => ({ c, i })).filter(x => x.c.rarity === rarity).map(x => x.i);
}
