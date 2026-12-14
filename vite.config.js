import { defineConfig } from 'vite';

// ref/ fica fora do build: só o que está em public/ e o que src/ importa entra em dist/.
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'], // modelos 3D
  server: { host: true },
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 900,
  },
});
