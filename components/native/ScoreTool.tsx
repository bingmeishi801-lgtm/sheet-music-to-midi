'use client';

import { useEffect, useRef, useState } from 'react';
import type { scoreStrings } from '../../lib/ui-strings';
import { openScore, isPdf, orient, preloadPdf, type Reading, type ScoreSource } from '../../lib/score/browser';
import { nativeCapabilityRunners } from '../../lib/capabilities';
import { finishJob, inputFormat, reportEvent, settleJob, startJob } from '../../lib/site-events';
import { ScorePlayback } from './ScorePlayback';

const tool = 'single-page';
const operation = 'recognize-piano-page' as const;
import { encodeMidi } from '../../lib/score/midi.mjs';

type Stage = 'empty' | 'loading' | 'ready' | 'reading' | 'complete' | 'error';
export function ScoreTool({ strings: t }: { strings: typeof scoreStrings }) {
  const [stage, setStage] = useState<Stage>('empty');
  const [source, setSource] = useState<ScoreSource>();
  const [pdfName, setPdfName] = useState<string>();
  const [page, setPage] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [picture, setPicture] = useState('');
  const [result, setResult] = useState<Reading>();
  const [measure, setMeasure] = useState(1);
  const [message, setMessage] = useState('');
  const [exampleError, setExampleError] = useState('');
  const [drag, setDrag] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const raster = useRef<HTMLCanvasElement | null>(null);
  const raw = useRef<HTMLCanvasElement | null>(null);
  const job = useRef<AbortController | null>(null);
  const ticket = useRef(0);
  const pending = useRef<Promise<HTMLCanvasElement> | null>(null);
  const selectedPage = useRef(1);
  const opened = useRef<ScoreSource | null>(null);
  useEffect(() => () => { ticket.current++; job.current?.abort(); opened.current?.close(); }, []);
  useEffect(() => { void preloadPdf().catch(() => {}); }, []);
  const busy = stage === 'loading' || stage === 'reading';

  function show(canvas: HTMLCanvasElement, turns: number) {
    raster.current = orient(canvas, turns);
    setPicture(raster.current.toDataURL('image/png'));
  }
  async function select(s: ScoreSource, n: number, token: number) {
    selectedPage.current = n;
    setPage(n); setRotation(0);
    const render = s.draw(n);
    pending.current = render;
    const c = await render;
    if (token !== ticket.current) return;
    raw.current = c;
    show(c, 0);
    if (!job.current) setStage('ready');
    reportEvent('input_ready', { tool });
  }
  function resetReading() { setResult(undefined); setMeasure(1); setMessage(''); }
  async function load(file?: File) {
    if (!file) return;
    finishJob(tool, 'another');
    setExampleError('');
    const token = ++ticket.current;
    job.current?.abort(); opened.current?.close(); opened.current = null;
    job.current = null; pending.current = null;
    raw.current = raster.current = null;
    setSource(undefined); setPdfName(isPdf(file) ? file.name : undefined); setPage(1); setPicture(''); resetReading(); setStage('loading');
    try {
      const s = await openScore(file);
      if (token !== ticket.current) { s.close(); return; }
      opened.current = s; setSource(s);
      await select(s, 1, token);
    } catch { if (token === ticket.current) setStage('error'); }
  }
  async function loadExample() {
    setExampleError('');
    const token = ticket.current;
    try {
      const response = await fetch('/examples/minuet-in-g.png');
      if (!response.ok) throw new Error();
      const image = await response.blob();
      if (token !== ticket.current || !picker.current) return;
      const files = new DataTransfer();
      files.items.add(new File([image], 'minuet-in-g.png', { type: 'image/png' }));
      picker.current.files = files.files;
      await load(files.files[0]);
    } catch {
      if (token === ticket.current) {
        setExampleError('Could not load the example score. Try again or choose a file.');
      }
    }
  }

  async function switchPage(n: number) {
    if (!source || n === selectedPage.current) return;
    finishJob(tool, 'adjust');
    job.current?.abort(); job.current = null;
    const token = ++ticket.current;
    raw.current = raster.current = null;
    setPicture(''); resetReading(); setStage('loading');
    try { await select(source, n, token); }
    catch { if (token === ticket.current) setStage('error'); }
  }
  async function convert() {
    if (job.current) return;
    if (!pending.current) { choose.current?.focus(); return; }
    const token = ticket.current;
    const n = selectedPage.current;
    const render = pending.current;
    const controller = new AbortController();
    job.current = controller;
    resetReading(); setStage('reading');
    startJob(tool, inputFormat(opened.current?.name ?? ''));
    try {
      const canvas = raster.current ?? await render;
      if (controller.signal.aborted || token !== ticket.current) return;
      const reading = await nativeCapabilityRunners[operation](canvas, n, controller.signal);
      if (!controller.signal.aborted) {
        setResult(reading); setStage('complete');
        settleJob(tool, 'ok');
      }
    } catch {
      if (!controller.signal.aborted) { setStage('error'); settleJob(tool, 'error'); }
    }
    finally { if (job.current === controller) job.current = null; }
  }
  function cancel() {
    settleJob(tool, 'stopped');
    if (stage === 'loading') { ++ticket.current; opened.current?.close(); opened.current = null; pending.current = null; setSource(undefined); setPdfName(undefined); }
    job.current?.abort(); job.current = null; setStage(raster.current ? 'ready' : opened.current ? 'loading' : 'empty');
    requestAnimationFrame(() => (raster.current ? primary.current : choose.current)?.focus());
  }
  function download() {
    if (!result || !source) return;
    try {
      const bytes = encodeMidi(result.notes, result.duration);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }));
      const link = document.createElement('a'); link.href = url;
      link.download = `${source.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} -]/gu, '_').slice(0, 100)}-page-${page}.mid`;
      link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 15_000); setMessage(t.saved);
      finishJob(tool, 'download');
      reportEvent('export', { tool, format: 'midi' });
    } catch { setMessage(t.downloadError); }
  }
  const selected = result?.measures.find(m => m.number === measure);
  const crop = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!selected || !crop.current || !raster.current) return;
    const [x, y, width, height] = selected.box;
    const output = crop.current;
    output.width = width; output.height = height;
    output.getContext('2d')?.drawImage(raster.current, x, y, width, height, 0, 0, width, height);
  }, [selected]);
  return <section id="choose-your-page" className="score-tool" aria-label={t.title} data-tool="single-page" data-capability="single-page" data-operation={operation} data-state={stage}>
    
    <div className={`score-drop${source ? ' has-file' : ''}${drag ? ' is-dragging' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); void load(e.dataTransfer.files[0]); }}>
      {!source && <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 20v6h22v-6M16 22V5m-6 6 6-6 6 6"/></svg>}
      <h2>{source?.name ?? pdfName ?? t.drop}</h2>
      <input id="score-file" ref={picker} hidden aria-label={t.choose} type="file" accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf" data-tool-input="source" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void load(file); }}/>
      <button ref={choose} className="score-choose" type="button" onClick={() => picker.current?.click()}>{source ? t.changeFile : t.choose}</button>
      {!source && <p>{t.formats}</p>}
    </div>
    {(source || pdfName) && <div className="score-source">
      {pdfName && <label>{t.page} <select data-page-picker disabled={!source} value={source ? page : ""} onChange={e => void switchPage(Number(e.target.value))}>{source ? Array.from({ length: source.pages }, (_, i) => <option key={i} value={i + 1}>Page {i + 1}</option>) : <option value="">{stage === "error" ? "PDF unavailable" : "Reading PDF page list…"}</option>}</select></label>}
      {picture && <><div className="score-preview"><img src={picture} alt={t.preview}/></div><details><summary>{t.options}</summary><button type="button" disabled={busy} onClick={() => { if (!raw.current) return; finishJob(tool, 'adjust'); const n = (rotation + 1) % 4; setRotation(n); show(raw.current, n); resetReading(); setStage('ready'); }}>{t.rotate}</button></details></>}
    </div>}
    <button className="score-primary" type="button" data-tool-action="primary" data-tool-primary ref={primary} aria-disabled={!source || stage === 'reading' || stage === 'error'} onClick={() => void convert()}>{stage === 'reading' ? t.reading : source ? t.run : stage === 'loading' ? t.loading : t.wait}</button>
    {!busy && !result && <p className="score-result-hint">{t.resultHint}</p>}
    {busy && <div className="score-progress"><p role="status">{stage === 'loading' ? pdfName && !source ? 'Reading PDF page list…' : t.loading : t.reading}</p><progress aria-label={stage === 'loading' ? t.loading : t.reading} max={2} value={stage === 'loading' ? 0 : 1}/><button type="button" onClick={cancel}>{t.cancel}</button></div>}
    {stage === 'error' && <p role="alert" data-tool-error>{t.invalid}</p>}
    {result && <div data-tool-result data-tool-output data-state="success" className="score-result"><div className="score-result-heading"><div><p role="status">{t.complete}</p><h3>{t.review}</h3></div><button type="button" data-tool-download onClick={download}>{t.download}</button></div><div className="score-review-grid">
      {selected && <figure className="score-crop" data-source-measure={selected.number}>
        <canvas ref={crop} aria-hidden="true"/>
        <figcaption>{t.page} {selected.page}, {t.measure} {selected.number}</figcaption>
        {selected.count === 0 && <p>{t.noMeasureNotes}</p>}
      </figure>}
      <div><p className="score-review-note">{t.uncertain}</p><ScorePlayback tool={tool} reading={result} measure={measure} onMeasure={setMeasure} strings={t}/></div>
    </div><p role="status">{message}</p></div>}
    <div>
      <button className="score-choose" type="button" data-shipsite-example aria-controls="score-file" disabled={busy} onClick={() => void loadExample()}>Try an example score</button>
      {exampleError && <p role="alert" data-tool-error>{exampleError}</p>}
      <p className="score-result-hint">Minuet in G major (BWV Anh. 114), Christian Petzold. <a href="https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=75">Mutopia Project engraving</a>, public domain (first page).</p>
    </div>
  </section>;
}
