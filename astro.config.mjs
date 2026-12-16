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
  // Largest request the server accepts: room for a gallery upload of 20 photos at 5 MB.
  // (The default is 1 GB.) Public forms and the API read far less: see src/lib/validate.ts.
  adapter: node({ mode: 'standalone', bodySizeLimit: 110 * 1024 * 1024 }),
  integrations: [react()],
  devToolbar: { enabled: false },
  security: {
    // Reject form posts and API calls that come from other websites (CSRF).
    checkOrigin: true,
    // Content-Security-Policy: Astro hashes its own scripts and styles, so injected
    // scripts won't run. Extra rules that need a header are in src/middleware.ts.
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https://*.supabase.co",
        "font-src 'self'",
        "connect-src 'self'",
        'frame-src https://www.google.com https://maps.google.com',
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
