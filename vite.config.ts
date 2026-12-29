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
            './src/data/galleyAndBosses.ts',
            './src/data/gameData.ts'
          ],
          'ui-modals': [
            './src/ui/icons.ts',
            './src/ui/modals.ts',
            './src/ui/harborModals.ts',
            './src/ui/galleyAquariumModals.ts',
            './src/utils/poster.ts'
          ]
        }
      }
    }
  }
});
