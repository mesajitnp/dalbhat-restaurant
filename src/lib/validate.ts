// Small input helpers for API routes and admin forms.
export function str(v: unknown, max = 500): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export function int(v: unknown, fallback = 0): number {
  const n = Number.parseInt(String(v ?? ''), 10);
  return Number.isFinite(n) ? n : fallback;
}

/** Nepal phone: 10-digit mobile (98/97/96...) or landline, with optional +977. */
export function isValidPhone(phone: string) {
  const digits = phone.replace(/[\s-]/g, '').replace(/^\+?977/, '');
  return /^(9[678]\d{8}|0?\d{6,9})$/.test(digits);
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Read at most `maxBytes` of a request body as text. Stops reading as soon as the
 * limit is passed, so a huge or never-ending upload can't fill the server's memory.
 * Returns null when the body is too large.
 */
export async function readLimitedText(request: Request, maxBytes: number): Promise<string | null> {
  const declared = request.headers.get('content-length');
  if (declared !== null && !(Number(declared) <= maxBytes)) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Read a small JSON body. Returns null for anything too large or not JSON. */
export async function readJson(request: Request, maxBytes = 16_384): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null;
  const text = await readLimitedText(request, maxBytes);
  if (text === null) return null;
  try {
    const body = JSON.parse(text);
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

/** A small form body (login), read with a byte limit. Returns null when too large or not a plain form. */
export async function readSmallForm(request: Request, maxBytes = 4_096): Promise<URLSearchParams | null> {
  if (!(request.headers.get('content-type') ?? '').startsWith('application/x-www-form-urlencoded')) return null;
  const text = await readLimitedText(request, maxBytes);
  return text === null ? null : new URLSearchParams(text);
}

/** Normalise a Nepali phone number to its digits (no +977), so one number always counts as one. */
export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, '').replace(/^977(?=\d{6,})/, '');
}

/** Friendly text for the limits the database enforces (see 0004_security.sql). */
export function limitMessage(error: { message?: string } | null) {
  return error?.message?.startsWith('Too many') ? error.message : null;
}
