'use client';

import { zipSync } from 'fflate';
import { encodeMidi } from '../../lib/score/midi.mjs';
import { useEffect, useRef, useState } from 'react';
import { openScore, runReading, type Reading, type ScoreNote, type ScoreSource } from '../../lib/score/browser';
import { scoreStrings } from '../../lib/ui-strings';
import { ScorePlayback } from './ScorePlayback';

type Mode = 'ordered-pages' | 'score-batch';
const examplesByMode = {
  'score-batch': [
    { file: 'minuet-in-g.pdf', title: 'Minuet in G major (BWV Anh. 114)', composer: 'Christian Petzold', id: 75 },
    { file: 'minuet-in-b-flat.pdf', title: 'Minuet in B-flat major (BWV Anh. 118)', composer: 'Anonymous', id: 1014 },
  ],
  'ordered-pages': [
    { file: 'first-arabesque.pdf', title: 'First Arabesque', composer: 'Claude Debussy', id: 1777 },
  ],
};
type Page = { number: number; reading: Reading; canvas: HTMLCanvasElement };
type Score = { id: number; source: ScoreSource; picks: number[]; pages: Page[] };

function midiName(source: ScoreSource) {
  return `${source.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 100) || 'score'}.mid`;
}

function encodeScore(score: Score) {
  let duration = 0;
  const notes: ScoreNote[] = [];
  for (const { reading } of score.pages) {
    for (const note of reading.notes) notes.push({ ...note, start: note.start + duration });
    duration += reading.duration;
  }
  return encodeMidi(notes, duration);
}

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

export function ScoreWorkspace({ mode, modeSwitch }: { mode: Mode; modeSwitch?: React.ReactNode }) {
  const batch = mode === 'score-batch';
  const pageLimit = batch ? 20 : 10;
  const title = batch ? 'Score batch' : 'Ordered pages';
  const [open, setOpen] = useState(false);
  const [scores, setScores] = useState<Score[]>([]);
  const [active, setActive] = useState({ id: 0, page: 0 });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number>();
  const disclosure = useRef<HTMLDetailsElement>(null);
  const [opening, setOpening] = useState(false);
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
  async function add(selection: File[] | 'example') {
    const example = selection === 'example';
    const count = example ? examplesByMode[mode].length : selection.length;
    if (busy || !count) return;
    if (batch && scores.length + count > 5) { setError('Choose up to five scores.'); return; }
    if (!batch) {
      // Reveal the real workspace immediately, including progress or an error.
      // Do not reopen on completion: the visitor may collapse it while it loads.
      if (disclosure.current) disclosure.current.open = true;
      setOpen(true);
      setOpening(true);
    }
    setBusy(true); setStatus(example ? 'Loading example scores…' : 'Opening score files…'); setError('');
    let files: File[];
    try {
      files = example ? await Promise.all(examplesByMode[mode].map(async ({ file }) => {
        const response = await fetch(`/examples/${file}`);
        if (!response.ok) throw new Error();
        return new File([await response.blob()], file, { type: 'application/pdf' });
      })) : selection;
    } catch {
      if (alive.current) { setOpening(false); setBusy(false); setStatus(''); setError('The example could not be loaded. Please try again or choose your own file.'); }
      return;
    }
    if (!alive.current) return;
    if (example) setStatus('Opening score files…');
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
    setOpening(false); setBusy(false); setStatus('');
    if (failed) setError(batch ? 'One or more scores could not be opened. Choose readable JPG, PNG or PDF files up to 15 MB.' : 'Choose an unlocked PDF up to 15 MB.');
  }

  function pick(id: number, page: number, checked: boolean) {
    setStatus(''); setError('');
    setScores(current => current.map(score => {
      if (score.id !== id) return score;
      if (checked === score.picks.includes(page) || (checked && score.picks.length >= pageLimit)) return score;
      const picks = checked ? [...score.picks, page].sort((a,b) => a-b) : score.picks.filter(n => n !== page);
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

  function download() {
    if (!complete || busy) return;
    try {
      let bytes: Uint8Array<ArrayBuffer>;
      let name: string;
      if (batch) {
        const files: Record<string, Uint8Array> = Object.create(null);
        for (const score of scores) {
          const original = midiName(score.source);
          let entry = original;
          for (let i = 2; Object.hasOwn(files, entry); i++) entry = `${original.slice(0, -4)}-${i}.mid`;
          files[entry] = encodeScore(score);
        }
        bytes = new Uint8Array(zipSync(files));
        name = 'scores.zip';
      } else {
        bytes = encodeScore(scores[0]);
        name = midiName(scores[0].source);
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: batch ? 'application/zip' : 'audio/midi' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
      setError('');
    } catch {
      setError('The download could not be created. Please try again.');
    }
  }

  const workspace = <section className="score-tool" aria-label={title} data-tool={mode} data-capability={mode} data-operation={batch ? 'export-score-batch' : 'merge-ordered-pages'}>
      <p>{batch ? 'Choose up to five scores per batch and up to 20 pages per score.' : 'Choose up to 10 pages from one PDF. Ordered export follows the source page order.'}</p>
      {modeSwitch}
      <div className="score-drop" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void add(Array.from(event.dataTransfer.files)); }}>
        <input hidden type="file" multiple={batch} accept={batch ? '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png' : '.pdf,application/pdf'} data-tool-input="source" aria-label={batch ? 'Add scores' : 'Choose PDF'} ref={input} onChange={event => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ''; void add(files); }}/>
        <button type="button" disabled={busy} onClick={() => input.current?.click()}>{batch ? 'Add scores' : scores.length ? 'Change PDF' : 'Choose PDF'}</button>
      </div>
      <button type="button" data-shipsite-example disabled={busy} onClick={() => void add('example')}>
        {batch ? 'Try two example scores' : 'Try an example PDF'}
      </button>
      <ul className="score-credit" data-shipsite-example-credit>
        <li>Public-domain scores</li>
        {examplesByMode[mode].map(({ id, title, composer }) => <li key={id}>{title} · {composer} · <a href={`https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=${id}`}>Mutopia edition</a></li>)}
      </ul>
      {(batch || (open && !opening)) && scores.map(score => <fieldset className="score-page-picks" key={score.id} data-input-score disabled={busy}>
        <legend>{score.source.name}</legend>
        {batch && <button type="button" onClick={() => { discard(score); setScores(current => current.filter(item => item.id !== score.id)); setStatus(''); setError(''); }}>Remove score</button>}
        <div>{Array.from({ length: score.source.pages }, (_, index) => index + 1).map(number => <label key={number}>
          <input type="checkbox" data-page-pick={batch || (!busy && (score.picks.length < pageLimit || score.picks.includes(number))) ? number : undefined} checked={score.picks.includes(number)} disabled={score.picks.length >= pageLimit && !score.picks.includes(number)} onChange={event => pick(score.id, number, event.currentTarget.checked)}/> Page {number}
        </label>)}</div>
      </fieldset>)}
      <button type="button" data-tool-primary data-tool-action="primary" className="score-primary" disabled={!ready || busy || complete} onClick={() => void run()}>{batch ? 'Review scores' : 'Review selected pages'}</button>
      <p role="status">{status}</p>
      {progress !== undefined && <div><progress aria-label="Selected pages reviewed" value={progress} max={total}/><button type="button" onClick={() => abort.current?.abort()}>Cancel review</button></div>}
      {error && <p role="alert" data-tool-error>{error}</p>}
      {shown && review && <div className="score-result" data-tool-output data-tool-result data-state={complete ? 'success' : 'partial'}>
        {batch && <div className="score-review-actions">{scores.filter(score => score.pages.length).map(score => <button type="button" aria-pressed={review.id === score.id} data-review-score={score.id} key={score.id} onClick={() => setActive({ id: score.id, page: 0 })}>{score.source.name}</button>)}</div>}
        <div className="score-review-actions">{review.pages.map(page => <button type="button" aria-pressed={shown.number === page.number} data-review-page={page.number} key={page.number} onClick={() => setActive({ id: review.id, page: page.number })}>Page {page.number}</button>)}</div>
        {complete && !busy && <button type="button" data-tool-download onClick={download}>{batch ? 'Download ZIP' : 'Download MIDI'}</button>}
        {(open || modeSwitch) && <PageReview key={`${review.id}:${shown.number}`} page={shown}/>}
      </div>}
    </section>;

  return modeSwitch ? workspace : <details ref={disclosure} className="score-extra" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{title}</summary>
    {workspace}
  </details>;
}

export function ScoreWorkspaces() {
  return <div className="score-extras" aria-label="More score workflows" role="group"><ScoreWorkspace mode="ordered-pages"/><ScoreWorkspace mode="score-batch"/></div>;
}
