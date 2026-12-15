import { useStore } from '@nanostores/react';
import { useEffect, useState } from 'react';
import { $cartCount, $cartOpen } from '@/stores/cart';

export default function CartButton() {
  const count = useStore($cartCount);
  // Avoid hydration mismatch: localStorage is only known on the client.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const shown = mounted ? count : 0;

  return (
    <button
      type="button"
      onClick={() => $cartOpen.set(true)}
      className="relative rounded-full bg-chili p-2.5 text-white transition hover:bg-chili-dark"
      aria-label={`Open cart, ${shown} item${shown === 1 ? '' : 's'}`}
    >
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H6" />
        <circle cx="10" cy="20" r="1.5" />
        <circle cx="18" cy="20" r="1.5" />
      </svg>
      {shown > 0 && (
        <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-turmeric px-1 text-xs font-bold text-maroon">
          {shown}
        </span>
      )}
    </button>
  );
}
