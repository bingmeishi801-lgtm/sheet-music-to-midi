'use client';

import { usePathname } from 'next/navigation';
import type { SiteConfig } from '../../lib/site-config';
import { chromeStrings as t } from '../../lib/ui-strings';

export function SiteHeader({ brandName, brandLogo, nav }: Pick<SiteConfig, 'brandName' | 'brandLogo' | 'nav'>) {
  const path = usePathname()?.replace(/\/$/, '') || '/';
  return <><a className="score-skip" href="#main">{t.skip}</a><header className="score-header"><div className="score-wrap score-bar">
    <a className="score-brand" href="/">{brandLogo && <img src={brandLogo} alt="" width="36" height="36" />}{brandName}</a>
    <nav aria-label={t.main}>{nav.map(link => <a key={link.href} href={link.href} aria-current={(link.href.replace(/\/$/, '') || '/') === path ? 'page' : undefined}>{link.label}</a>)}</nav>
  </div></header></>;
}

export function SiteFooter({ brandName, footerNote, footerGroups }: Pick<SiteConfig, 'brandName' | 'footerNote' | 'footerGroups'>) {
  return <footer className="score-footer"><div className="score-wrap score-footer-grid">
    <div><a className="score-brand" href="/">{brandName}</a><p>{footerNote}</p></div>
    {(footerGroups ?? []).map(group => <nav key={group.title} aria-label={group.title}><strong>{group.title}</strong>{group.links.map(link => <a href={link.href} key={link.href}>{link.label}</a>)}</nav>)}
  </div></footer>;
}
