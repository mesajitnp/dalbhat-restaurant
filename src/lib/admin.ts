import type { SupabaseClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';
import { MEDIA_BUCKET } from './supabase';

const ALLOWED = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
]);
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function looksLike(b: Uint8Array, ext: string) {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  switch (ext) {
    case 'jpg': return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'png': return b[0] === 0x89 && ascii(1, 4) === 'PNG';
    case 'webp': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP';
    case 'avif': return ascii(4, 8) === 'ftyp' && /^(avif|avis|mif1|msf1)$/.test(ascii(8, 12));
    default: return false;
  }
}

/** Upload an image to the media bucket and return its public URL and storage path. */
export async function uploadImage(db: SupabaseClient, file: File, folder: 'gallery' | 'menu' | 'blog') {
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error('Only JPG, PNG, WebP or AVIF images are allowed.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('Images must be 5 MB or smaller.');
  // The browser sets file.type, so also check the file really starts like that kind of image.
  if (!looksLike(new Uint8Array(await file.slice(0, 16).arrayBuffer()), ext)) {
    throw new Error('That file is not a real JPG, PNG, WebP or AVIF image.');
  }
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
  });
  if (error) throw new Error(error.message);
  const { data } = db.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function removeImage(db: SupabaseClient, path: string | null | undefined) {
  if (path) await db.storage.from(MEDIA_BUCKET).remove([path]);
}

/** Storage path from a public URL we created, so old images can be cleaned up. */
export function pathFromUrl(url: string | null | undefined) {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export function fileFrom(form: FormData, key: string): File | null {
  const f = form.get(key);
  return f instanceof File && f.size > 0 ? f : null;
}

export const FLASH_COOKIE = 'admin_flash';
export type Flash = { kind: 'ok' | 'err'; message: string };

/**
 * Keep a one-off message for the next admin page in a short-lived cookie and return the
 * path to redirect to. The message is not put in the address bar, so nobody can send an
 * admin a link that shows a fake notice inside the portal.
 */
export function flash(cookies: AstroCookies, path: string, kind: 'ok' | 'err', message: string) {
  cookies.set(FLASH_COOKIE, JSON.stringify({ kind, message: message.slice(0, 500) } satisfies Flash), {
    path: '/admin',
    httpOnly: true,
    sameSite: 'strict',
    secure: import.meta.env.PROD,
    maxAge: 60,
  });
  const url = new URL(path, 'http://x');
  // Only ever send the admin back to a page of the portal.
  if (!url.pathname.startsWith('/admin') || url.pathname.startsWith('//')) return '/admin';
  return url.pathname + url.search;
}

/** Read and clear the flash message (called by the middleware on admin pages). */
export function takeFlash(cookies: AstroCookies): Flash | null {
  const raw = cookies.get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  cookies.delete(FLASH_COOKIE, { path: '/admin' });
  try {
    const f = JSON.parse(raw) as Flash;
    return (f.kind === 'ok' || f.kind === 'err') && typeof f.message === 'string' ? f : null;
  } catch {
    return null;
  }
}

export const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
};

export const STATUS_COLORS: Record<string, string> = {
  new: 'bg-turmeric/20 text-turmeric-dark',
  pending: 'bg-turmeric/20 text-turmeric-dark',
  confirmed: 'bg-blue-100 text-blue-800',
  preparing: 'bg-purple-100 text-purple-800',
  ready: 'bg-teal-100 text-teal-800',
  out_for_delivery: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-leaf/15 text-leaf',
  cancelled: 'bg-chili/10 text-chili',
};

/** Explain the one setup error admins are likely to hit after this update. */
export function dbErrorMessage(message: string) {
  if (/is_bestseller|is_chef_special|chef_note|offers/.test(message) && /column|relation|schema cache|does not exist/i.test(message)) {
    return 'The database needs the homepage update. Run supabase/migrations/0003_homepage.sql in the Supabase SQL editor, then try again.';
  }
  return message;
}
