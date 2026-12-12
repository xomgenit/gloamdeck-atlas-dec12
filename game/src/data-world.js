// Acts, foes, relics, potions and events for Gloamdeck Atlas.
// Foe moves are intents: the game always shows the next move and its value,
// so every fight is a reading puzzle, not a guessing game.
export const ACTS = [
  { name: 'Act I — The Verdant Margins', short: 'Verdant Margins',
    bg: '#dff3d8', sky: '#bfe8c9', hill: '#7fc98a', ground: '#4e9a5f', accent: '#1e7a46', panel: '#fffbe9' },
  { name: 'Act II — The Ember Causeway', short: 'Ember Causeway',
    bg: '#fdeeda', sky: '#fbd9ae', hill: '#f0a868', ground: '#c46a3a', accent: '#b34a12', panel: '#fff7ea' },
  { name: 'Act III — The Gloam Observatory', short: 'Gloam Observatory',
    bg: '#e6e2fb', sky: '#c9c2f2', hill: '#8f83d8', ground: '#5a4fa3', accent: '#4b3a9e', panel: '#fbf9ff' },
];

// move kinds: atk (v damage, h hits), guard, might (self +Might), hex
// (weak/ven/frost on you), atkguard, summon is avoided: patterns stay readable.
const M = {
  atk: (v, h = 1) => ({ k: 'atk', v, h }),
  guard: v => ({ k: 'guard', v }),
  might: v => ({ k: 'might', v }),
  hex: (what, v) => ({ k: 'hex', what, v }),
  atkguard: (v, b) => ({ k: 'atkguard', v, b }),
};
const F = (name, act, hp, shape, hue, moves, elite = false) => ({ name, act, hp, shape, hue, moves, elite });

export const FOES = [
  // Act I
  F('Margin Slime', 0, [22, 28], 'blob', 130, [M.atk(6), M.atk(8), M.guard(6)]),
  F('Ink Bat', 0, [18, 24], 'bat', 265, [M.atk(4, 2), M.atk(7), M.atk(4, 2)]),
  F('Thorn Imp', 0, [24, 30], 'imp', 100, [M.atk(7), M.hex('ven', 2), M.atk(9)]),
  F('Paper Wolf', 0, [28, 34], 'wolf', 210, [M.atk(9), M.might(1), M.atk(11)]),
  F('Cap Shaman', 0, [26, 32], 'shroom', 350, [M.hex('weak', 2), M.atk(8), M.guard(10)]),
  F('Bramble Knight', 0, [52, 60], 'knight', 140, [M.atkguard(8, 8), M.atk(13), M.might(2)], true),
  // Act II
  F('Ember Crab', 1, [38, 46], 'crab', 18, [M.atkguard(9, 10), M.atk(12), M.atkguard(9, 10)]),
  F('Ash Serpent', 1, [36, 44], 'serpent', 28, [M.hex('kind', 2), M.atk(11), M.atk(6, 2)]),
  F('Cinder Mage', 1, [34, 42], 'mage', 8, [M.atk(12), M.hex('weak', 2), M.atk(15)]),
  F('Causeway Brute', 1, [55, 65], 'golem', 35, [M.atk(14), M.guard(14), M.atk(17)]),
  F('Spark Hound', 1, [40, 48], 'wolf', 45, [M.atk(6, 2), M.atk(13), M.might(1)]),
  F('Furnace Warden', 1, [85, 95], 'golem', 12, [M.atkguard(12, 14), M.hex('kind', 3), M.atk(19)], true),
  // Act III
  F('Gloam Wraith', 2, [52, 62], 'ghost', 270, [M.atk(13), M.hex('weak', 2), M.atk(8, 2)]),
  F('Star Spider', 2, [50, 60], 'spider', 290, [M.hex('ven', 3), M.atk(14), M.atk(7, 2)]),
  F('Observatory Sentinel', 2, [72, 84], 'knight', 250, [M.atkguard(13, 16), M.atk(18), M.might(2)]),
  F('Void Cartographer', 2, [58, 68], 'mage', 300, [M.hex('frost', 2), M.atk(16), M.atk(20)]),
  F('Eclipse Hound', 2, [62, 72], 'wolf', 275, [M.atk(9, 2), M.might(2), M.atk(19)]),
  F('Dread Archivist', 2, [120, 135], 'mage', 320, [M.hex('weak', 3), M.atk(21), M.atkguard(15, 20)], true),
];

export const BOSSES = [
  { name: 'The Margin King', act: 0, hp: [95, 105], shape: 'knight', hue: 125, boss: true,
    moves: [M.atk(11), M.atkguard(8, 12), M.might(2), M.atk(15)],
    phase2: [M.atk(8, 2), M.atk(18), M.might(2), M.atkguard(12, 14)],
    intro: 'The Margin King rules every footnote. Phase II at half HP: faster, angrier.' },
  { name: 'The Ember Tyrant', act: 1, hp: [150, 165], shape: 'dragon', hue: 15, boss: true,
    moves: [M.hex('kind', 3), M.atk(17), M.atkguard(12, 16), M.atk(9, 2)],
    phase2: [M.atk(22), M.hex('kind', 4), M.atk(12, 2), M.might(3)],
    intro: 'The Ember Tyrant breathes Kindled fire. Phase II at half HP: the causeway burns.' },
  { name: 'The Gloam Sovereign', act: 2, hp: [215, 235], shape: 'dragon', hue: 285, boss: true,
    moves: [M.atk(19), M.hex('weak', 2), M.atkguard(15, 20), M.atk(11, 2)],
    phase2: [M.atk(26), M.hex('ven', 4), M.atk(14, 2), M.might(3)],
    intro: 'The Gloam Sovereign holds the last page of the atlas. Win, and the run is yours.' },
];

export const RELICS = [
  { id: 'brass-compass', name: 'Brass Compass', motif: '◆', text: 'Draw 1 extra card in your opening hand.' },
  { id: 'ember-locket', name: 'Ember Locket', motif: '☀', text: 'At combat start, all foes gain 3 Kindled.' },
  { id: 'thorn-brooch', name: 'Thorn Brooch', motif: '♣', text: 'Thorns 2 in every combat.' },
  { id: 'iron-ration', name: 'Iron Ration', motif: '✚', text: 'Heal 4 HP after every combat.' },
  { id: 'golden-quill', name: 'Golden Quill', motif: '★', text: 'Gain 25% more gold.' },
  { id: 'merchants-seal', name: "Merchant's Seal", motif: '●', text: 'Shop prices are 20% lower.' },
  { id: 'sun-shard', name: 'Sun Shard', motif: '☀', text: '+1 Energy on the first turn of each combat.' },
  { id: 'moon-shard', name: 'Moon Shard', motif: '☾', text: '+1 Energy every turn.' },
  { id: 'thick-atlas', name: 'Thick Atlas', motif: '■', text: '+12 Max HP, and heal 12 now.' },
  { id: 'venom-sac', name: 'Venom Sac', motif: '♣', text: 'At combat start, all foes gain 4 Venom.' },
  { id: 'frost-prism', name: 'Frost Prism', motif: '✦', text: 'At combat start, all foes gain 2 Frostbit.' },
  { id: 'war-drum', name: 'War Drum', motif: '▲', text: 'Start each combat with 1 Might.' },
  { id: 'guard-bell', name: 'Guard Bell', motif: '◆', text: 'Start each combat with 10 Guard.' },
  { id: 'lucky-coin', name: 'Lucky Coin', motif: '●', text: 'Card drafts offer 4 choices instead of 3.' },
  { id: 'camp-kettle', name: 'Camp Kettle', motif: '✚', text: 'Resting heals 45% of Max HP instead of 30%.' },
  { id: 'potion-belt', name: 'Potion Belt', motif: '♥', text: 'Elites and bosses always drop a potion.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', motif: '♥', text: 'Once per run, revive at 50% HP instead of dying.' },
  { id: 'sovereign-crown', name: 'Sovereign Crown', motif: '★', text: 'Gain 1 Might at the start of every turn.' },
];

export const POTIONS = [
  { id: 'ember-tonic', name: 'Ember Tonic', hue: 15, text: 'Heal 20 HP.', fx: { heal: 20 } },
  { id: 'guard-draught', name: 'Guard Draught', hue: 215, text: 'Gain 18 Guard.', fx: { b: 18 } },
  { id: 'surge-elixir', name: 'Surge Elixir', hue: 50, text: 'Gain 2 Energy.', fx: { e: 2 } },
  { id: 'might-serum', name: 'Might Serum', hue: 0, text: 'Gain 2 Might.', fx: { str: 2 } },
  { id: 'venom-flask', name: 'Venom Flask', hue: 130, text: 'All foes gain 8 Venom.', fx: { ven: 8, all: 1 } },
  { id: 'kindled-oil', name: 'Kindled Oil', hue: 28, text: 'All foes gain 8 Kindled.', fx: { kind: 8, all: 1 } },
  { id: 'insight-brew', name: 'Insight Brew', hue: 265, text: 'Draw 3 cards.', fx: { dr: 3 } },
  { id: 'frost-bomb', name: 'Frost Bomb', hue: 198, text: 'Deal 8 to ALL foes, apply 4 Frostbit.', fx: { d: 8, frost: 4, all: 1 } },
];

// Event outcomes are data too: hp/gold/maxhp deltas, card (rarity or 'any'),
// relic, potion, upgrade (random card), remove (random card), gamble flag.
export const EVENTS = [
  { name: 'The Ink Fountain', motif: '☾', text: 'A fountain bubbles with living ink. It smells like a first draft.',
    choices: [
      { label: 'Drink deeply', fx: { card: 'rare', hp: -6 }, result: 'The ink writes a rare card into your deck. It stings.' },
      { label: 'Fill a vial', fx: { potion: 1 }, result: 'You bottle a potion for later.' },
      { label: 'Walk on', fx: {}, result: 'Some pages are best left blank.' } ] },
  { name: 'A Toll of Teeth', motif: '♠', text: 'A bridge troll counts your teeth, then your coins, then your teeth again.',
    choices: [
      { label: 'Pay 40 gold', fx: { gold: -40, relic: 1 }, result: 'The troll hands over a relic it clearly stole.' },
      { label: 'Smile and run', fx: { hp: -8, gold: 30 }, result: 'You lose a little skin and gain his dropped coins.' },
      { label: 'Pay nothing, leave', fx: {}, result: 'The troll shrugs and counts the river instead.' } ] },
  { name: 'The Sleeping Archivist', motif: '■', text: 'An archivist naps on a pile of first editions. One book glows.',
    choices: [
      { label: 'Swap a card', fx: { remove: 1, card: 'uncommon' }, result: 'You trade a dull page for a brighter one.' },
      { label: 'Read over her shoulder', fx: { upgrade: 1 }, result: 'A card in your deck is quietly improved.' },
      { label: 'Let her sleep', fx: { heal: 8 }, result: 'Her snoring is oddly restful. +8 HP.' } ] },
  { name: 'Ember Shrine', motif: '☀', text: 'Coals that never cool. An offering bowl, still warm.',
    choices: [
      { label: 'Offer 8 HP', fx: { hp: -8, maxhp: 6 }, result: 'The shrine accepts. Your Max HP grows by 6.' },
      { label: 'Offer 50 gold', fx: { gold: -50, upgrade: 2 }, result: 'Two cards come back gilded and stronger.' },
      { label: 'Warm your hands', fx: { heal: 6 }, result: 'Just warmth. +6 HP.' } ] },
  { name: 'The Gambler Fox', motif: '★', text: 'A fox shuffles three cups. "Double or nothing, cartographer."',
    choices: [
      { label: 'Bet 50 gold', fx: { gamble: { stake: 50, win: 120 } }, result: 'The cups blur…' },
      { label: 'Bet 20 gold', fx: { gamble: { stake: 20, win: 50 } }, result: 'The cups blur…' },
      { label: 'Keep your gold', fx: {}, result: 'The fox applauds your restraint, mockingly.' } ] },
  { name: 'Frostbit Statue', motif: '✦', text: 'A hero frozen mid-swing. Their pack is not frozen.',
    choices: [
      { label: 'Search the pack', fx: { gold: 45, potion: 1 }, result: 'Coins and a potion, still cold.' },
      { label: 'Chip the ice', fx: { hp: -5, card: 'uncommon' }, result: 'The hero\'s last technique is yours. Your fingers numb.' },
      { label: 'Pay respects', fx: { maxhp: 4 }, result: 'Resolve hardens. +4 Max HP.' } ] },
  { name: 'Thorn Market', motif: '♣', text: 'Hedgehogs run a stall. Everything is priced in favors.',
    choices: [
      { label: 'Trade a card away', fx: { remove: 1, gold: 60 }, result: 'They frame it. You pocket 60 gold.' },
      { label: 'Buy a mystery', fx: { gold: -35, relic: 1 }, result: 'The mystery is a relic. A good one.' },
      { label: 'Browse only', fx: {}, result: 'The hedgehogs wave their tiny arms goodbye.' } ] },
  { name: 'The Echo Well', motif: '●', text: 'Shout a word; the well shouts back a better one.',
    choices: [
      { label: 'Shout your best card', fx: { upgrade: 1, card: 'any' }, result: 'The echo returns improved, with a friend.' },
      { label: 'Shout for gold', fx: { gold: 35 }, result: 'Coins rain up from the dark. +35 gold.' },
      { label: 'Listen quietly', fx: { heal: 10 }, result: 'The silence heals. +10 HP.' } ] },
  { name: 'Venom Garden', motif: '♣', text: 'Beautiful flowers. Every petal is a warning label.',
    choices: [
      { label: 'Harvest carefully', fx: { potion: 1, card: 'uncommon' }, result: 'A potion and a venomous technique.' },
      { label: 'Eat one petal', fx: { hp: -10, maxhp: 8 }, result: 'Agony, then a strange new toughness. +8 Max HP.' },
      { label: 'Admire from afar', fx: {}, result: 'Beauty, safely observed.' } ] },
  { name: 'The Last Cartographer', motif: '◆', text: 'An old mapmaker offers to redraw one of your roads.',
    choices: [
      { label: 'Redraw my deck', fx: { remove: 1, upgrade: 1 }, result: 'One card gone, one card perfected.' },
      { label: 'Buy her compass', fx: { gold: -60, relic: 1 }, result: 'It points at things worth finding.' },
      { label: 'Share a meal', fx: { heal: 14 }, result: 'Stories and soup. +14 HP.' } ] },
];
