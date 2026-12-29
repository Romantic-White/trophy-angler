import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          'game-data': [
            './src/data/seasAndFish.ts',
            './src/data/gearAndSupplies.ts',
            './src/data/harborContent.ts',
            './src/data/gameData.ts'
          ]
        }
      }
    }
  }
});
