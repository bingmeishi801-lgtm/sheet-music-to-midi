import type { NativeRouteProps } from './registry';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { CopyText } from './CopyText';
import { ScoreTool } from './ScoreTool';
import { scoreStrings } from '../../lib/ui-strings';

export function HomePage({ content, config }: NativeRouteProps) {
  return <><SiteHeader brandName={config.brandName} brandLogo={config.brandLogo} nav={config.nav}/><main id="main" tabIndex={-1}>
    <div className="score-stage"><div className="score-wrap"><h1>{content.h1}</h1><p className="score-lead"><CopyText text={content.heroText}/></p><ScoreTool strings={scoreStrings}/></div></div>
    <div className="score-wrap score-guide">{content.sections?.map(section => <section key={section.id} id={section.id === "choose-your-page" ? undefined : section.id}><h2>{section.title}</h2><p><CopyText text={section.body}/></p>{section.items?.length ? <ul>{section.items.map(item => <li key={item.title}><strong>{item.title}</strong><p><CopyText text={item.body}/></p></li>)}</ul> : null}
      {section.steps?.length ? <ol>{section.steps.map(step => <li key={step.title}><strong>{step.title}</strong><p><CopyText text={step.body}/></p></li>)}</ol> : null}
    </section>)}
    {content.faq?.length ? <section><h2>{scoreStrings.questions}</h2>{content.faq.map(item => <details key={item.question}><summary>{item.question}</summary><p><CopyText text={item.answer}/></p></details>)}</section> : null}
    {content.ctas?.[0] && <p><a href={content.ctas[0].href}>{content.ctas[0].label}</a></p>}</div>
  </main><SiteFooter brandName={config.brandName} footerNote={config.footerNote} footerGroups={config.footerGroups}/></>;
}
