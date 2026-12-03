import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import type { NativeRouteProps } from './registry';
import { CopyText } from './CopyText';

export function AboutPage({ config, content }: NativeRouteProps) {
  return <><SiteHeader brandName={config.brandName} brandLogo={config.brandLogo} nav={config.nav}/><main id="main" tabIndex={-1} className="score-inner about-page">
    <header className="inner-heading"><h1>{content.h1}</h1><p className="lead"><CopyText text={content.heroText}/></p></header>
    <div className="about-flow">{content.sections.map(section => <section key={section.id} id={section.id} className={section.items?.length ? 'about-workflow' : 'about-detail'}>
      <div><h2>{section.title}</h2><p><CopyText text={section.body}/></p></div>
      {section.items?.map(item => <div key={item.title} className="about-track"><h3>{item.title}</h3><p><CopyText text={item.body}/></p></div>)}
    </section>)}</div>
  </main><SiteFooter brandName={config.brandName} footerNote={config.footerNote} footerGroups={config.footerGroups}/></>;
}
