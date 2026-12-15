// Read helpers for public pages. Fall back to sample data when Supabase isn't set up.
import type { SupabaseClient } from '@supabase/supabase-js';
import { seedCategories, seedGallery, seedMenuItems, seedPosts } from '@/data/seed';
import type { Category, GalleryImage, MenuItem, Post } from './types';

type Db = SupabaseClient | null;

export async function getMenu(db: Db): Promise<{ categories: Category[]; items: MenuItem[] }> {
  if (!db) return { categories: seedCategories, items: seedMenuItems };
  const [cats, items] = await Promise.all([
    db.from('categories').select('*').order('sort'),
    db.from('menu_items').select('*').order('sort'),
  ]);
  if (cats.error || items.error) {
    console.error('getMenu failed', cats.error ?? items.error);
    return { categories: seedCategories, items: seedMenuItems };
  }
  return { categories: cats.data as Category[], items: items.data as MenuItem[] };
}

export async function getMenuItemsByIds(db: Db, ids: string[]): Promise<MenuItem[]> {
  if (!db) return seedMenuItems.filter((i) => ids.includes(i.id));
  const { data, error } = await db.from('menu_items').select('*').in('id', ids);
  if (error) throw error;
  return data as MenuItem[];
}

export async function getGallery(db: Db): Promise<GalleryImage[]> {
  if (!db) return seedGallery;
  const { data, error } = await db
    .from('gallery_images')
    .select('*')
    .order('sort')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('getGallery failed', error);
    return [];
  }
  return data as GalleryImage[];
}

export async function getPosts(db: Db, limit?: number): Promise<Post[]> {
  if (!db) return seedPosts.slice(0, limit);
  let q = db
    .from('posts')
    .select('*')
    .eq('published', true)
    .order('published_at', { ascending: false });
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) {
    console.error('getPosts failed', error);
    return [];
  }
  return data as Post[];
}

export async function getPost(db: Db, slug: string): Promise<Post | null> {
  if (!db) return seedPosts.find((p) => p.slug === slug) ?? null;
  const { data } = await db
    .from('posts')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle();
  return (data as Post) ?? null;
}
