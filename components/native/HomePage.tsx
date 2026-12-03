import type { NativeRouteProps } from './registry';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { CopyText } from './CopyText';
import { ConverterDesk } from './ConverterDesk';
import { ReadingSpecimen } from './ReadingSpecimen';
import { guideStrings as g, scoreStrings } from '../../lib/ui-strings';

type Section = NonNullable<NativeRouteProps['content']['sections']>[number];
type Point = { title: string; body: string };

// The tool owns #choose-your-page, so the guide chapter of the same name gets its own id.
const chapterId = (id: string) => id === 'choose-your-page' ? 'guide-choose-your-page' : id;
const pad = (n: number) => String(n).padStart(2, '0');
const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
const pointsOf = (section: Section): Point[] => (section.steps?.length ? section.steps : section.items) ?? [];
const countLabel = (section: Section) => section.steps?.length ? g.steps(section.steps.length) : g.points(pointsOf(section).length);
const CLOSING = 'back-to-converter';
const LONGER = 'more-than-one-page';
const WATCH = 'limits';

// Pictures for the three walkthrough chapters: one for the overview card and
// one beside the chapter itself. 'specimen' draws the score-over-MIDI example.
const CARD_ART = ['desk', 'keys', 'overhead'];
const CHAPTER_ART = ['score', 'specimen', 'keys-top'];
const art = (name: string, width = 1536, height = 1024) =>
  <img src={`/images/lacquer/${name}.webp`} alt="" width={width} height={height} loading="lazy" decoding="async" />;

// Small drawings of the notation each "where recognition can miss" point is about.
function Glyph({ title }: { title: string }) {
  const staff = (lines: number[], x2 = 70) => lines.map(y => <line key={y} x1={2} x2={x2} y1={y} y2={y} />);
  let body;
  if (/repeat|ending/i.test(title)) body = <>
    {staff([18, 24, 30, 36, 42])}
    <path className="glyph-thin" d="M8 10 V4 H44 V10" /><text x={11} y={13}>1.</text>
    <circle cx={50} cy={27} r={2} /><circle cx={50} cy={33} r={2} />
    <line className="glyph-bar" x1={56} x2={56} y1={18} y2={42} /><line className="glyph-heavy" x1={62} x2={62} y1={18} y2={42} />
  </>;
  else if (/voice/i.test(title)) body = <>
    {staff([18, 24, 30, 36, 42])}
    <ellipse className="glyph-open" cx={16} cy={39} rx={5} ry={3.6} transform="rotate(-20 16 39)" />
    <line className="glyph-thin" x1={11.5} x2={11.5} y1={39} y2={55} />
    {[[30, 24], [44, 21], [58, 24]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx={5} ry={3.6} transform={`rotate(-20 ${x} ${y})`} /><line className="glyph-thin" x1={x + 4.5} x2={x + 4.5} y1={y} y2={4} /></g>)}
    <line className="glyph-beam" x1={34} x2={63} y1={4} y2={4} />
  </>;
  else if (/ornament|grace|turn/i.test(title)) body = <>
    {staff([22, 28, 34, 40, 46])}
    <path className="glyph-turn" d="M20 12 C 20 4, 30 4, 34 11 C 38 18, 48 18, 48 10" />
    <ellipse cx={34} cy={37} rx={5} ry={3.6} transform="rotate(-20 34 37)" />
    <line className="glyph-thin" x1={38.5} x2={38.5} y1={37} y2={20} />
  </>;
  else body = <>
    {staff([20, 28, 36, 44])}
    <path className="glyph-thin" d="M4 9 C 12 1, 18 15, 26 7 S 40 3, 48 9 S 60 13, 68 6" />
    <text x={14} y={31}>0</text><text x={32} y={39}>2</text><text x={50} y={31}>3</text>
  </>;
  return <svg className="guide-glyph" viewBox="0 0 72 56" aria-hidden="true">{body}</svg>;
}

export function HomePage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const closing = sections.find(section => section.id === CLOSING);
  const chapters = sections.filter(section => section.id !== CLOSING);
  const walkthrough = chapters.slice(0, 3);
  const longer = chapters.find(section => section.id === LONGER);
  const trouble = chapters.slice(3).filter(section => section !== longer);
  const cta = content.ctas?.[0];
  const faq = content.faq ?? [];
  return <><SiteHeader config={config}/><main id="main" tabIndex={-1}>
    <div className="score-stage">
      <img className="hero-art" src="/images/lacquer/hero.webp" alt="" width={1536} height={1024} fetchPriority="high" decoding="async"/>
      <div className="score-wrap">
        <h1>{content.h1}</h1>
        <p className="score-lead"><CopyText text={content.heroText}/></p>
        <ConverterDesk/>
      </div>
    </div>

    {walkthrough.length ? <section className="guide-programme" aria-labelledby="guide-title"><div className="score-wrap">
      <div className="guide-head"><p className="guide-kicker">{g.kicker}</p><h2 id="guide-title">{g.title}</h2></div>
      <ol className="guide-cards">{walkthrough.map((section, i) => <li key={section.id}>
        <a href={`#${chapterId(section.id)}`}>
          <figure>{art(CARD_ART[i % CARD_ART.length])}</figure>
          <span className="guide-no">{pad(i + 1)}</span>
          <strong>{section.title}</strong>
          <p><CopyText text={firstSentence(section.body)}/></p>
          <span className="guide-more">{countLabel(section)} <span aria-hidden="true">↓</span></span>
        </a>
      </li>)}</ol>
    </div></section> : null}

    {walkthrough.map((section, i) => {
      const picture = CHAPTER_ART[i % CHAPTER_ART.length];
      return <section key={section.id} id={chapterId(section.id)} className={`guide-chapter${i % 2 ? ' is-flip' : ''}`}><div className="score-wrap guide-chapter-grid">
        {picture === 'specimen'
          ? <ReadingSpecimen caption={g.specimen} label={g.specimenLabel}/>
          : <figure className="guide-chapter-art">{art(picture)}</figure>}
        <div className="guide-chapter-copy">
          <p className="guide-chapter-no">{pad(i + 1)}<small>/{pad(walkthrough.length)}</small></p>
          <h2>{section.title}</h2>
          <p className="guide-intro"><CopyText text={section.body}/></p>
          {pointsOf(section).length ? <ol className="guide-steps">{pointsOf(section).map(point => <li key={point.title}>
            <h3>{point.title}</h3><p><CopyText text={point.body}/></p>
          </li>)}</ol> : null}
        </div>
      </div></section>;
    })}

    {trouble.length ? <div className="guide-trouble"><div className="score-wrap">
      {trouble.map(section => section.id === WATCH
        ? <section key={section.id} id={chapterId(section.id)} className="guide-trouble-part guide-watch-part">
          <div className="guide-watch-head"><p className="guide-kicker">{g.watchFor}</p><h2>{section.title}</h2><p className="guide-intro"><CopyText text={section.body}/></p></div>
          <ul className="guide-watch">{pointsOf(section).map(point => <li key={point.title}>
            <Glyph title={point.title}/>
            <div><strong>{point.title}</strong><p><CopyText text={point.body}/></p></div>
          </li>)}</ul>
        </section>
        : <section key={section.id} id={chapterId(section.id)} className="guide-trouble-part">
          <div className="guide-trouble-head"><h2>{section.title}</h2><p className="guide-intro"><CopyText text={section.body}/></p></div>
          <div className="guide-fixes">
            <div className="guide-fixes-head" aria-hidden="true"><span>{g.ifYouSee}</span><span>{g.whatToChange}</span></div>
            <ul>{pointsOf(section).map(point => <li key={point.title}>
              <strong>{point.title}</strong><p><CopyText text={point.body}/></p>
            </li>)}</ul>
          </div>
        </section>)}
    </div></div> : null}

    {longer ? <section className="guide-longer" id={chapterId(longer.id)}>
      <figure className="guide-longer-art">{art('pages', 2172, 724)}</figure>
      <div className="score-wrap guide-longer-grid">
        <div className="guide-longer-copy">
          <h2>{longer.title}</h2>
          <p className="guide-intro"><CopyText text={longer.body}/></p>
        </div>
        {pointsOf(longer).length ? <ul className="guide-longer-items">{pointsOf(longer).map(point => <li key={point.title}>
          <strong>{point.title}</strong><p><CopyText text={point.body}/></p>
        </li>)}</ul> : null}
      </div>
    </section> : null}

    {faq.length ? <section className="guide-faq" id="questions"><div className="score-wrap">
      <h2>{scoreStrings.questions}</h2>
      <div className="guide-qa">{faq.map(item => <div key={item.question}><h3>{item.question}</h3><p><CopyText text={item.answer}/></p></div>)}</div>
    </div></section> : null}

    <section className="guide-closing" id={closing ? CLOSING : undefined}><div className="score-wrap"><div className="guide-closing-card">
      <div className="guide-closing-copy">
        {closing ? <><h2>{closing.title}</h2><p><CopyText text={closing.body}/></p></> : null}
        {cta ? <a className="score-button" href={cta.href}>{cta.label}</a> : null}
      </div>
      <figure>{art('hammers', 742, 916)}</figure>
    </div></div></section>
  </main><SiteFooter config={config}/></>;
}
