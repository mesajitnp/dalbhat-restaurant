// Sample content used until Supabase is connected, and as the initial seed.
// All dishes and prices are PLACEHOLDERS.
import type { Category, GalleryImage, MenuItem, Post } from '../lib/types.ts';

export const seedCategories: Category[] = [
  { id: 'c-dalbhat', name: 'Dal Bhat Sets', slug: 'dal-bhat-sets', sort: 1 },
  { id: 'c-momo', name: 'Momo', slug: 'momo', sort: 2 },
  { id: 'c-snacks', name: 'Snacks & Khaja', slug: 'snacks', sort: 3 },
  { id: 'c-noodles', name: 'Noodles', slug: 'noodles', sort: 4 },
  { id: 'c-sweets', name: 'Sweets', slug: 'sweets', sort: 5 },
  { id: 'c-drinks', name: 'Drinks', slug: 'drinks', sort: 6 },
];

type SeedItem = Omit<MenuItem, 'image_url' | 'is_available' | 'sort'> &
  Partial<Pick<MenuItem, 'is_available'>>;

const items: SeedItem[] = [
  { id: 'm-veg-thali', category_id: 'c-dalbhat', name: 'Veg Dal Bhat Set', name_np: 'शाकाहारी दाल भात', description: 'Rice, black lentil dal, seasonal tarkari, saag, achar and papad. Refills on rice and dal.', price: 450, is_veg: true, spice_level: 1, is_featured: true, tags: ['thali', 'thakali', 'rice', 'lentil', 'daal'] },
  { id: 'm-chicken-thali', category_id: 'c-dalbhat', name: 'Chicken Dal Bhat Set', name_np: 'कुखुरा दाल भात', description: 'Our veg set with home-style chicken curry.', price: 600, is_veg: false, spice_level: 2, is_featured: true, tags: ['thali', 'thakali', 'rice', 'kukhura', 'daal'] },
  { id: 'm-mutton-thali', category_id: 'c-dalbhat', name: 'Mutton Dal Bhat Set', name_np: 'खसी दाल भात', description: 'Slow-cooked goat curry with the full thakali spread.', price: 750, is_veg: false, spice_level: 2, is_featured: false, tags: ['thali', 'thakali', 'khasi', 'goat', 'daal'] },
  { id: 'm-dhido-set', category_id: 'c-dalbhat', name: 'Dhido Set', name_np: 'ढिंडो सेट', description: 'Buckwheat dhido with gundruk soup, local chicken and achar.', price: 650, is_veg: false, spice_level: 2, is_featured: false, tags: ['dhindo', 'buckwheat', 'gundruk'] },

  { id: 'm-veg-momo', category_id: 'c-momo', name: 'Veg Momo (10 pcs)', name_np: 'भेज मःम', description: 'Steamed dumplings with cabbage, paneer and spices. Served with tomato achar.', price: 220, is_veg: true, spice_level: 1, is_featured: true, tags: ['dumpling', 'momos', 'mo:mo', 'steamed'] },
  { id: 'm-chicken-momo', category_id: 'c-momo', name: 'Chicken Momo (10 pcs)', name_np: 'चिकेन मःम', description: 'Juicy steamed chicken dumplings with sesame tomato achar.', price: 260, is_veg: false, spice_level: 1, is_featured: true, tags: ['dumpling', 'momos', 'mo:mo', 'steamed'] },
  { id: 'm-jhol-momo', category_id: 'c-momo', name: 'Jhol Momo', name_np: 'झोल मःम', description: 'Chicken momo drowned in tangy sesame and timur broth.', price: 290, is_veg: false, spice_level: 2, is_featured: false, tags: ['soup', 'momos', 'jhol'] },
  { id: 'm-c-momo', category_id: 'c-momo', name: 'C-Momo', name_np: 'सी मःम', description: 'Fried momo tossed in spicy chilli sauce with onions and capsicum.', price: 300, is_veg: false, spice_level: 3, is_featured: false, tags: ['chilli', 'momos', 'fried'] },

  { id: 'm-sekuwa', category_id: 'c-snacks', name: 'Chicken Sekuwa', name_np: 'सेकुवा', description: 'Charcoal-grilled marinated chicken skewers with beaten rice.', price: 420, is_veg: false, spice_level: 2, is_featured: true, tags: ['bbq', 'grill', 'skewer'] },
  { id: 'm-choila', category_id: 'c-snacks', name: 'Buff Choila', name_np: 'छोइला', description: 'Newari spiced grilled buffalo with mustard oil and timur.', price: 380, is_veg: false, spice_level: 3, is_featured: false, tags: ['newari', 'buff', 'khaja'] },
  { id: 'm-samay-baji', category_id: 'c-snacks', name: 'Samay Baji', name_np: 'समय बजी', description: 'Newari platter: beaten rice, bara, egg, aalu tama, choila and achar.', price: 550, is_veg: false, spice_level: 2, is_featured: false, tags: ['newari', 'platter', 'khaja set'] },
  { id: 'm-aloo-sadeko', category_id: 'c-snacks', name: 'Aloo Sadeko', name_np: 'आलु सादेको', description: 'Spicy potato salad with timur, lemon and green chilli.', price: 180, is_veg: true, spice_level: 2, is_featured: false, tags: ['potato', 'alu', 'salad'] },
  { id: 'm-sel-roti', category_id: 'c-snacks', name: 'Sel Roti (2 pcs)', name_np: 'सेल रोटी', description: 'Sweet ring-shaped rice bread, fried golden. Served with aloo tarkari.', price: 150, is_veg: true, spice_level: 0, is_featured: false, tags: ['roti', 'festival', 'bread'] },

  { id: 'm-thukpa', category_id: 'c-noodles', name: 'Chicken Thukpa', name_np: 'थुक्पा', description: 'Himalayan noodle soup with vegetables and chicken.', price: 280, is_veg: false, spice_level: 1, is_featured: false, tags: ['soup', 'noodle'] },
  { id: 'm-chowmein', category_id: 'c-noodles', name: 'Veg Chowmein', name_np: 'चाउमिन', description: 'Stir-fried noodles with seasonal vegetables.', price: 200, is_veg: true, spice_level: 1, is_featured: false, tags: ['chow mein', 'noodles', 'fried'] },

  { id: 'm-juju-dhau', category_id: 'c-sweets', name: 'Juju Dhau', name_np: 'जुजु धौ', description: 'Bhaktapur "king of curd", set in clay pots.', price: 150, is_veg: true, spice_level: 0, is_featured: false, tags: ['curd', 'yogurt', 'dahi', 'dessert'] },
  { id: 'm-kheer', category_id: 'c-sweets', name: 'Kheer', name_np: 'खीर', description: 'Rice pudding with cardamom and cashew.', price: 160, is_veg: true, spice_level: 0, is_featured: false, tags: ['rice pudding', 'dessert'] },

  { id: 'm-masala-tea', category_id: 'c-drinks', name: 'Masala Chiya', name_np: 'मसला चिया', description: 'Spiced milk tea.', price: 60, is_veg: true, spice_level: 0, is_featured: false, tags: ['tea', 'chai', 'chia'] },
  { id: 'm-lassi', category_id: 'c-drinks', name: 'Sweet Lassi', name_np: 'लस्सी', description: 'Chilled yogurt drink.', price: 150, is_veg: true, spice_level: 0, is_featured: false, tags: ['yogurt', 'drink'] },
  { id: 'm-lemon-soda', category_id: 'c-drinks', name: 'Fresh Lime Soda', name_np: null, description: 'Sweet, salted or mixed.', price: 120, is_veg: true, spice_level: 0, is_featured: false, tags: ['lemon', 'soda', 'nimbu'] },
];

export const seedMenuItems: MenuItem[] = items.map((item, i) => ({
  image_url: null,
  is_available: true,
  sort: i,
  ...item,
}));

export const seedGallery: GalleryImage[] = [];

export const seedPosts: Post[] = [
  {
    id: 'p-welcome',
    title: 'Welcome to DalBhat Restaurant',
    slug: 'welcome',
    excerpt: 'Why we believe a plate of dal bhat is the heart of every Nepali home.',
    content:
      "Dal bhat power, 24 hour! In Nepal, a plate of rice, lentils and seasonal curry isn't just a meal, it is a daily ritual.\n\nAt DalBhat Restaurant we cook it the way our families do: slow-simmered black dal, fresh greens from local farms and achar made in small batches.\n\n*This is a sample post. Edit or delete it from the admin portal.*",
    cover_url: null,
    published: true,
    published_at: '2026-12-15T00:00:00Z',
    created_at: '2026-12-15T00:00:00Z',
  },
];
