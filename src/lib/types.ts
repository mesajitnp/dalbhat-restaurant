export interface Category {
  id: string;
  name: string;
  slug: string;
  sort: number;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  name_np: string | null;
  description: string | null;
  price: number;
  is_veg: boolean;
  spice_level: number; // 0 = mild, 3 = very hot
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  tags: string[];
  sort: number;
}

export interface GalleryImage {
  id: string;
  url: string;
  path: string | null;
  caption: string | null;
  sort: number;
  created_at: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string; // markdown
  cover_url: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
}

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'new',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
];

export interface OrderLine {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  ref: string;
  customer_name: string;
  phone: string;
  order_type: 'delivery' | 'pickup';
  address: string | null;
  notes: string | null;
  items: OrderLine[];
  subtotal: number;
  status: OrderStatus;
  created_at: string;
}

export interface Reservation {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  date: string;
  time: string;
  guests: number;
  notes: string | null;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
}
