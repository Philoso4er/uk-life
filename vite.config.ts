import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { host: true },
  build: {
    // React vendor chunk stays cached across game-code deploys (hashed
    // /assets are immutable); city/game data remains in the main chunk.
    rollupOptions: { output: { manualChunks: (id: string) => (id.includes('node_modules/react') ? 'react' : undefined) } },
  },
});
