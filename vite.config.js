import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // hasil build bisa ditaruh di subfolder mana pun
  build: { chunkSizeWarningLimit: 900 },
});
