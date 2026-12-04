'use client';

import { finishJob, reportEvent } from '../../lib/site-events';
import type { Reading } from '../../lib/score/browser';
import type { scoreStrings } from '../../lib/ui-strings';
import { useScorePlayback } from '../../lib/score/playback';

export function ScorePlayback({reading, measure, onMeasure, tool, strings: t}: {reading: Reading; measure: number; onMeasure: (value: number) => void; tool: 'single-page' | 'ordered-pages' | 'score-batch'; strings: typeof scoreStrings}) {
  const player = useScorePlayback(reading, onMeasure);
  return <div className="score-playback">
    <div className="score-transport">
      <button type="button" data-score-play onClick={() => { player.toggle(); if (!player.playing) finishJob(tool, 'play'); reportEvent('result_check', { tool, method: 'playback' }); }} aria-pressed={player.playing}>{player.playing ? t.pause : t.play}</button>
      <div role="group" aria-label={t.hands} className="score-hands">{(['both', 'left', 'right'] as const).map(hand => <button key={hand} type="button" data-hand={hand} aria-pressed={hand === player.hand} onClick={() => player.setHand(hand)}>{t[hand]}</button>)}</div>
      <label>{t.speed} <select value={player.speed} onChange={e => player.setSpeed(Number(e.target.value))}>{[0.5, 0.75, 1, 1.25, 1.5].map(speed => <option key={speed} value={speed}>{speed}×</option>)}</select></label>
    </div>
    <label className="score-seek">{t.position} <output>{player.beat.toFixed(1)} / {reading.duration.toFixed(1)}</output><input type="range" min={0} max={reading.duration} step={0.1} value={player.beat} onChange={e => player.seek(Number(e.target.value))} /></label>
    <label>{t.measure} <select value={measure} onChange={e => { const item = reading.measures.find(m => m.number === Number(e.target.value)); if (item) { player.seek(item.start); finishJob(tool, 'play'); reportEvent('result_check', { tool, method: 'review' }); } }}>{reading.measures.map(m => <option key={m.number} value={m.number}>{m.number}</option>)}</select></label>
    {player.failed && <p role="alert">{t.audioError}</p>}
  </div>;
}
