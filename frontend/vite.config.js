import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Optional loopback-only proxy for isolated end-to-end tests.
const testApi = process.env.BIBLIO_TEST_API;
if (testApi && testApi !== 'http://127.0.0.1:8080') throw new Error('Test API must use loopback');
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    ...(testApi ? { proxy: { '/api': {
      target: testApi,
      changeOrigin: true,
      rewrite: path => path.replace(/^\/api/, ''),
    } } } : {}),
  },
});
