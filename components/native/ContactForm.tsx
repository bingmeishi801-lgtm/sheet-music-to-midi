'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { UiStrings } from '../../lib/ui-strings';

export function ContactForm({ t }: { t: UiStrings }) {
  const [status, setStatus] = useState<{ text: string; error?: boolean }>({ text: '' });
  const [sending, setSending] = useState(false);
  const pending = useRef(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();
    if (!message) {
      setStatus({ text: t.contactEmpty, error: true });
      form.querySelector('textarea')?.focus();
      return;
    }
    pending.current = true;
    setSending(true);
    setStatus({ text: t.contactSending });
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, message }),
        signal: AbortSignal.timeout(20_000),
      });
      const result = await response.json();
      if (response.ok && result.ok === true) {
        form.reset();
        setStatus({ text: t.contactSent });
      } else {
        const text = response.status === 429 ? t.contactRate : response.status === 400 ? t.contactInvalid : t.contactFailed;
        setStatus({ text, error: true });
      }
    } catch {
      setStatus({ text: t.contactFailed, error: true });
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return <form className="workbench contact-form" data-shipsite-contact action="/api/_site/contact" method="post" onSubmit={send}>
    <label htmlFor="contact-email">{t.contactEmail}</label>
    <input id="contact-email" type="email" name="email" autoComplete="email" maxLength={254} required readOnly={sending} />
    <label htmlFor="contact-message">{t.contactMessage}</label>
    <textarea id="contact-message" name="message" rows={5} maxLength={4000} required readOnly={sending} aria-describedby="contact-note" />
    <p id="contact-note">{t.contactNote}</p>
    <button className="primary" type="submit" aria-disabled={sending ? true : undefined}>{t.contactSend}</button>
    <p data-shipsite-status role="status" aria-live="polite" aria-atomic="true" className={status.error ? 'contact-error' : undefined}>{status.text}</p>
  </form>;
}
