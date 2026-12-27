import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`.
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
    include: ['**/*.spec.ts'],
  },
});
