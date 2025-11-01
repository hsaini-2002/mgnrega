#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const fsp = fs.promises;
const strip = require('strip-comments');
const fg = require('fast-glob');

(async () => {
  const cwd = process.cwd();
  const patterns = [
    'backend/**/*.js',
    'frontend/**/*.js',
    '*.js'
  ];
  const ignore = [
    '**/node_modules/**',
    'frontend/build/**',
    '**/dist/**',
    'frontend/.next/**',
    '**/coverage/**',
    '**/.cache/**'
  ];

  const files = await fg(patterns, { cwd, ignore, dot: false, onlyFiles: true, unique: true });
  let changed = 0;
  for (const rel of files) {
    const abs = path.join(cwd, rel);
    const src = await fsp.readFile(abs, 'utf8');
    const out = strip(src, { preserveNewlines: true });
    if (out !== src) {
      await fsp.writeFile(abs, out, 'utf8');
      changed++;
    }
  }
  console.log(`Processed ${files.length} .js files, modified ${changed}.`);
})();
