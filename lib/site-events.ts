type QueuedTag = ((...args: unknown[]) => void) & { q?: IArguments[] };
export type MeasurementWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: QueuedTag;
  plausible?: QueuedTag;
  __shipsiteEvents?: { name: string; path: string; at: string }[];
};

type EventName = 'page_view' | 'input_ready' | 'task_start' | 'task_complete' | 'task_failure' | 'result_check' | 'export' | 'offer_view' | 'checkout' | 'task_error' | 'tool_job';

type Tool = 'single-page' | 'ordered-pages' | 'score-batch';
type Next = 'play' | 'download' | 'adjust' | 'retry' | 'another' | 'leave';
type Outcome = 'ok' | 'error' | 'stopped';
const jobs = new Map<Tool, { started: number; fmt: string; outcome?: Outcome; ms?: number }>();

export function inputFormat(name: string) {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext && /^(pdf|png|jpe?g)$/.test(ext) ? ext : '';
}

export function startJob(tool: Tool, fmt: string) {
  finishJob(tool, 'retry');
  jobs.set(tool, { started: performance.now(), fmt });
  reportEvent('task_start', { tool });
}

export function settleJob(tool: Tool, outcome: Outcome) {
  const job = jobs.get(tool);
  if (!job || job.outcome) return;
  job.outcome = outcome;
  job.ms = Math.round(performance.now() - job.started);
  if (outcome === 'ok') reportEvent('task_complete', { tool, ms: job.ms });
  if (outcome === 'error') {
    reportEvent('task_failure', { tool });
    reportEvent('task_error', { tool, reason: 'recognition_failed' });
  }
}

export function finishJob(tool: Tool, next: Next) {
  const job = jobs.get(tool);
  if (!job) return;
  settleJob(tool, 'stopped');
  jobs.delete(tool);
  const props: Record<string, string | number> = { tool, outcome: job.outcome!, ms: job.ms!, lane: 'device', next };
  if (job.fmt) props.fmt = job.fmt;
  if (job.outcome === 'error') props.reason = 'recognition_failed';
  reportEvent('tool_job', props);
}

export function finishJobsOnLeave() {
  for (const tool of jobs.keys()) finishJob(tool, 'leave');
}

export function reportEvent(name: EventName, props: Record<string, string | number | boolean> = {}) {
  const w: MeasurementWindow = window;
  const path = location.pathname;
  (w.__shipsiteEvents ??= []).push({ name, path, at: new Date().toISOString() });
  try {
    const body = new Blob([JSON.stringify({ name, path, props })], { type: 'application/json' });
    const url = '/api/_site/events';
    if (!navigator.sendBeacon?.(url, body)) {
      void fetch(url, { method: 'POST', body, keepalive: true })
        .then(response => response.body?.cancel()).catch(() => {});
    }
  } catch { /* Measurement must never interrupt the tool. */ }
  if (process.env.NEXT_PUBLIC_BUILD_ENV === 'production') {
    try { w.gtag?.('event', name, props); } catch { /* Vendor unavailable. */ }
    try { w.plausible?.(name, { props }); } catch { /* Vendor unavailable. */ }
    try { w.clarity?.('event', name); w.clarity?.('set', 'funnel_step', name); } catch { /* Vendor unavailable. */ }
  }
}
