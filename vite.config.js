import { defineConfig } from 'vite';

// Três páginas estáticas. O Vite gera tudo em dist/, que o Vercel publica na CDN.
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        inicio: 'index.html',
        info: 'info.html',
        naoEncontrada: '404.html',
      },
    },
  },
});
