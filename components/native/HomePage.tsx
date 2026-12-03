import type { NativeRouteProps } from './registry';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { CopyText } from './CopyText';
import { ConverterDesk } from './ConverterDesk';
import { scoreStrings } from '../../lib/ui-strings';

// The tool owns #choose-your-page, so the guide chapter of the same name gets its own id.
const chapterId = (id: string) => id === 'choose-your-page' ? 'guide-choose-your-page' : id;
const pad = (n: number) => String(n).padStart(2, '0');

export function HomePage({ content, config }: NativeRouteProps) {
  const chapters = content.sections ?? [];
  const cta = content.ctas?.[0];
  return <><SiteHeader config={config}/><main id="main" tabIndex={-1}>
    <div className="score-stage"><div className="score-wrap">
      <h1>{content.h1}</h1>
      <p className="score-lead"><CopyText text={content.heroText}/></p>
      <ConverterDesk/>
    </div></div>

    <div className="guide"><div className="score-wrap guide-grid">
      <nav className="guide-index" aria-label="Guide">
        <p className="guide-kicker">Guide</p>
        <ol>{chapters.map((section, i) => <li key={section.id}><a href={`#${chapterId(section.id)}`}><span>{pad(i + 1)}</span>{section.title}</a></li>)}
          {content.faq?.length ? <li><a href="#questions"><span>{pad(chapters.length + 1)}</span>{scoreStrings.questions}</a></li> : null}</ol>
      </nav>
      <div className="guide-body">
        {chapters.map((section, i) => <section key={section.id} id={chapterId(section.id)} className="guide-chapter">
          <header><span className="chapter-no">{pad(i + 1)}</span><h2>{section.title}</h2></header>
          <p className="chapter-intro"><CopyText text={section.body}/></p>
          {section.items?.length ? <ul className="chapter-points">{section.items.map(item => <li key={item.title}><strong>{item.title}</strong><p><CopyText text={item.body}/></p></li>)}</ul> : null}
          {section.steps?.length ? <ol className="chapter-points chapter-steps">{section.steps.map(step => <li key={step.title}><strong>{step.title}</strong><p><CopyText text={step.body}/></p></li>)}</ol> : null}
        </section>)}
        {content.faq?.length ? <section id="questions" className="guide-chapter">
          <header><span className="chapter-no">{pad(chapters.length + 1)}</span><h2>{scoreStrings.questions}</h2></header>
          <div className="guide-faq">{content.faq.map(item => <details key={item.question}><summary>{item.question}</summary><p><CopyText text={item.answer}/></p></details>)}</div>
        </section> : null}
        {cta && <p className="guide-cta"><a className="score-button" href={cta.href}>{cta.label}</a></p>}
      </div>
    </div></div>
  </main><SiteFooter config={config}/></>;
}
