export type ScoreNote = { pitch: number; start: number; duration: number; hand: "right" | "left"; uncertain?: boolean; measure?: number };
export type Measure = { number: number; page: number; start: number; duration: number; count: number; box: number[] };
export type Reading = { notes: ScoreNote[]; measures: Measure[]; duration: number; width: number; height: number };
export type ScoreSource = { name: string; pages: number; draw: (page: number) => Promise<HTMLCanvasElement>; close: () => void };

const maxEdge = 1850;
function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas_unavailable');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  return { c, ctx };
}
export const isPdf = (file: File) => /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
async function startPdf() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
  const worker = pdfjs.PDFWorker.create({});
  try {
    await worker.promise;
    return { pdfjs, worker };
  } catch (error) {
    worker.destroy();
    throw error;
  }
}

// Keep one worker warm for this tab. Each loading task still owns and releases
// its own document, so changing files does not restart the PDF engine.
let pdfEngine: ReturnType<typeof startPdf> | undefined;
export function preloadPdf() {
  return pdfEngine ??= startPdf().catch(error => {
    pdfEngine = undefined;
    throw error;
  });
}
export async function openScore(file: File): Promise<ScoreSource> {
  if (isPdf(file)) {
    const [{ pdfjs, worker }, data] = await Promise.all([preloadPdf(), file.arrayBuffer()]);
    const task = pdfjs.getDocument({ data, worker, cMapUrl: '/pdfjs/cmaps/', standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/' });
    try {
      const doc = await task.promise;
      return { name: file.name, pages: doc.numPages, close: () => { void task.destroy().catch(() => {}); }, async draw(page) {
        const entry = await doc.getPage(page);
        const size = entry.getViewport({ scale: 1 });
        const viewport = entry.getViewport({ scale: maxEdge / Math.max(size.width, size.height) });
        const { c } = canvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        await entry.render({ canvas: c, viewport }).promise;
        entry.cleanup();
        return c;
      } };
    } catch (e) { await task.destroy().catch(() => {}); throw e; }
  }
  if (!/\.(jpe?g|png)$/i.test(file.name) && !/^image\/(jpeg|png)$/.test(file.type)) throw new Error('unsupported_format');
  const url = URL.createObjectURL(file);
  const image = new Image();
  try { image.src = url; await image.decode(); }
  finally { URL.revokeObjectURL(url); }
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  return { name: file.name, pages: 1, close() {}, async draw() {
    const { c, ctx } = canvas(Math.max(1, Math.round(image.naturalWidth * scale)), Math.max(1, Math.round(image.naturalHeight * scale)));
    ctx.drawImage(image, 0, 0, c.width, c.height); return c;
  } };
}
export function orient(page: HTMLCanvasElement, quarters: number) {
  if (!quarters) return page;
  const { c, ctx } = canvas(quarters % 2 ? page.height : page.width, quarters % 2 ? page.width : page.height);
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(quarters * Math.PI / 2);
  ctx.drawImage(page, -page.width / 2, -page.height / 2);
  return c;
}
export function runReading(page: HTMLCanvasElement, pageNumber: number, signal: AbortSignal): Promise<Reading> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return; }
    const ctx = page.getContext('2d');
    if (!ctx) { reject(new Error('canvas_unavailable')); return; }
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const settle = () => { worker.terminate(); signal.removeEventListener('abort', abort); };
    const abort = () => { settle(); reject(signal.reason); };
    signal.addEventListener('abort', abort, { once: true });
    worker.onerror = () => { settle(); reject(new Error('recognizer_load')); };
    worker.onmessage = ({ data }) => {
      settle();
      if (data.error) reject(new Error(data.error));
      else resolve(data);
    };
    try {
      const { data } = ctx.getImageData(0, 0, page.width, page.height);
      worker.postMessage({ rgba: data, width: page.width, height: page.height, pageNumber }, [data.buffer]);
    } catch (error) { settle(); reject(error); }
  });
}
