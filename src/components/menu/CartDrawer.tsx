import { useStore } from '@nanostores/react';
import { useEffect, useRef, useState, type SubmitEvent as FormEvent } from 'react';
import { formatPrice, site } from '@/config/site';
import { buildWhatsAppMessage, whatsAppUrl, type CheckoutDetails } from '@/lib/whatsapp';
import { isValidPhone } from '@/lib/validate';
import { $cart, $cartOpen, $cartTotal, clearCart, setQty } from '@/stores/cart';

const DETAILS_KEY = 'dalbhat:checkout';

export default function CartDrawer({ whatsapp }: { whatsapp: string }) {
  const lines = useStore($cart);
  const total = useStore($cartTotal);
  const open = useStore($cartOpen);
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [details, setDetails] = useState<CheckoutDetails>({ name: '', phone: '', orderType: 'delivery', address: '', notes: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  // Remember the customer's details for next time (on their device only).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DETAILS_KEY);
      if (saved) setDetails((d) => ({ ...d, ...JSON.parse(saved), notes: '' }));
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && $cartOpen.set(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!lines.length) setStep('cart');
  }, [lines.length]);

  if (!open) return null;

  const update = (k: keyof CheckoutDetails, v: string) => {
    setDetails((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  function validate() {
    const e: Record<string, string> = {};
    if (details.name.trim().length < 2) e.name = 'Please enter your name.';
    if (!isValidPhone(details.phone)) e.phone = 'Enter a valid phone number, e.g. 98XXXXXXXX.';
    if (details.orderType === 'delivery' && (details.address ?? '').trim().length < 5)
      e.address = 'Please enter a delivery address with a landmark.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setServerError('');
    const payload = { ...details, items: lines.map((l) => ({ id: l.id, qty: l.qty })) };
    let ref: string | null = null;
    let verified = lines;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? 'Could not place the order. Please try again.');
        setSubmitting(false);
        return;
      }
      ref = data.ref;
      verified = data.lines; // prices confirmed by the server
    } catch {
      // Network trouble: still let the customer send the order on WhatsApp.
    }
    try {
      localStorage.setItem(DETAILS_KEY, JSON.stringify({ name: details.name, phone: details.phone, orderType: details.orderType, address: details.address }));
    } catch {}
    const url = whatsAppUrl(buildWhatsAppMessage(ref, verified, details), whatsapp);
    clearCart();
    $cartOpen.set(false);
    setSubmitting(false);
    window.location.href = url;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <button className="absolute inset-0 bg-black/40" aria-label="Close cart" onClick={() => $cartOpen.set(false)} />
      <div className="relative flex h-full w-full max-w-md flex-col bg-rice shadow-xl">
        <div className="flex items-center justify-between border-b border-maroon/10 p-4">
          <h2 id="cart-title" className="text-xl font-bold">
            {step === 'cart' ? 'Your order' : 'Your details'}
          </h2>
          <button ref={closeRef} onClick={() => $cartOpen.set(false)} className="rounded-full p-2 hover:bg-maroon/5" aria-label="Close">
            ✕
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="text-ink/70">Your cart is empty.</p>
            <a href="/menu" className="btn-primary" onClick={() => $cartOpen.set(false)}>Browse the menu</a>
          </div>
        ) : step === 'cart' ? (
          <>
            <ul className="flex-1 divide-y divide-maroon/10 overflow-y-auto p-4">
              {lines.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-3">
                  <div className="flex-1">
                    <p className="font-medium">{l.name}</p>
                    <p className="text-sm text-ink/60">{formatPrice(l.price)}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-full border border-maroon/20 bg-white">
                    <button className="h-8 w-8 rounded-full hover:bg-maroon/5" onClick={() => setQty(l.id, l.qty - 1)} aria-label={`Remove one ${l.name}`}>−</button>
                    <span className="w-6 text-center text-sm font-semibold" aria-live="polite">{l.qty}</span>
                    <button className="h-8 w-8 rounded-full hover:bg-maroon/5" onClick={() => setQty(l.id, l.qty + 1)} aria-label={`Add one ${l.name}`}>+</button>
                  </div>
                  <p className="w-20 text-right font-semibold">{formatPrice(l.price * l.qty)}</p>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-maroon/10 p-4">
              <div className="flex justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>{formatPrice(total)}</span>
              </div>
              <p className="text-xs text-ink/60">{site.deliveryNote}</p>
              <button className="btn-primary w-full" onClick={() => setStep('checkout')}>Continue</button>
              <button className="w-full text-sm text-ink/60 hover:underline" onClick={clearCart}>Clear cart</button>
            </div>
          </>
        ) : (
          <form className="flex flex-1 flex-col" onSubmit={submit} noValidate>
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <Field label="Full name" error={errors.name}>
                <input className="input" autoComplete="name" value={details.name} onChange={(e) => update('name', e.target.value)} maxLength={80} />
              </Field>
              <Field label="Phone" error={errors.phone}>
                <input className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="98XXXXXXXX" value={details.phone} onChange={(e) => update('phone', e.target.value)} maxLength={20} />
              </Field>
              <fieldset>
                <legend className="label">Order type</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(['delivery', 'pickup'] as const).map((t) => (
                    <label key={t} className={`cursor-pointer rounded-lg border p-3 text-center text-sm font-medium ${details.orderType === t ? 'border-chili bg-chili/5 text-chili' : 'border-maroon/20 bg-white'}`}>
                      <input type="radio" name="orderType" value={t} className="sr-only" checked={details.orderType === t} onChange={() => update('orderType', t)} />
                      {t === 'delivery' ? 'Delivery' : 'Pickup'}
                    </label>
                  ))}
                </div>
              </fieldset>
              {details.orderType === 'delivery' && (
                <Field label="Delivery address" error={errors.address}>
                  <textarea className="input" rows={2} autoComplete="street-address" placeholder="Area, street, nearby landmark" value={details.address} onChange={(e) => update('address', e.target.value)} maxLength={300} />
                </Field>
              )}
              <Field label="Notes (optional)">
                <textarea className="input" rows={2} placeholder="Less spicy, extra achar…" value={details.notes} onChange={(e) => update('notes', e.target.value)} maxLength={300} />
              </Field>
              {serverError && <p className="rounded-lg bg-chili/10 p-3 text-sm text-chili" role="alert">{serverError}</p>}
            </div>
            <div className="space-y-2 border-t border-maroon/10 p-4">
              <div className="flex justify-between font-bold">
                <span>Subtotal</span>
                <span>{formatPrice(total)}</span>
              </div>
              <button type="submit" className="btn-whatsapp w-full" disabled={submitting}>
                {submitting ? 'Placing order…' : 'Send order on WhatsApp'}
              </button>
              <button type="button" className="w-full text-sm text-ink/60 hover:underline" onClick={() => setStep('cart')}>Back to cart</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-chili" role="alert">{error}</span>}
    </label>
  );
}
