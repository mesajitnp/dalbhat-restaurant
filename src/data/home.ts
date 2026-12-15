// Homepage copy that isn't managed from the admin portal yet.
// Slides can take a photo later: set `image` to a URL and it replaces the illustration.

export interface HeroSlide {
  key: string;
  tab: string;
  np: string;
  eyebrow: string;
  title: string;
  body: string;
  art: 'thali' | 'steamer' | 'tapari';
  image?: string;
  tone: 'paper' | 'moss' | 'soot';
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
}

export const heroSlides: HeroSlide[] = [
  {
    key: 'dalbhat',
    tab: 'Dal bhat',
    np: 'दाल भात',
    eyebrow: 'Served with refills',
    title: 'Dal bhat, the way home makes it.',
    body: 'Black dal simmered since morning, rice, seasonal tarkari, saag and achar on a brass thali. Ask for more; it is on us.',
    art: 'thali',
    tone: 'paper',
    primary: { label: 'Order for delivery', href: '/menu' },
    secondary: { label: 'Book a table', href: '/reservations' },
  },
  {
    key: 'momo',
    tab: 'Momo',
    np: 'मःम',
    eyebrow: 'Folded every morning',
    title: 'Pleated by hand, steamed to order.',
    body: 'Thin wrappers, juicy fillings and a sesame-tomato achar with real timur heat. Steamed, jhol or chilli.',
    art: 'steamer',
    tone: 'moss',
    primary: { label: 'Order momo', href: '/menu?q=momo' },
    secondary: { label: 'See the full menu', href: '/menu' },
  },
  {
    key: 'sekuwa',
    tab: 'Sekuwa',
    np: 'सेकुवा',
    eyebrow: 'Off the charcoal',
    title: 'Smoke, timur and a little char.',
    body: 'Chicken marinated overnight, grilled over coals and served on a sal-leaf tapari with chiura and raw onion.',
    art: 'tapari',
    tone: 'soot',
    primary: { label: 'Order sekuwa', href: '/menu?q=sekuwa' },
    secondary: { label: 'Newari khaja', href: '/menu?q=newari' },
  },
];

// PLACEHOLDER reviews: replace with real guest quotes (or remove) before launch.
export const testimonials = [
  { quote: 'The dal tastes like my aama’s. I came for lunch and stayed for a second refill.', name: 'Sample guest', place: 'Baneshwor' },
  { quote: 'Jhol momo with proper timur. Finally somewhere that does not hold back on the achar.', name: 'Sample guest', place: 'Lalitpur' },
  { quote: 'Ordered the family khaja set on WhatsApp for a puja at home. Arrived hot, everyone asked where it was from.', name: 'Sample guest', place: 'Bhaktapur' },
];

// Parts of the thali for the "anatomy" section; numbers match the markers on the illustration.
export const thaliParts = [
  { n: '१', np: 'भात', en: 'Bhat', text: 'Steamed rice with a spoon of ghee on top.' },
  { n: '२', np: 'दाल', en: 'Dal', text: 'Black lentils, tempered with jimbu and jeera.' },
  { n: '३', np: 'तरकारी', en: 'Tarkari', text: 'Whatever the season brings, cooked dry with turmeric.' },
  { n: '४', np: 'साग', en: 'Saag', text: 'Mustard or spinach greens, wilted with garlic.' },
  { n: '५', np: 'अचार', en: 'Achar', text: 'Tomato and sesame, ground fresh every day.' },
  { n: '६', np: 'दही', en: 'Dahi', text: 'Cool curd to calm the chilli.' },
  { n: '७', np: 'पापड', en: 'Papad', text: 'Roasted until it blisters and crackles.' },
];
