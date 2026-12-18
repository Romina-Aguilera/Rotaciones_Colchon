import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas para compatibilidad directa con GitHub Pages y cualquier subdirectorio
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
