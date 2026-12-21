import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  build: { rolldownOptions: { input: ['index.html', 'belfast/index.html', 'uphall/index.html', 'our-story/index.html'] } },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
