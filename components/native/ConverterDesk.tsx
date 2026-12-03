'use client';

import { useEffect, useRef, useState } from 'react';
import { scoreStrings } from '../../lib/ui-strings';
import { ScoreTool } from './ScoreTool';
import { ScoreWorkspace } from './ScoreWorkspaces';

type DeskMode = 'single-page' | 'ordered-pages' | 'score-batch';
const MODES: [DeskMode, string][] = [['single-page', 'Single page'], ['ordered-pages', 'Ordered pages'], ['score-batch', 'Batch']];

// One converter desk with three modes. Every mode stays mounted, so work in
// progress survives a switch; only the chosen one is shown.
export function ConverterDesk() {
  const [mode, setMode] = useState<DeskMode>('single-page');
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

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

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector<HTMLButtonElement>(`[data-desk-panel="${mode}"] [data-mode="${mode}"]`)?.focus();
  }, [mode]);

  const modeSwitch = <div className="desk-modes" role="group" aria-label="Conversion mode">
    {MODES.map(([id, label]) => <button key={id} type="button" data-mode={id} aria-pressed={mode === id} onClick={() => { if (id !== mode) { moved.current = true; setMode(id); } }}>{label}</button>)}
  </div>;

  return <div className="desk" ref={root}>
    <div data-desk-panel="single-page" hidden={mode !== 'single-page'}><ScoreTool strings={scoreStrings} modeSwitch={modeSwitch} /></div>
    <div data-desk-panel="ordered-pages" hidden={mode !== 'ordered-pages'}><ScoreWorkspace mode="ordered-pages" modeSwitch={modeSwitch} /></div>
    <div data-desk-panel="score-batch" hidden={mode !== 'score-batch'}><ScoreWorkspace mode="score-batch" modeSwitch={modeSwitch} /></div>
  </div>;
}
