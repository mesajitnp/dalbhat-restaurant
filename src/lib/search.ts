// Typo-tolerant menu search. Handles misspellings ("mommo", "chowmin"),
// spacing ("dal bhat" vs "dalbhat"), Nepali names and tags.
import Fuse from 'fuse.js';
import type { MenuItem } from './types';

/** Lowercase, strip accents/punctuation, collapse doubled letters and spaces. */
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

interface Indexed {
  item: MenuItem;
  name: string;
  compact: string;
  extra: string;
}

export function createMenuSearch(items: MenuItem[]) {
  const docs: Indexed[] = items.map((item) => {
    const name = normalize(item.name);
    return {
      item,
      name,
      compact: name.replace(/\s/g, ''),
      extra: normalize(
        [item.name_np ?? '', item.description ?? '', ...(item.tags ?? [])].join(' '),
      ),
    };
  });

  const fuse = new Fuse(docs, {
    keys: [
      { name: 'name', weight: 0.6 },
      { name: 'compact', weight: 0.2 },
      { name: 'extra', weight: 0.2 },
    ],
    threshold: 0.4,
    ignoreLocation: true,
    includeScore: true,
    minMatchCharLength: 2,
  });

  return {
    search(query: string): MenuItem[] {
      const q = normalize(query).slice(0, 60);
      if (!q) return items;
      const words = q.split(' ').filter((w) => w.length > 1);
      // Each word must match something; this avoids "veg momo" returning all of "veg".
      const pattern =
        words.length > 1
          ? { $and: words.map((w) => ({ $or: [{ name: w }, { compact: w }, { extra: w }] })) }
          : q;
      let results = fuse.search(pattern as string);
      if (!results.length && words.length > 1) {
        results = fuse.search(q.replace(/\s/g, ''));
      }
      // Drop weak matches far below the best one (e.g. a word buried in a description).
      const best = results[0]?.score ?? 0;
      return results.filter((r) => (r.score ?? 0) <= best + 0.15).map((r) => r.item.item);
    },
    /** Closest dish names for a "Did you mean" hint when nothing matched. */
    suggest(query: string, max = 3): string[] {
      const q = normalize(query);
      if (q.length < 2) return [];
      const loose = new Fuse(docs, { keys: ['name', 'compact'], threshold: 0.7, ignoreLocation: true });
      return loose.search(q, { limit: max }).map((r) => r.item.item.name);
    },
  };
}
