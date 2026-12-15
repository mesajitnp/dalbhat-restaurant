import { useStore } from '@nanostores/react';
import { useEffect, useState } from 'react';
import { $cart, addToCart, setQty } from '@/stores/cart';

interface Props {
  item: { id: string; name: string; price: number };
  /** "dark" for use on soot/moss backgrounds. */
  tone?: 'light' | 'dark';
}

/** Compact add-to-cart control that turns into a − n + stepper once the dish is in the cart. */
export default function AddButton({ item, tone = 'light' }: Props) {
  const cart = useStore($cart);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const qty = mounted ? cart.find((l) => l.id === item.id)?.qty ?? 0 : 0;

  const ring = tone === 'dark' ? 'border-rice/40 text-rice hover:border-turmeric hover:text-turmeric' : 'border-maroon/35 text-maroon hover:border-chili hover:text-chili';

  if (qty > 0) {
    return (
      <div className={`inline-flex h-9 items-center rounded-full border ${tone === 'dark' ? 'border-turmeric text-turmeric' : 'border-chili text-chili'}`}>
        <button type="button" className="h-9 w-9 rounded-full" onClick={() => setQty(item.id, qty - 1)} aria-label={`Remove one ${item.name}`}>−</button>
        <span className="w-5 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
        <button type="button" className="h-9 w-9 rounded-full" onClick={() => setQty(item.id, qty + 1)} aria-label={`Add one more ${item.name}`}>+</button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => addToCart(item)}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition ${ring}`}
      aria-label={`Add ${item.name} to cart`}
    >
      <span aria-hidden="true">+</span> Add
    </button>
  );
}
