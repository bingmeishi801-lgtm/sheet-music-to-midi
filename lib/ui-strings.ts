// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  contactEmail: 'Reply email',
  contactMessage: 'Message',
  contactNote: 'Do not include private score files or payment card details.',
  contactSend: 'Send message',
  contactSending: 'Sending your message…',
  contactSent: 'Your message was sent to the site inbox.',
  contactEmpty: 'Enter a message before sending.',
  contactInvalid: 'Check your email address and message, then try again.',
  contactRate: 'Too many messages were sent recently. Please try again later.',
  contactFailed: 'Your message could not be confirmed. Your text is still here. Please try again.',
  converterLink: 'Sheet Music to MIDI converter',
  contactLink: 'Contact the site owner',
  billingPeriod: 'Billing period',
  billingMonthly: 'Monthly',
  billingYearly: 'Yearly',
  billingNotAvailable: 'Not available to buy yet.',
  billingPreview: 'Paid plans are shown for reference. Checkout is not open.',
  lastChecked: 'Last checked',
  lastUpdated: 'Last updated',
  contents: 'On this page',
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

export const chromeStrings = { main: "Main", signIn: "Sign in", skip: "Skip to content" };

export const scoreStrings = {
  noMeasureNotes: 'No notes recognized here. Check the source for missed notes or a rest.',
  play: 'Play', pause: 'Pause', hands: 'Hands', both: 'Both hands', left: 'Left hand', right: 'Right hand', speed: 'Speed', position: 'Position (beats)', audioError: 'Playback could not start. Try Play again.',
  resultHint: 'Review and download your MIDI here after conversion.', questions: 'Common questions', title: 'Choose your page', drop: 'Drop a piano score here', formats: 'JPG, PNG or PDF', choose: 'Choose file', changeFile: 'Change file', wait: 'Add a score to convert' , run: 'Convert this page', loading: 'Loading selected page', reading: 'Reading piano notation', complete: 'Recognition complete', cancel: 'Cancel', page: 'Page', rotate: 'Rotate page', options: 'Page options', preview: 'Selected score page', invalid: 'Could not read this page as a printed piano score. Try a clear JPG, PNG or PDF with both staves in view.', review: 'Review the recognized measures', uncertain: 'Check pitches and timing against the source. Accidentals, rests and repeats may be missing.', measure: 'Measure', download: 'Download MIDI', saved: 'MIDI download started.', downloadError: 'Could not prepare the MIDI. Try downloading again.',
};

// Homepage guide below the converter.
export const guideStrings = {
  kicker: 'How it works',
  title: 'From the page on your stand to a MIDI file',
  steps: (n: number) => `${n} ${n === 1 ? 'step' : 'steps'}`,
  points: (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`,
  watchFor: 'Watch for',
  ifYouSee: 'If you see',
  whatToChange: 'What to change',
  specimen: 'The same two bars on the page and as MIDI notes, lined up by bar number.',
  specimenLabel: 'Example: bars 24 and 25 of a piano score above the same bars as MIDI notes, one track per hand. Bar 24 has a rest, a natural sign, a chord with a low ledger-line note and a tie into bar 25, which changes to three beats.',
};
