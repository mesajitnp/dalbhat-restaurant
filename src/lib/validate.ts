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

/** Read a small JSON body. Returns null for anything too large or not JSON. */
export async function readJson(request: Request, maxBytes = 16_384): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) return null;
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null;
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    const body = JSON.parse(text);
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

/** Friendly text for the limits the database enforces (see 0004_security.sql). */
export function limitMessage(error: { message?: string } | null) {
  return error?.message?.startsWith('Too many') ? error.message : null;
}
