import { useStore } from '@nanostores/react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createMenuSearch } from '@/lib/search';
import type { Category, MenuItem } from '@/lib/types';
import { $favourites } from '@/stores/cart';
import DishCard from './DishCard';

interface Props {
  categories: Category[];
  items: MenuItem[];
  favouritesOnly?: boolean;
}

export default function MenuExplorer({ categories, items, favouritesOnly = false }: Props) {
  const favs = useStore($favourites);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [onlyFavs, setOnlyFavs] = useState(favouritesOnly);
  const deferred = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);

  const engine = useMemo(() => createMenuSearch(items), [items]);

  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get('q') ?? '');
    const c = params.get('category');
    if (c && categories.some((x) => x.slug === c)) setCategory(c);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(t.tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [categories]);

  // Keep the search shareable in the URL.
  useEffect(() => {
    if (!mounted) return;
    const url = new URL(window.location.href);
    deferred ? url.searchParams.set('q', deferred) : url.searchParams.delete('q');
    category !== 'all' ? url.searchParams.set('category', category) : url.searchParams.delete('category');
    window.history.replaceState(null, '', url);
  }, [deferred, category, mounted]);

  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const results = useMemo(() => {
    const favSet = new Set(mounted ? favs : []);
    const catId = category === 'all' ? null : catBySlug.get(category)?.id;
    return engine
      .search(deferred)
      .filter((i) => (catId ? i.category_id === catId : true))
      .filter((i) => (vegOnly ? i.is_veg : true))
      .filter((i) => (onlyFavs ? favSet.has(i.id) : true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, deferred, category, vegOnly, onlyFavs, favs, mounted]);

  const suggestions = results.length === 0 && deferred ? engine.suggest(deferred) : [];
  const searching = deferred.trim().length > 0;

  const grouped = categories
    .map((c) => ({ category: c, items: results.filter((i) => i.category_id === c.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-4 space-y-3 bg-rice/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="relative">
          <svg className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 60))}
            placeholder="Search dishes, e.g. momo or dal bhat"
            className="input rounded-full py-3 pr-10 pl-12 text-base"
            aria-label="Search the menu"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-ink/50 hover:bg-maroon/5" onClick={() => setQuery('')} aria-label="Clear search">✕</button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="toolbar" aria-label="Filters">
          <Chip active={category === 'all'} onClick={() => setCategory('all')}>All</Chip>
          {categories.map((c) => (
            <Chip key={c.id} active={category === c.slug} onClick={() => setCategory(c.slug)}>{c.name}</Chip>
          ))}
          <span className="mx-1 w-px shrink-0 bg-maroon/15" />
          <Chip active={vegOnly} onClick={() => setVegOnly((v) => !v)}>🟢 Veg only</Chip>
          <Chip active={onlyFavs} onClick={() => setOnlyFavs((v) => !v)}>♥ Favourites{mounted && favs.length ? ` (${favs.length})` : ''}</Chip>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{results.length} dishes found</p>

      {results.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
          {onlyFavs && !searching ? (
            <p className="text-ink/70">You haven't saved any favourites yet. Tap ♡ on a dish to save it.</p>
          ) : (
            <>
              <p className="text-lg font-semibold">No dishes match “{deferred}”.</p>
              {suggestions.length > 0 && (
                <p className="mt-3 text-ink/70">
                  Did you mean{' '}
                  {suggestions.map((s, i) => (
                    <span key={s}>
                      <button className="font-semibold text-chili underline" onClick={() => setQuery(s)}>{s}</button>
                      {i < suggestions.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                  ?
                </p>
              )}
              <button className="btn-outline mt-4" onClick={() => { setQuery(''); setCategory('all'); setVegOnly(false); setOnlyFavs(false); }}>Clear filters</button>
            </>
          )}
        </div>
      ) : searching ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((i) => <DishCard key={i.id} item={i} />)}
        </div>
      ) : (
        grouped.map((g) => (
          <section key={g.category.id} className="mt-8" aria-labelledby={`cat-${g.category.slug}`}>
            <h2 id={`cat-${g.category.slug}`} className="mb-4 text-2xl font-bold">{g.category.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((i) => <DishCard key={i.id} item={i} />)}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${active ? 'border-chili bg-chili text-white' : 'border-maroon/20 bg-white text-ink hover:border-chili'}`}
    >
      {children}
    </button>
  );
}
