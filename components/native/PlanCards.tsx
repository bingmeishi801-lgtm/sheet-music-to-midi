'use client';

import { useState } from 'react';
import { CopyText } from './CopyText';
import type { PageCta } from '../../lib/content';
import type { UiStrings } from '../../lib/ui-strings';

type Item = { title: string; body: string };

export function PlanCards({ items, yearlyNote, free, t }: { items: Item[]; yearlyNote: string; free?: PageCta; t: UiStrings }) {
  const [yearly, setYearly] = useState(false);
  const tiers = new Map<string, Item[]>();
  for (const item of items) tiers.set(item.title, [...(tiers.get(item.title) ?? []), item]);

  const upcomingPlans = [...tiers].filter(([, variants]) => variants.length > 1).map(([title]) => title);

  return <>
    <div className="billing-choice">
      <fieldset><legend>{t.billingPeriod}</legend>
        <label><input type="radio" name="billing-period" checked={!yearly} onChange={() => setYearly(false)}/>{t.billingMonthly}</label>
        <label><input type="radio" name="billing-period" checked={yearly} onChange={() => setYearly(true)}/>{t.billingYearly}</label>
      </fieldset>
      {yearly && <p>{yearlyNote}</p>}
    </div>
    {upcomingPlans.length > 0 && <p className="plan-availability">{upcomingPlans.join(' and ')}: {t.billingNotAvailable}</p>}
    <div className="plan-shelf">
      {Array.from(tiers, ([title, variants]) => {
        const item = variants[yearly && variants.length > 1 ? 1 : 0];
        const display = /^(\$[\d.,]*\d)([^.]*?(?:\$\d+\.\d+ yearly)?)(?:\.\s+)(.+)$/.exec(item.body);
        const annual = yearly && display?.[2].match(/billed (\$[\d.,]+) yearly/);
        return <article key={title} className="plan-tile">
          <h3>{title}</h3>
          {display ? <><p className="plan-benefit"><CopyText text={display[3]}/></p><p className="plan-price"><strong>{annual?.[1] ?? display[1]}</strong>{annual ? <> yearly <small>({display[1]} a month equivalent)</small></> : display[2] && <> {display[2].trim()}</>}</p></> : <p><CopyText text={item.body}/></p>}
          {variants.length === 1 && free && <a className="score-button" href={free.href}>{free.label}</a>}
        </article>;
      })}
    </div>
  </>;
}
