// Cart and favourites live in localStorage so they survive page reloads.
import { persistentAtom } from '@nanostores/persistent';
import { atom, computed } from 'nanostores';

export interface CartLine {
  id: string;
  name: string;
  price: number;
  qty: number;
}

const json = { encode: JSON.stringify, decode: JSON.parse };

export const $cart = persistentAtom<CartLine[]>('dalbhat:cart', [], json);
export const $favourites = persistentAtom<string[]>('dalbhat:favourites', [], json);
export const $cartOpen = atom(false);

export const $cartCount = computed($cart, (lines) => lines.reduce((n, l) => n + l.qty, 0));
export const $cartTotal = computed($cart, (lines) => lines.reduce((s, l) => s + l.qty * l.price, 0));

const MAX_QTY = 50;

export function addToCart(item: { id: string; name: string; price: number }, qty = 1) {
  const lines = $cart.get();
  const existing = lines.find((l) => l.id === item.id);
  if (existing) {
    setQty(item.id, existing.qty + qty);
  } else {
    $cart.set([...lines, { id: item.id, name: item.name, price: item.price, qty: Math.min(qty, MAX_QTY) }]);
  }
}

export function setQty(id: string, qty: number) {
  const next = Math.max(0, Math.min(MAX_QTY, Math.floor(qty)));
  $cart.set(
    next === 0
      ? $cart.get().filter((l) => l.id !== id)
      : $cart.get().map((l) => (l.id === id ? { ...l, qty: next } : l)),
  );
}

export function clearCart() {
  $cart.set([]);
}

export function toggleFavourite(id: string) {
  const favs = $favourites.get();
  $favourites.set(favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]);
}
