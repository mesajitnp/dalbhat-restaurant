import { marked } from 'marked';

const SAFE_URL = /^(https?:|mailto:|tel:|\/(?!\/)|#|\.{0,2}\/)/i;

function decodeEntities(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(colon|tab|newline|amp|quot|apos|lt|gt);/gi, (_, n: string) =>
      ({ colon: ':', tab: '\t', newline: '\n', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' })[n.toLowerCase()]!,
    );
}

/** Allow only web, mail, phone and same-site links. Blocks javascript:, data: and friends, however they are spelled. */
export function isSafeUrl(url: string) {
  // Browsers ignore control characters and whitespace inside the scheme, so do the same before checking.
  const cleaned = decodeEntities(url).replace(/[\u0000- \u007f-\u009f]/g, '');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) return SAFE_URL.test(cleaned) || !cleaned.includes(':');
  return SAFE_URL.test(cleaned);
}

/** Render admin-written markdown. Raw HTML is escaped and unsafe links removed, so posts can't inject scripts. */
export function renderMarkdown(src: string): string {
  const escaped = src.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = marked.parse(escaped, { async: false, gfm: true, breaks: false }) as string;
  return html
    .replace(/\s(href|src)="([^"]*)"/gi, (_, attr: string, url: string) => (isSafeUrl(url) ? ` ${attr}="${url}"` : ` ${attr}="#"`))
    .replace(/<a /g, '<a rel="nofollow noopener" ');
}
