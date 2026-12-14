import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { sinConexion } from './scripts/sinConexion.ts';

// base './' para que el build funcione en cualquier hosting estático (o abierto desde una subcarpeta).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), sinConexion()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
