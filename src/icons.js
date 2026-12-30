// Pixel icons. # = colour, o = light colour.
const ART = {
  heart: ['.##...##.', '#oo#.####', '#o#######', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  hand: ['...#.#...', '.#.#.#.#.', '.#.#.#.#.', '.#.#.#.#.', '.#######.', '#.######.', '##.#####.', '.######..', '..####...'],
  cam: ['.........', '...###...', '#########', '##.....##', '##.###.##', '##.#o#.##', '##.###.##', '##.....##', '#########'],
  on: ['....#....', '...##..#.', '.####...#', '#####.#.#', '#####.#.#', '#####.#.#', '.####...#', '...##..#.', '....#....'],
  off: ['....#....', '...##....', '.####....', '#####.#.#', '#####..#.', '#####.#.#', '.####....', '...##....', '....#....'],
  boat: ['...#.....', '...##....', '..####...', '.#o#o#o#.', '.#######.', '#########', '.#######.', '..#####..'],
  send: ['......###', '....##..#', '..##...##', '##.....#.', '.##.##.#.', '..###.##.', '...##.#..', '....###..', '.....#...'],
};
const NS = 'http://www.w3.org/2000/svg';
export function icon(name) {
  const rows = ART[name], s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`); s.setAttribute('aria-hidden', 'true'); s.setAttribute('shape-rendering', 'crispEdges');
  for (const [ch, cls] of [['#', 'a'], ['o', 'b']]) {
    let d = ''; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === ch) d += `M${x} ${y}h1v1h-1z`; }));
    if (d) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); s.append(p); }
  }
  return s;
}
