// The replay viewer: `npm run replay`. A local page that plays back a bug report's game in the real client,
// turn by turn. Not part of the app build (vite.config.ts at the root) nor of tsc/eslint (they cover src/).
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: here,
  server: { port: 5199, open: '/', fs: { allow: [repo] } },
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
});
