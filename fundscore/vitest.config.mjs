import { defineConfig } from 'vitest/config';
import codspeedPlugin from '@codspeed/vitest-plugin';

// Used only for the benchmarks (`npm run bench`). Unit tests run with Jest.
export default defineConfig({
  plugins: [codspeedPlugin()],
  test: {
    include: [],
    benchmark: {
      include: ['bench/**/*.bench.mjs'],
    },
  },
});
