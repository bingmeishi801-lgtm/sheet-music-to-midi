'use client';

import { usePathname } from 'next/navigation';
import type { SiteConfig } from '../../lib/site-config';
import { chromeStrings as t } from '../../lib/ui-strings';

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const path = (currentPath ?? pathname)?.replace(/\/$/, '') || '/';
  return <><a className="score-skip" href="#main">{t.skip}</a><header className="score-header"><div className="score-wrap score-bar">
    <a className="score-brand" href="/">{config.brandLogo && <img className="brand-logo" src={config.brandLogo} alt="" width="36" height="36" />}{config.brandName}</a>
    <nav aria-label={t.main}>{config.nav.map(link => <a key={link.href} href={link.href} aria-current={(link.href.replace(/\/$/, '') || '/') === path ? 'page' : undefined}>{link.label}</a>)}</nav>
  </div></header></>;
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return <footer className="score-footer"><div className="score-wrap score-footer-grid">
    <div><a className="score-brand" href="/">{config.brandName}</a><p>{config.footerNote}</p></div>
    {(config.footerGroups ?? []).map(group => <nav key={group.title} aria-label={group.title}><strong>{group.title}</strong>{group.links.map(link => <a href={link.href} key={link.href}>{link.label}</a>)}</nav>)}
  </div></footer>;
}
