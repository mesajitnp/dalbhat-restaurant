// Restaurant details. Everything marked PLACEHOLDER should be replaced with real info.
export const site = {
  name: 'DalBhat Restaurant',
  tagline: 'Authentic Nepali home cooking',
  description:
    'DalBhat Restaurant serves authentic Nepali dal bhat, momo and thakali sets. Order on WhatsApp or book a table.',
  address: 'Thamel, Kathmandu 44600, Nepal', // PLACEHOLDER
  phone: '+977 980-0000000', // PLACEHOLDER
  email: 'hello@dalbhat.example.com', // PLACEHOLDER
  whatsapp: import.meta.env.PUBLIC_WHATSAPP_NUMBER || '9779800000000', // PLACEHOLDER
  mapEmbedUrl:
    'https://www.google.com/maps?q=Thamel,Kathmandu&output=embed', // PLACEHOLDER
  hours: [
    { days: 'Sunday – Friday', time: '10:00 AM – 10:00 PM' }, // PLACEHOLDER
    { days: 'Saturday', time: '11:00 AM – 10:30 PM' }, // PLACEHOLDER
  ],
  social: {
    facebook: 'https://facebook.com/', // PLACEHOLDER
    instagram: 'https://instagram.com/', // PLACEHOLDER
    tiktok: 'https://tiktok.com/', // PLACEHOLDER
  },
  currency: 'Rs.',
  deliveryNote: 'Delivery inside Kathmandu valley. Charges confirmed on WhatsApp.',
} as const;

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/menu', label: 'Menu' },
  { href: '/about', label: 'About' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
] as const;

export function formatPrice(amount: number) {
  return `${site.currency} ${amount.toLocaleString('en-IN')}`;
}
