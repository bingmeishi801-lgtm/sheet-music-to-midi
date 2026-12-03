import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '../../lib/ui-strings';
import type { NativeRouteProps } from './registry';
import { CopyText } from './CopyText';

export function PrivacyPage({ config, content }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return <><SiteHeader brandName={config.brandName} brandLogo={config.brandLogo} nav={config.nav}/><main id="main" tabIndex={-1} className="score-inner privacy-page">
    <header className="inner-heading"><h1>{content.h1}</h1><p className="lead"><CopyText text={content.heroText}/></p></header>
    <div className="privacy-register">{content.sections.map(section => <section key={section.id} id={section.id}>
      <h2>{section.title}</h2><div><p><CopyText text={section.body}/></p>{section.id === 'rights-contact' && <a href="/contact/">{t.contactLink}</a>}{section.id === 'your-files' && <a href="/">{t.converterLink}</a>}</div>
    </section>)}</div>
  </main><SiteFooter brandName={config.brandName} footerNote={config.footerNote} footerGroups={config.footerGroups}/></>;
}
