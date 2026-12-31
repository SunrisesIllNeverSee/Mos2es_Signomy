// Deterministic inputs for the benchmarks. Everything is generated from fixed
// strings, so results do not move when the repository's own docs change.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SENTENCES = [
  'MO§ES is a governance framework that preserves commitment when AI compresses language.',
  'The platform served 1,200 users and 45 customers during the 2025 pilot.',
  'We are raising a pre-seed round on a SAFE note with a $1.5M target.',
  'Each agent action is checked against the constitution before it is executed.',
  'Latency stayed under 40 ms for 95% of requests across 12 months of traffic.',
  'See https://signomy.xyz and https://github.com/SunrisesIllNeverSee for the live product.',
  'The conservation law is published on Zenodo with doi:10.5281/zenodo.0000000 as the reference [1].',
  'Contact the founder by email to schedule a demo or book a call.',
];

function paragraph(seed, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(SENTENCES[(seed * 7 + i * 3) % SENTENCES.length]);
  }
  return out.join(' ');
}

/**
 * Build a Markdown document with headings, lists, code blocks, links and
 * numbers, roughly `sections` times a ~600-character section.
 */
export function makeMarkdown(title, sections) {
  const lines = [`# ${title}`, '', paragraph(0, 3), ''];
  for (let s = 0; s < sections; s++) {
    lines.push(`## Section ${s + 1}: Market, risks and architecture`, '');
    lines.push(paragraph(s + 1, 4), '');
    for (let i = 0; i < 4; i++) {
      lines.push(`- Item ${i + 1}: ${SENTENCES[(s + i) % SENTENCES.length]}`);
    }
    lines.push('', '```bash', `node bin/fundscore.js . --md # section ${s + 1}`, '```', '');
    lines.push(`![diagram ${s + 1}](https://signomy.xyz/assets/architecture-${s + 1}.png)`, '');
  }
  return lines.join('\n');
}

const FUNDSCORE_YML = [
  'lens:',
  '  round: pre-seed',
  '  teamMode: solo',
  'required:',
  '  readme-exists: true',
  'thresholds:',
  '  warn: 5',
  '  fail: 3',
  '',
].join('\n');

/**
 * Write a repository on disk shaped like this one: investor documents at the
 * root plus `dirs` nested folders of `filesPerDir` source files each.
 * Returns the absolute path of the repository root.
 */
export function makeRepo({ readmeSections, dirs, filesPerDir }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fundscore-bench-'));
  const write = (rel, content) => {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  };

  write('README.md', makeMarkdown('MO§ES / SIGNOMY', readmeSections));
  write('FUNDING.md', makeMarkdown('Funding', 4));
  write('COMPARABLES.md', makeMarkdown('Comparables', 3));
  write('COMP-SCORE.md', makeMarkdown('Honest assessment', 2));
  write('MOSES.md', makeMarkdown('Constitution', 3));
  write('LICENSE', 'All rights reserved.\n');
  write('architecture.html', '<html><body>architecture</body></html>\n');
  write('.fundscore.yml', FUNDSCORE_YML);
  write('package.json', JSON.stringify({ name: 'bench-repo', scripts: { test: 'jest' } }));
  write('.github/workflows/ci.yml', 'name: CI\n');

  for (let d = 0; d < dirs; d++) {
    // Spread folders over several depths so the walk hits its depth limit.
    const depth = (d % 4) + 1;
    const segments = [];
    for (let k = 0; k < depth; k++) segments.push(`pkg${d}_${k}`);
    for (let f = 0; f < filesPerDir; f++) {
      write(path.join(...segments, `module${f}.js`), `module.exports = ${f};\n`);
    }
  }
  // Folders the walk must skip.
  write('node_modules/dep/index.js', 'module.exports = 0;\n');
  write('.git/HEAD', 'ref: refs/heads/main\n');

  return root;
}

/** An in-memory check context, so rubric and quality run without disk I/O. */
export function makeMemoryContext(docs, files) {
  const byName = new Map(Object.entries(docs).map(([k, v]) => [k.toLowerCase(), k]));
  return {
    repoRoot: '/bench',
    files,
    readFile: (f) => (f in docs ? docs[f] : null),
    findFile: (f) => byName.get(f.toLowerCase()) || null,
  };
}
