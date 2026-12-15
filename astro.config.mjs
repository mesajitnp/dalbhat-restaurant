// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// Server output so the menu, gallery and blog reflect admin edits immediately.
// When we deploy, swap the node adapter for @astrojs/vercel.
export default defineConfig({
  site: 'https://dalbhat.example.com',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
});
