import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    host: 'localhost',
    port: 5175,
    strictPort: true,
    headers: {
      // Removido 'Content-Type': 'text/html; charset=UTF-8' para permitir que o Vite defina o tipo correto
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
    }
  },
  preview: {
    host: 'localhost',
    port: 4173,
    strictPort: true,
    headers: {
      // Removido 'Content-Type': 'text/html; charset=UTF-8' para permitir que o Vite defina o tipo correto
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
    }
  }
});