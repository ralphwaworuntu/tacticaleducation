const assert = require('node:assert/strict');
const { test } = require('node:test');
const { checkProcess, checkProfile } = require('./environment.cjs');

test('selectors and inherited overrides are rejected without exposing values', () => {
  for (const selector of [undefined,'production','local-dev ','LOCAL-DEV','__proto__']) {
    assert.throws(() => checkProcess({TAI_APP_ENV: selector}));
  }
  for (const key of ['database_url','PRISMA_ENGINE','NODE_OPTIONS','DEV_PROXY_TARGET','OPENAI_API_KEY','SMTP_HOST']) {
    assert.throws(() => checkProcess({TAI_APP_ENV:'local-dev',[key]:'canary'}), /^Error: E_OS_OVERRIDE$/);
  }
  assert.throws(() => checkProcess({TAI_APP_ENV:'local-dev',NODE_ENV:'production'}), /MISMATCH/);
  assert.equal(checkProcess({TAI_APP_ENV:'local-stg',NODE_ENV:'production'}), 'local-stg');
});
test('profile identity, unit isolation and explicit test URL', () => {
  const fields = {TAI_WORKTREE_ID:'tactical-ai-office-dev',NODE_ENV:'test'};
  assert.throws(() => checkProfile('local-unit',fields), /UNIT/);
  assert.throws(() => checkProfile('local-test',{...fields,DATABASE_URL:'fake'}), /TEST_URL_REQUIRED/);
  assert.throws(() => checkProfile('local-test',{...fields,SMTP_HOST:'fake'}), /FORBIDDEN/);
  assert.throws(() => checkProfile('local-test',{...fields,TAI_WORKTREE_ID:'other'}), /WORKTREE/);
});
