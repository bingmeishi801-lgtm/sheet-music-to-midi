import type { NativeRouteProps } from './registry';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { CopyText } from './CopyText';
import { ConverterDesk } from './ConverterDesk';
import { scoreStrings } from '../../lib/ui-strings';

// The tool owns #choose-your-page, so the guide chapter of the same name gets its own id.
const chapterId = (id: string) => id === 'choose-your-page' ? 'guide-choose-your-page' : id;
const pad = (n: number) => String(n).padStart(2, '0');
const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
const CLOSING = 'back-to-converter';

export function HomePage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const closing = sections.find(section => section.id === CLOSING);
  const chapters = sections.filter(section => section.id !== CLOSING);
  const steps = chapters.slice(0, 3);
  const cta = content.ctas?.[0];
  const hasFaq = Boolean(content.faq?.length);
  return <><SiteHeader config={config}/><main id="main" tabIndex={-1}>
    <div className="score-stage">
      <img className="hero-art" src="/images/lacquer/hero.webp" alt="" width={1536} height={1024} fetchPriority="high" decoding="async"/>
      <div className="score-wrap">
        <h1>{content.h1}</h1>
        <p className="score-lead"><CopyText text={content.heroText}/></p>
        <ConverterDesk/>
      </div>
    </div>

    {steps.length ? <section className="steps-band" aria-labelledby="steps-title"><div className="score-wrap">
      <p className="band-kicker" id="steps-title">How it works</p>
      <div className="steps-art"><img src="/images/lacquer/overhead.webp" alt="" width={1536} height={1024} loading="lazy" decoding="async"/></div>
      <ol className="steps-list">{steps.map((section, i) => <li key={section.id}>
        <a href={`#${chapterId(section.id)}`}><span className="step-no">{i + 1}</span><strong>{section.title}</strong></a>
        <p><CopyText text={firstSentence(section.body)}/></p>
      </li>)}</ol>
    </div></section> : null}

    <div className="guide"><div className="score-wrap">
      <nav className="guide-index" aria-label="Guide">
        <ol>{chapters.map((section, i) => <li key={section.id}><a href={`#${chapterId(section.id)}`}><span>{pad(i + 1)}</span>{section.title}</a></li>)}
          {hasFaq ? <li><a href="#questions"><span>{pad(chapters.length + 1)}</span>{scoreStrings.questions}</a></li> : null}</ol>
      </nav>
      <div className="guide-grid">
        <div className="guide-body">
          {chapters.map((section, i) => <section key={section.id} id={chapterId(section.id)} className="guide-chapter">
            <header><span className="chapter-no">{pad(i + 1)}</span><h2>{section.title}</h2></header>
            <p className="chapter-intro"><CopyText text={section.body}/></p>
            {section.items?.length ? <ul className="chapter-points">{section.items.map(item => <li key={item.title}><strong>{item.title}</strong><p><CopyText text={item.body}/></p></li>)}</ul> : null}
            {section.steps?.length ? <ol className="chapter-points chapter-steps">{section.steps.map(step => <li key={step.title}><strong>{step.title}</strong><p><CopyText text={step.body}/></p></li>)}</ol> : null}
          </section>)}
          {hasFaq ? <section id="questions" className="guide-chapter">
            <header><span className="chapter-no">{pad(chapters.length + 1)}</span><h2>{scoreStrings.questions}</h2></header>
            <div className="guide-faq">{content.faq!.map(item => <details key={item.question}><summary>{item.question}</summary><p><CopyText text={item.answer}/></p></details>)}</div>
          </section> : null}
        </div>
        <figure className="guide-art"><img src="/images/lacquer/hammers.webp" alt="" width={742} height={916} loading="lazy" decoding="async"/></figure>
      </div>
    </div></div>

    <section className="closing-band" id={closing ? CLOSING : undefined}>
      <img className="closing-art" src="/images/lacquer/lid.webp" alt="" width={1536} height={1024} loading="lazy" decoding="async"/>
      <div className="score-wrap closing-copy">
        {closing ? <><h2>{closing.title}</h2><p><CopyText text={closing.body}/></p></> : null}
        {cta ? <a className="score-button" href={cta.href}>{cta.label}</a> : null}
      </div>
    </section>
  </main><SiteFooter config={config}/></>;
}
