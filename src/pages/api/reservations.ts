import type { APIRoute } from 'astro';
import { clientIp, hit } from '@/lib/rate-limit';
import { int, isValidPhone, json, limitMessage, normalizePhone, readJson, str } from '@/lib/validate';

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  // At most 5 bookings per visitor (IP address) every hour.
  if (!hit(`booking:${clientIp(() => clientAddress)}`, 5, 60 * 60_000)) {
    return json({ error: 'Too many bookings from this connection. Please call us instead.' }, 429);
  }
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  const name = str(body.name, 80);
  const rawPhone = str(body.phone, 20);
  const email = str(body.email, 120);
  const date = str(body.date, 10);
  const time = str(body.time, 5);
  const guests = int(body.guests);
  const notes = str(body.notes, 500);

  if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
  if (!isValidPhone(rawPhone)) return json({ error: 'Please enter a valid phone number.' }, 400);
  const phone = normalizePhone(rawPhone);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Please enter a valid email.' }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return json({ error: 'Please choose a date.' }, 400);
  // Same rule as the database policy: today or later, in Nepal time.
  const todayNpt = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });
  if (date < todayNpt) return json({ error: 'Please choose today or a future date.' }, 400);
  const maxDate = new Date(Date.parse(todayNpt) + 365 * 86_400_000).toISOString().slice(0, 10);
  if (date > maxDate) return json({ error: 'Bookings can be made up to a year ahead.' }, 400);
  if (!/^\d{2}:\d{2}$/.test(time)) return json({ error: 'Please choose a time.' }, 400);
  if (guests < 1 || guests > 20) return json({ error: 'Guests must be between 1 and 20.' }, 400);

  if (!locals.supabase) {
    // No database yet: accept so the form can be tested locally.
    console.info('reservation (not saved, Supabase not configured)', { name, date, time, guests });
    return json({ ok: true });
  }
  const { error } = await locals.supabase.from('reservations').insert({
    name, phone, email: email || null, date, time, guests, notes: notes || null,
  });
  if (error) {
    console.error('reservation insert failed', error);
    const limit = limitMessage(error);
    if (limit) return json({ error: limit }, 429);
    return json({ error: 'Could not save your booking. Please call us instead.' }, 500);
  }
  return json({ ok: true });
};
