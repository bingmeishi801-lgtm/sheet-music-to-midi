'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { scoreStrings } from '../../lib/ui-strings';
import { ScoreTool } from './ScoreTool';
import { ScoreWorkspace } from './ScoreWorkspaces';

type DeskMode = 'single-page' | 'ordered-pages' | 'score-batch';
const MODES: [DeskMode, string][] = [['single-page', 'Single page'], ['ordered-pages', 'Ordered pages'], ['score-batch', 'Batch']];

// The "snap" spring from the motion tokens in globals.css (no overshoot).
const SNAP_EASING = 'linear(0, 0.0543, 0.1756, 0.3201, 0.4626, 0.59, 0.697, 0.7828, 0.8491, 0.8987, 0.9346, 0.9598, 0.977, 0.9883, 1)';
const SNAP_MS = 229;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Puts the selected-mode highlight under the pressed button of the visible
// switch. When the mode changed, the highlight slides over from the button
// that was selected before, so the switch shows where the change came from.
function placeThumb(root: HTMLElement | null, mode: DeskMode, from: DeskMode | null) {
  const group = root?.querySelector<HTMLElement>(`[data-desk-panel="${mode}"] .desk-modes`);
  const thumb = group?.querySelector<HTMLElement>('.desk-modes-thumb');
  const target = group?.querySelector<HTMLElement>(`[data-mode="${mode}"]`);
  if (!group || !thumb || !target) return;
  thumb.style.width = `${target.offsetWidth}px`;
  thumb.style.transform = `translateX(${target.offsetLeft}px)`;
  group.dataset.thumb = 'on';
  const source = from && from !== mode ? group.querySelector<HTMLElement>(`[data-mode="${from}"]`) : null;
  if (!source || !thumb.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  thumb.animate([
    { width: `${source.offsetWidth}px`, transform: `translateX(${source.offsetLeft}px)` },
    { width: `${target.offsetWidth}px`, transform: `translateX(${target.offsetLeft}px)` },
  ], { duration: SNAP_MS, easing: SNAP_EASING });
}

// One converter desk with three modes. Every mode stays mounted, so work in
// progress survives a switch; only the chosen one is shown.
export function ConverterDesk() {
  const [mode, setMode] = useState<DeskMode>('single-page');
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const previous = useRef<DeskMode | null>(null);

  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.slice(1);
      const match = MODES.find(([id]) => id === hash);
      if (match) setMode(match[0]);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  useIsoLayoutEffect(() => {
    placeThumb(root.current, mode, previous.current);
    previous.current = mode;
  }, [mode]);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => placeThumb(root.current, previous.current ?? 'single-page', null));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector<HTMLButtonElement>(`[data-desk-panel="${mode}"] [data-mode="${mode}"]`)?.focus();
  }, [mode]);

  const modeSwitch = <div className="desk-modes" role="group" aria-label="Conversion mode">
    <span className="desk-modes-thumb" aria-hidden="true" />
    {MODES.map(([id, label]) => <button key={id} type="button" data-mode={id} aria-pressed={mode === id} onClick={() => { if (id !== mode) { moved.current = true; setMode(id); } }}>{label}</button>)}
  </div>;

  // A file handed to a mode that is not shown (a script, or a saved replay that
  // targets its data-tool scope directly) brings that mode into view, so its
  // next step can be seen and pressed.
  const reveal = (target: EventTarget) => {
    const panel = (target as HTMLElement).closest?.('[data-desk-panel]')?.getAttribute('data-desk-panel');
    const match = MODES.find(([id]) => id === panel);
    if (match && match[0] !== mode) setMode(match[0]);
  };

  return <div className="desk" ref={root} onChangeCapture={event => reveal(event.target)}>
    <div data-desk-panel="single-page" hidden={mode !== 'single-page'}><ScoreTool strings={scoreStrings} modeSwitch={modeSwitch} /></div>
    <div data-desk-panel="ordered-pages" hidden={mode !== 'ordered-pages'}><ScoreWorkspace mode="ordered-pages" modeSwitch={modeSwitch} /></div>
    <div data-desk-panel="score-batch" hidden={mode !== 'score-batch'}><ScoreWorkspace mode="score-batch" modeSwitch={modeSwitch} /></div>
  </div>;
}
