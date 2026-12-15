import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  if (mode === 'android' && !env.VITE_API_URL?.trim()) {
    throw new Error('VITE_API_URL is required for an Android build');
  }

  if (mode === 'android' && !env.VITE_PUBLIC_APP_URL?.trim()) {
    throw new Error(
      'VITE_PUBLIC_APP_URL is required for an Android build (public web URL for shared links)',
    );
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
        },
        '/socket.io': {
          target: 'http://127.0.0.1:3000',
          ws: true,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
      strictPort: true,
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            ionic: ['@ionic/react'],
            data: ['@tanstack/react-query'],
          },
        },
      },
    },
  };
});
