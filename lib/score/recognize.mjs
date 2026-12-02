// Early raster recognition prototype. It finds paired five-line staves and
// tests notehead candidates against stem and ink geometry. It does not yet
// recognize key signatures, accidentals, notated rests or repeats reliably.
const sum = (values, f) => values.reduce((n, v) => n + f(v), 0);
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const runs = (points, gap = 1) => {
  const groups = [];
  for (const p of points) {
    const last = groups.at(-1);
    if (!last || p - last.at(-1) > gap) groups.push([p]);
    else last.push(p);
  }
  return groups;
};
const seq = (a, b) => Array.from({ length: Math.max(0, Math.floor(b) - Math.ceil(a) + 1) }, (_, i) => Math.ceil(a) + i);
const pitch = n => 12 * (Math.floor(n / 7) + 1) + [0, 2, 4, 5, 7, 9, 11][((n % 7) + 7) % 7];

export function recognizePage({ width: w, height: h, data }, page = 1) {
  const mask = new Uint8Array(w * h);
  const rows = new Uint32Array(h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (data[i] * 54 + data[i + 1] * 183 + data[i + 2] * 19 < 170 * 256 && data[i + 3] > 100) {
      mask[y * w + x] = 1; rows[y]++;
    }
  }
  const ink = (x, y) => x >= 0 && x < w && y >= 0 && y < h ? mask[y * w + x] : 0;
  const peaks = runs(seq(0, h - 1).filter(y => rows[y] > w * .24)).map(median);
  const staves = [];
  for (let i = 0; i + 4 < peaks.length; i++) {
    const lines = peaks.slice(i, i + 5);
    const d = (lines[4] - lines[0]) / 4;
    if (d < 4 || d > w / 30 || !lines.every((y, j) => Math.abs(y - lines[0] - d * j) <= Math.max(1.3, d * .14))) continue;
    const extent = seq(0, w - 1).filter(x => sum(lines, y => ink(x, y) || ink(x, y - 1) || ink(x, y + 1)) >= 4);
    if (!extent.length || extent.at(-1) - extent[0] < w * .22) continue;
    staves.push({ lines, d, top: lines[0], bottom: lines[4], x0: extent[0], x1: extent.at(-1) });
    i += 4;
  }
  const measures = [];
  const notes = [];
  let time = 0;
  for (let i = 0; i + 1 < staves.length;) {
    const upper = staves[i], lower = staves[i + 1];
    const d = (upper.d + lower.d) / 2;
    if (Math.abs(upper.d - lower.d) > d * .22 || lower.top - upper.bottom > d * 14 || Math.abs(upper.x0 - lower.x0) > d * 3) { i++; continue; }
    i += 2;
    const left = Math.max(upper.x0, lower.x0), right = Math.min(upper.x1, lower.x1);
    const vertical = seq(upper.top, lower.bottom);
    const bars = runs(seq(left, right).filter(x => sum(vertical, y => ink(x, y)) > vertical.length * .86), d * .48).map(median);
    if (bars.length < 2) continue;
    const cuts = [left, ...bars.filter(x => x > left + d * 4 && x < right - d * 1.8), right];
    for (let b = 0; b + 1 < cuts.length; b++) {
      const [x0, x1] = [cuts[b], cuts[b + 1]];
      if (x1 - x0 < d * 2) continue;
      const candidates = [];
      for (const [staff, hand, base] of [[upper, 'right', 30], [lower, 'left', 18]]) {
        for (let step = -5; step <= 13; step++) {
          const y = staff.bottom - step * staff.d / 2;
          const band = seq(y - d * .28, y + d * .28).filter(yy => !staff.lines.some(l => Math.abs(l - yy) < d * .09));
          if (!band.length) continue;
          const stemOffsets = seq(d * .55, d * 2.35);
          const run = (x, direction) => sum(stemOffsets, offset => ink(x, Math.round(y + direction * offset))) / stemOffsets.length;
          const side = Math.round(d * .53);
          for (const x of seq(x0 + d * (b === 0 ? 5 : .65), x1 - d * .65)) {
            const stem = Math.max(...[-1, 0, 1].flatMap(delta => [run(x + side + delta, -1), run(x - side + delta, 1)]));
            if (stem < .82) continue;
            const columns = seq(x - d * .38, x + d * .38);
            const fill = sum(band, yy => sum(columns, xx => ink(xx, yy))) / (columns.length * band.length);
            const rim = Math.round(d * .41);
            const edge = sum(band, yy => ink(x - rim, yy) + ink(x + rim, yy)) / (band.length * 2);
            const caps = Math.min(...[-1, 1].map(k => sum(columns, xx => ink(xx, Math.round(y + k * d * .30))) / columns.length));
            const hollow = fill < .56 && fill > .13 && edge >= .5 && caps >= .4;
            if (!hollow && fill < .62) continue;
            // A beam can satisfy both the stem and fill checks, but its solid
            // horizontal stroke is much wider than a head. Ignore staff rows
            // (including thick or antialiased lines) when measuring that stroke.
            const reach = Math.ceil(d * 2.3);
            const beamRows = band.filter(yy => {
              if (!ink(x, yy) || staff.lines.some(l => Math.abs(l - yy) <= Math.max(1, d * .14))) return false;
              let lo = x, hi = x;
              while (x - lo < reach && ink(lo - 1, yy)) lo--;
              while (hi - x < reach && ink(hi + 1, yy)) hi++;
              return hi - lo + 1 > d * 2.2;
            });
            if (beamRows.length >= 2) continue;
            candidates.push({ x, step, hand, pitch: pitch(base + step), duration: hollow ? 2 : 1, score: (hollow ? .52 : fill) + .16 * stem });
          }
        }
      }
      const accepted = [];
      for (const n of candidates.sort((a, b) => b.score - a.score)) {
        if (!accepted.some(a => a.hand === n.hand && Math.abs(a.x - n.x) < d * .85 && Math.abs(a.step - n.step) <= 1)) accepted.push(n);
      }
      const columns = runs(accepted.map(n => n.x).sort((a, b) => a - b), d * .72);
      const xs = columns.map(median);
      const local = [];
      let beat = 0;
      for (let j = 0; j < columns.length; j++) {
        const chord = accepted.filter(n => columns[j].includes(n.x));
        const short = j + 1 < xs.length && xs[j + 1] - xs[j] < d * 2.75;
        for (const note of chord) local.push({ hand: note.hand, pitch: note.pitch, start: time + beat, duration: short ? Math.min(.5, note.duration) : note.duration });
        beat += short ? .5 : Math.min(...chord.map(n => n.duration));
      }
      const span = Math.max(beat, ...local.map(n => n.start - time + n.duration), 1);
      notes.push(...local);
      const y0 = Math.max(0, upper.top - d * 2.2);
      measures.push({ page, number: measures.length + 1, start: time, duration: span, count: local.length, box: [x0, y0, x1 - x0, Math.min(h, lower.bottom + d * 2.2) - y0] });
      time += span;
    }
  }
  if (notes.length < 3 || !notes.some(n => n.hand === 'right') || !notes.some(n => n.hand === 'left')) throw new Error('no_readable_score');
  return { notes, measures, duration: time };
}
