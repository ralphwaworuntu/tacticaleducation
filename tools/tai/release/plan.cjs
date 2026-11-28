'use strict';
// Rencana branch rilis produksi (READ-ONLY): mengklasifikasi setiap perubahan dev terhadap baseRef dan
// memeriksa bahwa file kategori "product" bebas konfigurasi Windows/localhost/pengaman lokal.
// Tidak membuat branch, tidak menyentuh database, jaringan atau produksi.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const manifest = require('./manifest.json');
const root = path.resolve(__dirname, '../../..');

function classify(file) {
  for (const rule of manifest.rules) {
    if (rule.patterns.some(p => new RegExp(p).test(file))) return rule.category;
  }
  return 'unclassified';
}

function changedFiles(git = (...a) => execFileSync('git', a, {cwd: root, encoding: 'utf8'})) {
  const out = git('diff', '--name-status', '--no-renames', manifest.baseRef, 'HEAD');
  return out.split('\n').filter(Boolean).map(line => {
    const [status, ...rest] = line.split('\t');
    return {status, file: rest.join('\t')};
  });
}

function productViolations(files, read = f => fs.readFileSync(path.join(root, f), 'utf8')) {
  const patterns = manifest.forbiddenInProduct.map(p => new RegExp(p));
  const found = [];
  for (const {status, file} of files) {
    if (manifest.forbiddenExempt.some(p => new RegExp(p).test(file))) continue;
    if (status === 'D' || classify(file) !== 'product' || !/\.(ts|tsx|js|cjs|mjs|json|sql|prisma)$/.test(file)) continue;
    const text = read(file);
    for (const pattern of patterns) {
      const match = pattern.exec(text);
      if (match) found.push({file, pattern: pattern.source, sample: match[0]});
    }
  }
  return found;
}

function plan(files = changedFiles()) {
  const groups = {product: [], mixed: [], 'local-only': [], guard: [], unclassified: []};
  for (const {status, file} of files) groups[classify(file)].push(`${status} ${file}`);
  return groups;
}

if (require.main === module) {
  const files = changedFiles();
  const groups = plan(files);
  const violations = productViolations(files);
  for (const [name, list] of Object.entries(groups)) console.log(`${name}: ${list.length}`);
  for (const file of Object.keys(manifest.mixedPatches)) console.log(`mixed -> ${file}: ${manifest.mixedPatches[file]}`);
  if (groups.unclassified.length) console.error('UNCLASSIFIED:\n' + groups.unclassified.join('\n'));
  if (violations.length) console.error('PRODUCT FILES WITH LOCAL CONFIG:\n' + violations.map(v => `${v.file} (${v.sample})`).join('\n'));
  const mixedMissing = groups.mixed.map(x => x.slice(2)).filter(f => !manifest.mixedPatches[f]);
  if (mixedMissing.length) console.error('MIXED WITHOUT PATCH NOTE:\n' + mixedMissing.join('\n'));
  process.exitCode = groups.unclassified.length || violations.length || mixedMissing.length ? 1 : 0;
}
module.exports = {classify, plan, productViolations, changedFiles};
