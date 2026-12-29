import { defineConfig } from 'vite'
import riot from 'rollup-plugin-riot'
import { twd, removeMockServiceWorker } from 'twd-js/vite-plugin'
import istanbul from 'vite-plugin-istanbul'

// Only CI is read here, so this avoids adding @types/node to the project.
declare const process: { env: { CI?: string } }

// rollup-plugin-riot is the plugin used by the official riot/vite-spa-template.
// It compiles the .riot files with @riotjs/compiler. "hot" adds Riot hot reload
// in the dev server.
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    riot({
      hot: true,
    }),
    twd({
      testFilePattern: '/**/*.twd.test.ts',
      search: true,
      pace: true,
    }),
    removeMockServiceWorker(),
    istanbul({
      include: 'src/*',
      exclude: ['node_modules', '**/*.twd.test.ts', '**/twd-tests/**'],
      requireEnv: !process.env.CI,
      extension: ['.ts', '.riot'],
      checkProd: false, // keeps coverage on with NODE_ENV=production, which dev:ci sets
    }),
  ],
  build: {
    modulePreload: { polyfill: false },
  },
  server: {
    watch: {
      ignored: ['**/data/data.json', '**/data/routes.json'],
    },
  },
})
