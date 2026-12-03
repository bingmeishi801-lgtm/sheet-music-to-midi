'use client';

import { useEffect, useRef, useState } from 'react';

// The picture beside the "check each hand" chapter: bars 12 and 13 of a piano
// page above the same bars as MIDI notes, one lane per hand. On wide screens
// the picture stays beside the steps, and the part a step talks about stays
// lit while the rest dims (the rest on beat two, the left hand, the natural
// sign, the low chord note, the tie, the change to three beats).
// It is a drawn example, not a recognition result.

type Topic = 'rhythm' | 'hand' | 'accidental' | 'chord' | 'tie' | 'meter';
const TOPICS: [RegExp, Topic][] = [
  [/rhythm/i, 'rhythm'],
  [/\bhands?\b/i, 'hand'],
  [/accidental|sharp|flat|natural/i, 'accidental'],
  [/chord/i, 'chord'],
  [/\bties?\b|slur/i, 'tie'],
  [/meter|time signature/i, 'meter'],
];
const topicOf = (text: string) => TOPICS.find(([pattern]) => pattern.test(text))?.[1] ?? null;

// Staff geometry: half-space steps of 5, bottom line at pos 0.
const ty = (pos: number) => 110 - 5 * pos;
const by = (pos: number) => 200 - 5 * pos;
// Time in beats: bar 12 is beats 0-4, bar 13 (three beats) is 4-7.
const xStart = (t: number) => t < 4 ? 64 + t * 42 : 262 + (t - 4) * 41;
const xEnd = (t: number) => t <= 4 ? 64 + t * 42 : 262 + (t - 4) * 41;
const head = (t: number) => xStart(t) + 9;
// Piano-roll lanes, one row per semitone.
const RH = { top: 262, high: 77, low: 69 };
const LH = { top: 338, high: 52, low: 36 };
const ROW = 7;
const laneY = (lane: typeof RH, pitch: number) => lane.top + (lane.high - pitch) * ROW;

type Note = { t: number; len: number; pitch: number; tags: Topic[] };
const RH_NOTES: Note[] = [
  { t: 0, len: 1, pitch: 69, tags: [] },
  { t: 2, len: .5, pitch: 77, tags: ['accidental'] },
  { t: 2.5, len: .5, pitch: 74, tags: [] },
  { t: 3, len: 2, pitch: 77, tags: ['accidental', 'tie'] },
  { t: 5, len: 1, pitch: 76, tags: [] },
  { t: 6, len: 1, pitch: 72, tags: [] },
];
const LH_NOTES: Note[] = [
  { t: 0, len: 2, pitch: 36, tags: ['chord'] },
  { t: 0, len: 2, pitch: 43, tags: ['chord'] },
  { t: 0, len: 2, pitch: 52, tags: ['chord'] },
  { t: 2, len: 1, pitch: 43, tags: [] },
  { t: 3, len: 1, pitch: 48, tags: [] },
  { t: 4, len: 1, pitch: 45, tags: ['meter'] },
  { t: 5, len: 1, pitch: 52, tags: ['meter'] },
  { t: 6, len: 1, pitch: 48, tags: ['meter'] },
];

const REST_PATH = 'M-3 -15 L4 -7 Q-1 -2 1 3 L5 9 Q-3 5 -1 14';
const BEATS = [0, 1, 2, 3, 4, 5, 6];

export function ReadingSpecimen({ caption, label }: { caption: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const [focus, setFocus] = useState<Topic | null>(null);

  useEffect(() => {
    const figure = ref.current;
    const section = figure?.closest('section');
    const items = section ? [...section.querySelectorAll<HTMLElement>('.guide-steps > li')] : [];
    if (!figure || !section || !items.length || typeof IntersectionObserver === 'undefined') return;
    const wide = window.matchMedia('(min-width: 961px)');
    let active: HTMLElement | null = null;
    const choose = (item: HTMLElement | null) => {
      if (item === active) return;
      active?.removeAttribute('data-active');
      active = item;
      item?.setAttribute('data-active', '');
      setFocus(item ? topicOf(item.querySelector('h3')?.textContent ?? '') : null);
    };
    // A thin band across the middle of the window decides which step is being read.
    const band = { rootMargin: '-45% 0px -45% 0px' };
    const steps = new IntersectionObserver(entries => {
      if (!wide.matches) return;
      for (const entry of entries) {
        if (entry.isIntersecting) choose(entry.target as HTMLElement);
        else if (entry.target === items[0] && entry.target === active && entry.boundingClientRect.top > window.innerHeight / 2) choose(null);
      }
    }, band);
    const chapter = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) choose(null); }, band);
    items.forEach(item => steps.observe(item));
    chapter.observe(section);
    const onResize = () => { if (!wide.matches) choose(null); };
    wide.addEventListener('change', onResize);
    return () => { steps.disconnect(); chapter.disconnect(); wide.removeEventListener('change', onResize); choose(null); };
  }, []);

  // Each part also names its topics as k-* classes, so a page without React
  // (the static preview) can light the same parts.
  const on = (...tags: Topic[]) => `rs-d${tags.map(tag => ` k-${tag}`).join('')}${focus && tags.includes(focus) ? ' is-on' : ''}`;
  const noteOn = (note: Note, hand: 'rh' | 'lh') => on(...note.tags, ...(hand === 'lh' ? ['hand' as Topic] : []));

  return <figure ref={ref} className="guide-chapter-art is-specimen rs" data-focus={focus ?? undefined}>
    <svg viewBox="0 0 400 470" role="img" aria-label={label}>
      <text className="rs-num" x={64} y={52}>24</text>
      <text className={`rs-num ${on('meter')}`} x={262} y={52}>25</text>
      <path className="rs-brace" d="M47 70 C 37 78, 45 124, 36 135 C 45 146, 37 192, 47 200" />
      {[70, 160].map(top => <g key={top} className="rs-staff">{[0, 1, 2, 3, 4].map(i => <line key={i} x1={50} x2={388} y1={top + i * 10} y2={top + i * 10} />)}</g>)}
      <line className="rs-bar" x1={50} x2={50} y1={70} y2={200} />
      <line className={`rs-bar ${on('meter')}`} x1={234} x2={234} y1={70} y2={200} />
      <line className="rs-bar" x1={388} x2={388} y1={70} y2={200} />
      <g className={`rs-meter ${on('meter')}`}>
        <text x={244} y={80}>3</text><text x={244} y={100}>4</text>
        <text x={244} y={170}>3</text><text x={244} y={190}>4</text>
      </g>
      <text className={`rs-label ${on()}`} x={8} y={94}>RH</text>
      <text className={`rs-label ${on('hand')}`} x={8} y={184}>LH</text>

      {/* Right hand */}
      <g className={on()}><ellipse className="rs-head" cx={head(0)} cy={ty(3)} rx={6} ry={4.4} transform={`rotate(-20 ${head(0)} ${ty(3)})`} /><line className="rs-stem" x1={head(0) + 5.5} x2={head(0) + 5.5} y1={ty(3)} y2={ty(3) - 35} /></g>
      <path className={`rs-rest ${on('rhythm')}`} d={REST_PATH} transform={`translate(${head(1)} 90)`} />
      <g className={on('accidental')}>
        <path className="rs-natural" d={`M${head(2) - 18} ${ty(8) - 12} V${ty(8) + 5} M${head(2) - 12} ${ty(8) - 5} V${ty(8) + 12}`} />
        <path className="rs-natural-bar" d={`M${head(2) - 18} ${ty(8) - 2} L${head(2) - 12} ${ty(8) - 5} M${head(2) - 18} ${ty(8) + 5} L${head(2) - 12} ${ty(8) + 2}`} />
        <ellipse className="rs-head" cx={head(2)} cy={ty(8)} rx={6} ry={4.4} transform={`rotate(-20 ${head(2)} ${ty(8)})`} />
        <line className="rs-stem" x1={head(2) - 5.5} x2={head(2) - 5.5} y1={ty(8)} y2={113} />
      </g>
      <g className={on()}>
        <ellipse className="rs-head" cx={head(2.5)} cy={ty(6)} rx={6} ry={4.4} transform={`rotate(-20 ${head(2.5)} ${ty(6)})`} />
        <line className="rs-stem" x1={head(2.5) - 5.5} x2={head(2.5) - 5.5} y1={ty(6)} y2={113} />
        <line className="rs-beam" x1={head(2) - 6} x2={head(2.5) - 5} y1={113} y2={113} />
      </g>
      {[[3, 8, ['accidental', 'tie']], [4, 8, ['tie']], [5, 7, []], [6, 5, []]].map(([t, pos, tags]) => {
        const x = head(t as number); const y = ty(pos as number);
        return <g key={t as number} className={on(...(tags as Topic[]))}>
          <ellipse className="rs-head" cx={x} cy={y} rx={6} ry={4.4} transform={`rotate(-20 ${x} ${y})`} />
          <line className="rs-stem" x1={x - 5.5} x2={x - 5.5} y1={y} y2={y + 35} />
        </g>;
      })}
      <path className={`rs-tie ${on('tie')}`} d={`M${head(3) + 4} 62 Q ${(head(3) + head(4)) / 2} 47 ${head(4) - 4} 62`} />

      {/* Left hand */}
      <g className={on('hand', 'chord')}>
        {[-4, 0, 5].map(pos => <ellipse key={pos} className="rs-open" cx={head(0)} cy={by(pos)} rx={6} ry={4.4} transform={`rotate(-20 ${head(0)} ${by(pos)})`} />)}
        {[210, 220].map(y => <line key={y} className="rs-ledger" x1={head(0) - 10} x2={head(0) + 10} y1={y} y2={y} />)}
        <line className="rs-stem" x1={head(0) + 5.5} x2={head(0) + 5.5} y1={by(-4)} y2={140} />
      </g>
      {[[2, 0, 'up', []], [3, 3, 'up', []], [4, 1, 'up', ['meter']], [5, 5, 'down', ['meter']], [6, 3, 'up', ['meter']]].map(([t, pos, dir, tags]) => {
        const x = head(t as number); const y = by(pos as number); const up = dir === 'up';
        return <g key={t as number} className={on('hand', ...(tags as Topic[]))}>
          <ellipse className="rs-head" cx={x} cy={y} rx={6} ry={4.4} transform={`rotate(-20 ${x} ${y})`} />
          <line className="rs-stem" x1={up ? x + 5.5 : x - 5.5} x2={up ? x + 5.5 : x - 5.5} y1={y} y2={up ? y - 35 : y + 35} />
        </g>;
      })}

      {/* Beat count under the staves */}
      {BEATS.map(b => <text key={b} className={`rs-beat ${on('rhythm', ...(b >= 4 ? ['meter' as Topic] : []))}`} x={head(b)} y={244}>{b < 4 ? b + 1 : b - 3}</text>)}

      {/* Piano roll: one lane per hand */}
      {[RH, LH].map((lane, i) => <g key={i}>
        <rect className="rs-lane" x={50} y={lane.top} width={338} height={(lane.high - lane.low + 1) * ROW} />
        {Array.from({ length: lane.high - lane.low }, (_, r) => <line key={r} className="rs-grid" x1={50} x2={388} y1={lane.top + (r + 1) * ROW} y2={lane.top + (r + 1) * ROW} />)}
        {BEATS.map(b => <line key={b} className="rs-grid" x1={xStart(b)} x2={xStart(b)} y1={lane.top} y2={lane.top + (lane.high - lane.low + 1) * ROW} />)}
        <line className={`rs-grid-bar ${on('meter')}`} x1={234} x2={234} y1={lane.top} y2={lane.top + (lane.high - lane.low + 1) * ROW} />
      </g>)}
      <text className={`rs-label ${on()}`} x={8} y={RH.top + 36}>RH</text>
      <text className={`rs-label ${on('hand')}`} x={8} y={LH.top + 64}>LH</text>
      {RH_NOTES.map(note => <rect key={`r${note.t}`} className={`rs-block ${noteOn(note, 'rh')}`} x={xStart(note.t) + 1} y={laneY(RH, note.pitch) + 1} width={xEnd(note.t + note.len) - xStart(note.t) - 2} height={ROW - 2} rx={1.5} />)}
      {LH_NOTES.map(note => <rect key={`l${note.t}-${note.pitch}`} className={`rs-block ${noteOn(note, 'lh')}`} x={xStart(note.t) + 1} y={laneY(LH, note.pitch) + 1} width={xEnd(note.t + note.len) - xStart(note.t) - 2} height={ROW - 2} rx={1.5} />)}
      <rect className={`rs-frame k-rhythm${focus === 'rhythm' ? ' is-on' : ''}`} x={xStart(1) + 1} y={RH.top + 1} width={40} height={(RH.high - RH.low + 1) * ROW - 2} rx={2} />
    </svg>
    <figcaption><span>Example</span>{caption}</figcaption>
  </figure>;
}
