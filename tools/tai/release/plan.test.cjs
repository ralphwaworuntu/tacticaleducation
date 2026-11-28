'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {classify, plan, productViolations} = require('./plan.cjs');
const manifest = require('./manifest.json');

test('release base is the latest MAIN baseline containing the Live Quiz fix', () => {
  assert.equal(manifest.baseRef, 'df7ef8874e80cd0dc4a257a4c2f5c076ad8c722e');
});

test('guard and local-only files never classify as product', () => {
  for (const file of ['backend/src/config/prisma.ts', 'backend/src/app.ts', 'backend/src/server.ts', 'backend/src/config/env.ts',
    'backend/package.json', 'frontend/src/lib/api.ts', 'frontend/src/lib/media.ts', 'frontend/vite.config.ts', 'frontend/index.html']) {
    assert.equal(classify(file), 'guard', file);
  }
  for (const file of ['backend/safety/environment.cjs', 'tools/tai/migrations.cjs', '.githooks/pre-commit', '.cursor/rules/tai-safety.mdc']) {
    assert.equal(classify(file), 'local-only', file);
  }
});

test('seed files are mixed and must be patched, never copied from dev', () => {
  assert.equal(classify('backend/prisma/seed.ts'), 'mixed');
  assert.match(manifest.mixedPatches['backend/prisma/seed.ts'], /assertSeedAllowed/);
});

test('live quiz gateway keeps the baseline origin check', () => {
  assert.equal(classify('backend/src/modules/live-quiz/liveGateway.ts'), 'mixed');
  assert.match(manifest.mixedPatches['backend/src/modules/live-quiz/liveGateway.ts'], /liveSocketOrigin/);
});

test('plan reports unknown paths instead of silently releasing them', () => {
  const groups = plan([{status: 'A', file: 'unknown/new-file.ts'}]);
  assert.equal(groups.unclassified.length, 1);
});

test('product files with windows or localhost configuration are flagged', () => {
  const files = [{status: 'M', file: 'backend/src/modules/director/x.ts'}];
  assert.equal(productViolations(files, () => "const a = 'http://127.0.0.1:5000';").length, 1);
  assert.equal(productViolations(files, () => 'const a = 1;').length, 0);
});
