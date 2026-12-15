import { marked } from 'marked';

/** Render admin-written markdown. Raw HTML is escaped so posts can't inject scripts. */
export function renderMarkdown(src: string): string {
  const escaped = src.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = marked.parse(escaped, { async: false, gfm: true, breaks: false }) as string;
  // Drop javascript: links that markdown link syntax could still produce.
  return html.replace(/href="\s*javascript:[^"]*"/gi, 'href="#"');
}
