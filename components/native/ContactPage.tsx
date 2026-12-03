import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import type { NativeRouteProps } from './registry';
import { uiStringsFor } from '../../lib/ui-strings';
import { ContactForm } from './ContactForm';
import { CopyText } from './CopyText';

export function ContactPage({ config, content }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return <>
    <SiteHeader brandName={config.brandName} brandLogo={config.brandLogo} nav={config.nav}/>
    <main id="main" tabIndex={-1} className="score-inner contact-page">
      <header className="inner-heading"><h1>{content.h1}</h1><p className="lead"><CopyText text={content.heroText}/></p></header>
      <div className="contact-workspace">
        <ContactForm t={t}/>
        <div className="contact-notes">{content.sections?.map(section => <section key={section.id} id={section.id}>
          <h2>{section.title}</h2><p><CopyText text={section.body}/></p>
          {section.items?.length ? <ul>{section.items.map(item => <li key={item.title}><strong>{item.title}</strong> <CopyText text={item.body}/></li>)}</ul> : null}
        </section>)}<a href="/">{t.converterLink}</a></div>
      </div>
    </main>
    <SiteFooter brandName={config.brandName} footerNote={config.footerNote} footerGroups={config.footerGroups}/>
  </>;
}
