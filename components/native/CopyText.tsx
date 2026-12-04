import { Fragment } from 'react';

/** Render approved prose without interpreting HTML or executable URLs. */
export function CopyText({ text }: { text?: string }) {
  return <>{(text ?? '').split(/(\[[^\]\n]+\]\((?:https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*|#[^\s)]+|mailto:[^\s)]+)\))/g).map((part, index) => {
    const link = /^\[([^\]]+)\]\((.+)\)$/.exec(part);
    return link && !link[2].includes('\\') ? <a key={index} href={link[2]}>{link[1]}</a> : <Fragment key={index}>{part}</Fragment>;
  })}</>;
}
