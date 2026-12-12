// Branching atlas map: 15 rows per act, paths only ever move one row up,
// every act ends at its boss. Node types: battle, elite, event, rest, shop,
// treasure, boss. The map is the run: choose a road, live with it.
export const ROWS = 15;
export const NODE_INFO = {
  battle: { label: 'Battle', glyph: '⚔', color: '#e05252' },
  elite: { label: 'Elite', glyph: '♛', color: '#8e44ad' },
  event: { label: 'Event', glyph: '?', color: '#e67e22' },
  rest: { label: 'Rest', glyph: '✚', color: '#27ae60' },
  shop: { label: 'Shop', glyph: '$', color: '#d4a017' },
  treasure: { label: 'Treasure', glyph: '★', color: '#c0392b' },
  boss: { label: 'BOSS', glyph: '☠', color: '#2c1a4d' },
};

export function generateMap(rng, act) {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    let count;
    if (r === ROWS - 1) count = 1;                       // boss
    else if (r === ROWS - 2) count = 2;                  // rest before boss
    else if (r === 7) count = 3;                         // treasure row
    else count = rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      let type;
      if (r === ROWS - 1) type = 'boss';
      else if (r === ROWS - 2) type = 'rest';
      else if (r === 7) type = i === 1 ? 'treasure' : rng.pick(['battle', 'event', 'shop']);
      else if (r === 0) type = 'battle';
      else {
        const roll = rng.next();
        type = roll < 0.46 ? 'battle' : roll < 0.58 ? 'elite' : roll < 0.74 ? 'event'
          : roll < 0.84 ? 'rest' : roll < 0.94 ? 'shop' : 'treasure';
        if (r < 3 && type === 'elite') type = 'battle';  // no elites in the shallows
      }
      row.push({ row: r, col: i, type, x: (i + 1) / (count + 1), next: [], done: false });
    }
    rows.push(row);
  }
  // Wire paths: each node links to 1-2 nearest nodes in the next row, and
  // every node in the next row gets at least one incoming path.
  for (let r = 0; r < ROWS - 1; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].col);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].col);
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    for (const node of nxt) {
      if (!cur.some(c => c.next.includes(node.col))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0];
        nearest.next.push(node.col);
        nearest.next.sort((a, b) => a - b);
      }
    }
  }
  return { act, rows };
}

export function reachable(map, pos) {
  if (!pos) return map.rows[0].map(n => ({ row: 0, col: n.col }));
  const node = map.rows[pos.row][pos.col];
  return node.next.map(col => ({ row: pos.row + 1, col }));
}
