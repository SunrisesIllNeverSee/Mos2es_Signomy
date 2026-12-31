import fs from 'node:fs';
import { afterAll, bench, describe } from 'vitest';

import { score } from '../src/core/scorer.js';
import { listFiles } from '../src/core/loader.js';
import { inferLens } from '../src/core/lens.js';
import { runRubric } from '../src/core/rubric.js';
import { computeQuality } from '../src/core/quality.js';
import { toMarkdown } from '../src/core/format.js';
import { makeMarkdown, makeMemoryContext, makeRepo } from './fixtures.mjs';

// About the size of this repository: a long README and a few dozen files.
const smallRepo = makeRepo({ readmeSections: 15, dirs: 8, filesPerDir: 4 });
// A larger code repository: ~2,000 files spread over the depth limit.
const largeRepo = makeRepo({ readmeSections: 40, dirs: 100, filesPerDir: 20 });

afterAll(() => {
  fs.rmSync(smallRepo, { recursive: true, force: true });
  fs.rmSync(largeRepo, { recursive: true, force: true });
});

const docs = {
  'README.md': makeMarkdown('MO§ES / SIGNOMY', 15),
  'FUNDING.md': makeMarkdown('Funding', 4),
  'COMPARABLES.md': makeMarkdown('Comparables', 3),
  'MOSES.md': makeMarkdown('Constitution', 3),
  LICENSE: 'All rights reserved.\n',
};
const longDocs = { ...docs, 'README.md': makeMarkdown('MO§ES / SIGNOMY', 120) };

const fileList = Array.from({ length: 2000 }, (_, i) => `pkg${i % 100}/sub/module${i}.js`);
const memoryCtx = makeMemoryContext(docs, Object.keys(docs).concat(fileList));
const longCtx = makeMemoryContext(longDocs, Object.keys(longDocs).concat(fileList));

const report = score(smallRepo);

describe('score (end to end)', () => {
  bench('small repo', () => {
    score(smallRepo);
  });

  bench('large repo', () => {
    score(largeRepo);
  });
});

describe('loader', () => {
  bench('listFiles large repo', () => {
    listFiles(largeRepo);
  });
});

describe('quality heuristics', () => {
  bench('computeQuality README', () => {
    computeQuality(memoryCtx);
  });

  bench('computeQuality long README', () => {
    computeQuality(longCtx);
  });
});

describe('rubric', () => {
  bench('runRubric 2000 files', () => {
    runRubric(memoryCtx, { weights: { license: 6 }, required: { 'readme-exists': true } });
  });
});

describe('lens', () => {
  bench('inferLens docs', () => {
    inferLens([docs['README.md'], docs['FUNDING.md']], {});
  });
});

describe('format', () => {
  bench('toMarkdown', () => {
    toMarkdown(report);
  });
});
