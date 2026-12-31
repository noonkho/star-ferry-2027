import FONT from './glyphs.json';
const GLYPHS = { ...FONT, '♥': { w: 11, r: ['', '', '', '.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'] } };

// Text as a list of [column, row, letter number] cells from the pixel font.
export function textCells(text, gap = 0) {
  const cells = []; let x = 0, n = -1;
  for (const ch of text) {
    n++;
    const g = GLYPHS[ch]; if (!g) { if (ch !== ' ') console.warn('No glyph for', ch); x += 6; continue; }
    g.r.forEach((row, y) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') cells.push([x + i, y, n]); });
    x += g.w + gap;
  }
  if (!cells.length) return { cells, w: 1, h: 13 };
  const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { cells: cells.map(([a, b, n]) => [a - x0, b - y0, n]), w: Math.max(...xs) - x0 + 1, h: Math.max(...ys) - y0 + 1 };
}

// Many lines, each in the centre.
export function blockCells(lines, leading = 3, gap = 0) {
  const parts = lines.map((l) => textCells(l, gap));
  const w = Math.max(...parts.map((p) => p.w)); const cells = []; let y = 0;
  parts.forEach((p, line) => {
    const dx = Math.floor((w - p.w) / 2);
    p.cells.forEach(([a, b, n]) => cells.push([a + dx, b + y, line, [...lines[line]][n], n])); y += p.h + leading;
  });
  return { cells, w, h: y - leading };
}
