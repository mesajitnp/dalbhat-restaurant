import { useStore } from '@nanostores/react';
import { useEffect, useState } from 'react';
import { formatPrice } from '@/config/site';
import type { MenuItem } from '@/lib/types';
import { $cart, $favourites, addToCart, setQty, toggleFavourite } from '@/stores/cart';

export default function DishCard({ item }: { item: MenuItem }) {
  const favs = useStore($favourites);
  const cart = useStore($cart);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isFav = mounted && favs.includes(item.id);
  const inCart = mounted ? cart.find((l) => l.id === item.id)?.qty ?? 0 : 0;

  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] bg-rice-dark">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-5xl" aria-hidden="true">🍛</div>
        )}
        <button
          type="button"
          onClick={() => toggleFavourite(item.id)}
          className={`absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-lg shadow transition hover:scale-110 ${isFav ? 'text-chili' : 'text-ink/50'}`}
          aria-pressed={isFav}
          aria-label={isFav ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
        >
          {isFav ? '♥' : '♡'}
        </button>
        {item.is_featured && (
          <span className="absolute top-3 left-3 rounded-full bg-turmeric px-2.5 py-0.5 text-xs font-bold text-maroon">Popular</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-2">
          <span
            className={`mt-1.5 grid h-3.5 w-3.5 shrink-0 place-items-center border ${item.is_veg ? 'border-leaf' : 'border-chili'}`}
            title={item.is_veg ? 'Vegetarian' : 'Non-vegetarian'}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${item.is_veg ? 'bg-leaf' : 'bg-chili'}`} />
            <span className="sr-only">{item.is_veg ? 'Vegetarian' : 'Non-vegetarian'}</span>
          </span>
          <div className="flex-1">
            <h3 className="text-lg leading-tight font-bold">{item.name}</h3>
            {item.name_np && <p className="text-sm text-ink/60">{item.name_np}</p>}
          </div>
          {item.spice_level > 0 && (
            <span className="text-sm" title={`Spice level ${item.spice_level} of 3`} aria-label={`Spice level ${item.spice_level} of 3`}>
              {'🌶️'.repeat(item.spice_level)}
            </span>
          )}
        </div>
        {item.description && <p className="mt-2 flex-1 text-sm text-ink/70">{item.description}</p>}
        <div className="mt-4 flex items-center justify-between">
          <span className="text-lg font-bold text-maroon">{formatPrice(item.price)}</span>
          {!item.is_available ? (
            <span className="text-sm font-medium text-ink/50">Sold out</span>
          ) : inCart > 0 ? (
            <div className="flex items-center gap-1 rounded-full border border-chili bg-white">
              <button className="h-9 w-9 rounded-full text-chili hover:bg-chili/5" onClick={() => setQty(item.id, inCart - 1)} aria-label={`Remove one ${item.name}`}>−</button>
              <span className="w-6 text-center font-semibold">{inCart}</span>
              <button className="h-9 w-9 rounded-full text-chili hover:bg-chili/5" onClick={() => setQty(item.id, inCart + 1)} aria-label={`Add one ${item.name}`}>+</button>
            </div>
          ) : (
            <button className="btn-primary px-4 py-2" onClick={() => addToCart(item)}>Add to cart</button>
          )}
        </div>
      </div>
    </article>
  );
}
