import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '../../lib/ui-strings';
import type { NativeRouteProps } from './registry';
import { CopyText } from './CopyText';
import { PlanCards } from './PlanCards';

export function PricingPage({ config, content }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return <><SiteHeader brandName={config.brandName} brandLogo={config.brandLogo} nav={config.nav}/><main id="main" tabIndex={-1} className="score-inner pricing-page">
    <header className="inner-heading"><h1>{content.h1}</h1><p className="lead"><CopyText text={content.heroText}/></p></header>
    {content.sections.map(section => <section className="pricing-section" id={section.id} key={section.id}>
      <h2>{section.title}</h2>
      {section.id === 'plans' ? <PlanCards items={section.items ?? []} yearlyNote={section.body} free={content.ctas.find(cta => cta.href === '/' && (!cta.action || cta.action === 'link'))} t={t}/> : <>
        <p>{section.id === 'checkout-note' && <>{t.billingPreview} </>}<CopyText text={section.body}/></p>
        {section.table && <><div className="pricing-table-scroll" role="region" aria-label={section.title} tabIndex={0}><table>
          {section.table.caption && <caption>{section.table.caption}</caption>}
          <thead><tr>{section.table.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{section.table.rows.map((row, i) => <tr key={row.recordKey ?? i}>{row.cells.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell}</th> : <td key={j}>{cell}</td>)}</tr>)}</tbody>
        </table></div>{section.table.lastCheckedAt && <p className="inner-meta">{t.lastChecked}: <time dateTime={section.table.lastCheckedAt}>{new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(section.table.lastCheckedAt))}</time></p>}</>}
        {section.id === 'faq' && content.faq?.map(entry => <details className="pricing-question" key={entry.question}><summary>{entry.question}</summary><p><CopyText text={entry.answer}/></p></details>)}
      </>}
    </section>)}
  </main><SiteFooter brandName={config.brandName} footerNote={config.footerNote} footerGroups={config.footerGroups}/></>;
}
