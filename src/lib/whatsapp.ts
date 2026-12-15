import { formatPrice, site } from '@/config/site';
import type { OrderLine } from './types';

export interface CheckoutDetails {
  name: string;
  phone: string;
  orderType: 'delivery' | 'pickup';
  address?: string;
  notes?: string;
}

export function buildWhatsAppMessage(ref: string | null, lines: OrderLine[], details: CheckoutDetails) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const parts = [
    `🍛 *New order${ref ? ` ${ref}` : ''}* from ${site.name} website`,
    '',
    ...lines.map((l) => `• ${l.qty} × ${l.name} = ${formatPrice(l.price * l.qty)}`),
    '',
    `*Subtotal:* ${formatPrice(subtotal)}`,
    '',
    `*Name:* ${details.name}`,
    `*Phone:* ${details.phone}`,
    `*Type:* ${details.orderType === 'delivery' ? 'Delivery' : 'Pickup'}`,
  ];
  if (details.orderType === 'delivery' && details.address) parts.push(`*Address:* ${details.address}`);
  if (details.notes) parts.push(`*Notes:* ${details.notes}`);
  return parts.join('\n');
}

export function whatsAppUrl(message: string, number: string = site.whatsapp) {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}
