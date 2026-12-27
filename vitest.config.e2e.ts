import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    // Variables solo para las pruebas: no usan tu .env ni tu base de datos
    env: {
      DATABASE_URL: 'postgresql://prueba:prueba@localhost:5432/prueba',
      JWT_SECRET: 'secreto-solo-para-pruebas',
      ADMIN_EMAIL: '',
      ADMIN_PASSWORD: '',
    },
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
