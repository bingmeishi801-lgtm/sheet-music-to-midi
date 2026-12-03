// A drawn example of the measure-aligned review: two bars of a piano page above
// the same two bars as piano-roll notes, lined up by bar number. It is an
// illustration of the review layout, not a recognition result.

const BAR_X = [64, 352];
const BAR_W = 280;
const STEP = BAR_W / 8;
// Staff positions (0 = bottom line, counted in half-spaces) per eighth note.
const TREBLE = [[1, 3, 5, 6, 7, 4, 5, 9], [2, 4, 5, 7, 8, 5, 6, 10]];
const BASS = [[0, 2, 4, 2, 0, 3, 5, 3], [1, 3, 5, 3, 1, 4, 6, 4]];
const TREBLE_Y = 52;
const BASS_Y = 132;
const LINE = 8;
const ROLL_TOP = 196;
const ROLL_H = 132;

function staffY(top: number, pos: number) {
  return top + 4 * LINE - pos * (LINE / 2);
}

function Staff({ top }: { top: number }) {
  return <g className="spec-staff">{[0, 1, 2, 3, 4].map(i => <line key={i} x1={40} x2={632} y1={top + i * LINE} y2={top + i * LINE} />)}</g>;
}

function Notes({ top, bars }: { top: number; bars: number[][] }) {
  return <g className="spec-notes">{bars.map((bar, b) => {
    const xs = bar.map((_, i) => BAR_X[b] + 18 + i * STEP);
    const ys = bar.map(pos => staffY(top, pos));
    const groups = [[0, 4], [4, 8]];
    return <g key={b}>
      {bar.map((_, i) => <ellipse key={i} cx={xs[i]} cy={ys[i]} rx={4.6} ry={3.4} transform={`rotate(-20 ${xs[i]} ${ys[i]})`} />)}
      {groups.map(([from, to]) => {
        const beam = Math.max(...ys.slice(from, to)) + 22;
        return <g key={from}>
          {xs.slice(from, to).map((x, k) => <line key={k} className="spec-stem" x1={x - 4} x2={x - 4} y1={ys[from + k]} y2={beam} />)}
          <line className="spec-beam" x1={xs[from] - 4} x2={xs[to - 1] - 4} y1={beam} y2={beam} />
        </g>;
      })}
    </g>;
  })}</g>;
}

function Roll() {
  const rows = 16;
  const rowH = ROLL_H / rows;
  const keys = Array.from({ length: rows }, (_, i) => i);
  const black = new Set([1, 3, 6, 8, 10, 13, 15]);
  const block = (pos: number, low: boolean) => {
    const row = low ? 13 - Math.round(pos * 0.9) : 7 - Math.round(pos * 0.6);
    return ROLL_TOP + Math.max(0, Math.min(rows - 1, row)) * rowH;
  };
  return <g>
    <rect className="spec-roll-bg" x={40} y={ROLL_TOP} width={592} height={ROLL_H} />
    {keys.map(i => <line key={i} className="spec-grid" x1={64} x2={632} y1={ROLL_TOP + i * rowH} y2={ROLL_TOP + i * rowH} />)}
    {Array.from({ length: 17 }, (_, i) => <line key={i} className={i % 8 === 0 ? 'spec-grid-bar' : 'spec-grid'} x1={64 + i * STEP} x2={64 + i * STEP} y1={ROLL_TOP} y2={ROLL_TOP + ROLL_H} />)}
    {keys.map(i => <rect key={i} className={black.has(i) ? 'spec-key-black' : 'spec-key'} x={40} y={ROLL_TOP + i * rowH} width={black.has(i) ? 16 : 22} height={rowH} />)}
    {[TREBLE, BASS].map((voice, v) => voice.map((bar, b) => bar.map((pos, i) => <rect key={`${v}-${b}-${i}`} className="spec-block" x={BAR_X[b] + 4 + i * STEP} y={block(pos, v === 1) + 1.5} width={STEP - 7} height={rowH - 3} rx={1.5} />)))}
  </g>;
}

export function ReviewSpecimen({ caption }: { caption: string }) {
  return <figure className="specimen">
    <svg viewBox="0 0 640 340" role="img" aria-label="Example review: bars 12 and 13 of a piano score shown above the same bars as piano-roll notes">
      <text className="spec-num" x={BAR_X[0] + 2} y={36}>12</text>
      <text className="spec-num" x={BAR_X[1] + 2} y={36}>13</text>
      <path className="spec-brace" d={`M34 ${TREBLE_Y} C 26 ${TREBLE_Y + 30}, 26 ${BASS_Y + 2}, 34 ${BASS_Y + 32}`} />
      <Staff top={TREBLE_Y} />
      <Staff top={BASS_Y} />
      {[40, BAR_X[1], 632].map(x => <line key={x} className="spec-barline" x1={x} x2={x} y1={TREBLE_Y} y2={BASS_Y + 4 * LINE} />)}
      <Notes top={TREBLE_Y} bars={TREBLE} />
      <Notes top={BASS_Y} bars={BASS} />
      <text className="spec-label" x={6} y={TREBLE_Y + 20}>RH</text>
      <text className="spec-label" x={6} y={BASS_Y + 20}>LH</text>
      <Roll />
      <text className="spec-label" x={6} y={ROLL_TOP + 12}>C6</text>
      <text className="spec-label" x={6} y={ROLL_TOP + ROLL_H - 4}>C3</text>
      <rect className="spec-focus" x={BAR_X[0]} y={TREBLE_Y - 14} width={BAR_W} height={BASS_Y - TREBLE_Y + 4 * LINE + 28} rx={2} />
      <rect className="spec-focus" x={BAR_X[0]} y={ROLL_TOP} width={BAR_W} height={ROLL_H} rx={2} />
    </svg>
    <figcaption><span>Example</span>{caption}</figcaption>
  </figure>;
}
