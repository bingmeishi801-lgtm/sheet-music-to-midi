import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '../../lib/ui-strings';
import type { NativeRouteProps } from './registry';
import { CopyText } from './CopyText';

export function TermsPage({ config, content }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return <><SiteHeader brandName={config.brandName} brandLogo={config.brandLogo} nav={config.nav}/><main id="main" tabIndex={-1} className="score-inner terms-page">
    <header className="inner-heading"><h1>{content.h1}</h1><p className="lead"><CopyText text={content.heroText}/></p></header>
    <div className="terms-folio">
      <nav aria-label={t.contents} className="terms-index"><strong>{t.contents}</strong><ul>{content.sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ul></nav>
      <div className="terms-reading">{content.sections.map(section => <section id={section.id} key={section.id}><h2>{section.title}</h2><p><CopyText text={section.body}/></p></section>)}<a href="/">{t.converterLink}</a></div>
    </div>
  </main><SiteFooter brandName={config.brandName} footerNote={config.footerNote} footerGroups={config.footerGroups}/></>;
}
