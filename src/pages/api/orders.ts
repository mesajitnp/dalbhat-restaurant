import type { APIRoute } from 'astro';
import { getMenuItemsByIds } from '@/lib/data';
import type { OrderLine } from '@/lib/types';
import { clientIp, hit } from '@/lib/rate-limit';
import { int, isValidPhone, json, limitMessage, normalizePhone, readJson, str } from '@/lib/validate';

function makeRef() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'DB-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  // At most 10 orders per visitor (IP address) every 30 minutes.
  if (!hit(`order:${clientIp(() => clientAddress)}`, 10, 30 * 60_000)) {
    return json({ error: 'Too many orders from this connection. Please call us or try again later.' }, 429);
  }
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);

  const name = str(body.name, 80);
  const rawPhone = str(body.phone, 20);
  const orderType = body.orderType === 'pickup' ? 'pickup' : 'delivery';
  const address = str(body.address, 300);
  const notes = str(body.notes, 300);
  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];

  if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
  if (!isValidPhone(rawPhone)) return json({ error: 'Please enter a valid phone number.' }, 400);
  const phone = normalizePhone(rawPhone);
  if (orderType === 'delivery' && address.length < 5) return json({ error: 'Please enter a delivery address.' }, 400);

  const qtyById = new Map<string, number>();
  for (const raw of rawItems as Array<Record<string, unknown>>) {
    const id = str(raw?.id, 64);
    const qty = Math.min(50, Math.max(0, int(raw?.qty)));
    if (id && qty > 0) qtyById.set(id, (qtyById.get(id) ?? 0) + qty);
  }
  if (!qtyById.size) return json({ error: 'Your cart is empty.' }, 400);

  // Never trust prices from the browser: look them up again.
  let menuItems;
  try {
    menuItems = await getMenuItemsByIds(locals.supabase, [...qtyById.keys()]);
  } catch (e) {
    console.error('order lookup failed', e);
    return json({ error: 'Could not check the menu. Please try again.' }, 500);
  }
  const unavailable = menuItems.filter((m) => !m.is_available).map((m) => m.name);
  if (unavailable.length) return json({ error: `Sorry, ${unavailable.join(', ')} is sold out right now.` }, 409);
  if (menuItems.length !== qtyById.size) return json({ error: 'Some items are no longer on the menu. Please refresh.' }, 409);

  const lines: OrderLine[] = menuItems.map((m) => ({ id: m.id, name: m.name, price: m.price, qty: qtyById.get(m.id)! }));
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const ref = makeRef();

  if (locals.supabase) {
    const { error } = await locals.supabase.from('orders').insert({
      ref,
      customer_name: name,
      phone,
      order_type: orderType,
      address: orderType === 'delivery' ? address : null,
      notes: notes || null,
      items: lines,
      subtotal,
    });
    if (error) {
      console.error('order insert failed', error);
      const limit = limitMessage(error);
      if (limit) return json({ error: limit }, 429);
      return json({ error: 'Could not save your order. Please try again.' }, 500);
    }
  }

  return json({ ref, lines, subtotal });
};
