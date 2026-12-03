'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ReviewSpecimen } from './ReviewSpecimen';
import { openScore, runReading, type Reading, type ScoreSource } from '../../lib/score/browser';
import { scoreStrings } from '../../lib/ui-strings';
import { ScorePlayback } from './ScorePlayback';

type Mode = 'ordered-pages' | 'score-batch';
type Page = { number: number; reading: Reading; canvas: HTMLCanvasElement };
type Score = { id: number; source: ScoreSource; picks: number[]; pages: Page[] };

function PageReview({ page }: { page: Page }) {
  const [measure, setMeasure] = useState(1);
  const crop = useRef<HTMLCanvasElement>(null);
  const bar = page.reading.measures.find(item => item.number === measure);
  useEffect(() => {
    if (!bar || !crop.current) return;
    const [x, y, w, h] = bar.box;
    crop.current.width = w;
    crop.current.height = h;
    crop.current.getContext('2d')?.drawImage(page.canvas, x, y, w, h, 0, 0, w, h);
  }, [bar, page]);
  const doubtful = page.reading.notes.filter(note => note.measure === measure && note.uncertain).length;
  return <div className="score-review-grid">
    {bar && <figure className="score-crop" data-source-measure={measure}><canvas ref={crop} aria-hidden="true"/><figcaption>Page {page.number}, Measure {measure}</figcaption>
      {doubtful > 0 && <p>{doubtful} uncertain {doubtful === 1 ? 'note' : 'notes'} in this measure.</p>}
      {bar.count === 0 && <p>{scoreStrings.noMeasureNotes}</p>}
    </figure>}
    <div><p>{scoreStrings.uncertain}</p><ScorePlayback reading={page.reading} measure={measure} onMeasure={setMeasure} strings={scoreStrings}/></div>
  </div>;
}

export function ScoreWorkspace({ mode, modeSwitch }: { mode: Mode; modeSwitch?: ReactNode }) {
  const batch = mode === 'score-batch';
  const title = batch ? 'Score batch' : 'Ordered pages';
  const [scores, setScores] = useState<Score[]>([]);
  const [active, setActive] = useState({ id: 0, page: 0 });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number>();
  const input = useRef<HTMLInputElement>(null);
  const sources = useRef(new Set<ScoreSource>());
  const abort = useRef<AbortController | null>(null);
  const alive = useRef(true);
  const sequence = useRef(0);
  useEffect(() => {
    const current = sources.current;
    alive.current = true;
    return () => { alive.current = false; abort.current?.abort(); current.forEach(source => source.close()); current.clear(); };
  }, []);

  const ready = scores.length > 0 && scores.every(score => score.picks.length > 0);
  const complete = ready && scores.every(score => score.picks.length === score.pages.length);
  const total = scores.reduce((sum, score) => sum + score.picks.length, 0);
  const review = scores.find(score => score.id === active.id && score.pages.length) ?? scores.find(score => score.pages.length);
  const shown = review?.pages.find(page => page.number === active.page) ?? review?.pages[0];

  function discard(score: Score) { score.source.close(); sources.current.delete(score.source); }
  async function add(files: File[]) {
    if (busy || !files.length) return;
    if (batch && scores.length + files.length > 5) { setError('Choose up to five scores.'); return; }
    setBusy(true); setStatus('Opening score files…'); setError('');
    const added: Score[] = [];
    let failed = false;
    for (const file of batch ? files : files.slice(0, 1)) {
      try {
        if (file.size > 15 * 1024 * 1024 || (!batch && file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name))) throw new Error();
        const source = await openScore(file);
        if (!alive.current) { source.close(); return; }
        sources.current.add(source);
        added.push({ id: ++sequence.current, source, picks: source.pages === 1 ? [1] : [], pages: [] });
      } catch { failed = true; }
    }
    if (!alive.current) return;
    if (added.length) {
      if (!batch) scores.forEach(discard);
      setScores(batch ? [...scores, ...added] : added);
    }
    setBusy(false); setStatus('');
    if (failed) setError(batch ? 'One or more scores could not be opened. Choose readable JPG, PNG or PDF files up to 15 MB.' : 'Choose an unlocked PDF up to 15 MB.');
  }

  function toggle(id: number, page: number) {
    setStatus(''); setError('');
    setScores(current => current.map(score => {
      if (score.id !== id) return score;
      const picks = score.picks.includes(page) ? score.picks.filter(n => n !== page) : [...score.picks, page].sort((a,b) => a-b);
      return { ...score, picks, pages: score.pages.filter(item => picks.includes(item.number)) };
    }));
  }

  async function run() {
    if (!ready || busy || abort.current) return;
    const controller = new AbortController(); abort.current = controller;
    let done = scores.reduce((sum, score) => sum + score.pages.length, 0);
    setBusy(true); setProgress(done); setError('');
    try {
      for (const score of scores) for (const number of score.picks) {
        controller.signal.throwIfAborted();
        if (score.pages.some(item => item.number === number)) continue;
        setStatus(`Reading page ${number} of ${score.source.name}…`);
        const canvas = await score.source.draw(number);
        controller.signal.throwIfAborted();
        const reading = await runReading(canvas, number, controller.signal);
        controller.signal.throwIfAborted();
        setScores(current => current.map(item => item.id === score.id ? { ...item, pages: [...item.pages, { number, canvas, reading }].sort((a,b) => a.number-b.number) } : item));
        setProgress(++done);
      }
      setStatus('Review ready.');
    } catch {
      if (alive.current) {
        setStatus(controller.signal.aborted ? 'Review canceled.' : '');
        if (!controller.signal.aborted) setError('A selected page could not be read. Completed pages are still available. Deselect the unreadable page or try a clearer scan.');
      }
    } finally {
      abort.current = null;
      if (alive.current) { setProgress(undefined); setBusy(false); }
    }
  }

  return <section className="score-tool desk-panel" id={mode} aria-label={title} data-tool={mode} data-capability={mode} data-operation={batch ? 'export-score-batch' : 'merge-ordered-pages'}>
    <div className="desk-controls">
      {modeSwitch}
      <div className={`score-drop${scores.length ? ' has-scores' : ''}`} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void add(Array.from(event.dataTransfer.files)); }}>
        <h2>{batch ? 'Add up to five scores' : 'Choose pages from one PDF'}</h2>
        <p>{batch ? 'Review each score separately. JPG, PNG or PDF, up to 15 MB each.' : 'Ordered export follows the source page order. PDF, up to 15 MB.'}</p>
        <input hidden type="file" multiple={batch} accept={batch ? '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png' : '.pdf,application/pdf'} data-tool-input="source" aria-label={batch ? 'Add scores' : 'Choose PDF'} ref={input} onChange={event => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ''; void add(files); }}/>
        <button type="button" className="score-choose" disabled={busy} onClick={() => input.current?.click()}>{batch ? 'Add scores' : scores.length ? 'Change PDF' : 'Choose PDF'}</button>
      </div>
      {scores.map(score => <fieldset className="score-page-picks" key={score.id} data-input-score disabled={busy}>
        <legend>{score.source.name}</legend>
        <div>{Array.from({ length: score.source.pages }, (_, index) => index + 1).map(number => <label key={number}>
          <input type="checkbox" data-page-pick={number} checked={score.picks.includes(number)} disabled={score.picks.length >= 20 && !score.picks.includes(number)} onChange={() => toggle(score.id, number)}/> Page {number}
        </label>)}</div>
        {batch && <button type="button" className="score-remove" onClick={() => { discard(score); setScores(current => current.filter(item => item.id !== score.id)); setStatus(''); setError(''); }}>Remove score</button>}
      </fieldset>)}
      <button type="button" data-tool-primary data-tool-action="primary" className="score-primary" disabled={!ready || busy || complete} onClick={() => void run()}>{batch ? 'Review scores' : 'Review selected pages'}</button>
      <p className="desk-note" data-shipsite-plan>Review runs on this device. Paid downloads are not available at launch.</p>
      <p role="status" className="desk-status">{status}</p>
      {progress !== undefined && <div className="score-progress"><progress aria-label="Selected pages reviewed" value={progress} max={total}/><button type="button" onClick={() => abort.current?.abort()}>Cancel review</button></div>}
      {error && <p role="alert" data-tool-error>{error}</p>}
    </div>
    <div className="desk-review">
      {shown && review ? <div className="score-result" data-tool-output data-tool-result data-state={complete ? 'success' : 'partial'}>
        {batch && <div className="score-review-actions" role="group" aria-label="Scores">{scores.filter(score => score.pages.length).map(score => <button type="button" aria-pressed={review.id === score.id} data-review-score={score.id} key={score.id} onClick={() => setActive({ id: score.id, page: 0 })}>{score.source.name}</button>)}</div>}
        <div className="score-review-actions" role="group" aria-label="Pages">{review.pages.map(page => <button type="button" aria-pressed={shown.number === page.number} data-review-page={page.number} key={page.number} onClick={() => setActive({ id: review.id, page: page.number })}>Page {page.number}</button>)}</div>
        <PageReview key={`${review.id}:${shown.number}`} page={shown}/>
      </div> : <ReviewSpecimen caption={batch ? 'Each score gets its own bar-by-bar review once it has been read.' : 'The selected pages are read in order and reviewed bar by bar.'}/>}
    </div>
  </section>;
}

export function ScoreWorkspaces() {
  return <div className="score-extras" aria-label="More score workflows" role="group"><ScoreWorkspace mode="ordered-pages"/><ScoreWorkspace mode="score-batch"/></div>;
}
