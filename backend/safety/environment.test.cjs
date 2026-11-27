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
test('complete synthetic profile passes only for its own endpoint', () => {
  const fields = { NODE_ENV:'test', TAI_WORKTREE_ID:'tactical-ai-office-dev', PORT:'5001',
    FRONTEND_URL:'http://127.0.0.1:5174', APP_URL:'http://127.0.0.1:5174',
    TEST_DATABASE_URL:['mysql:', '//tai_test:', 'FAKE@127.0.0.1:3316/tactical_education_test'].join('') };
  assert.equal(checkProfile('local-test',fields).DATABASE_URL, fields.TEST_DATABASE_URL);
  assert.throws(() => checkProfile('local-test',{...fields, PORT:'5000'}), /LOCAL_ORIGIN/);
  assert.throws(() => checkProfile('local-test',{...fields, DATABASE_URL:'unused'}), /FORBIDDEN/);
});
test('cross-profile doctor rejects reused databases and passwords', () => {
  const {checkSeparation} = require('./database.cjs');
  const profiles = {};
  for (const suffix of ['dev','test','stg']) {
    const account = suffix === 'test' ? 'tai_test' : 'tai_' + suffix + '_app';
    const key = suffix === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
    profiles['local-' + suffix] = { [key]: 'mysql://' + account + ':fake-' + suffix +
      '@127.0.0.1:3316/tactical_education_' + suffix };
  }
  checkSeparation(profiles);
  const stage = profiles['local-stg'].DATABASE_URL;
  profiles['local-stg'].DATABASE_URL = stage.replace('fake-stg','fake-dev');
  assert.throws(() => checkSeparation(profiles),/SHARED_CREDENTIAL/);
  profiles['local-stg'].DATABASE_URL = stage.replace('education_stg','education_dev');
  assert.throws(() => checkSeparation(profiles),{message:'E_DB_SAME_TARGET'});
});
test('unit mode exits before profile IO even when no operator profile exists', () => {
  const { spawnSync } = require('node:child_process');
  const modulePath = require.resolve('./environment.cjs');
  const result = spawnSync(process.execPath,['-e','require(process.argv[1]).loadProfile()',modulePath],
    {env:{TAI_APP_ENV:'local-unit',SystemRoot:process.env.SystemRoot},encoding:'utf8'});
  assert.equal(result.status,1);
  assert.match(result.stderr,/E_UNIT_NO_DATABASE/);
  assert.doesNotMatch(result.stderr,/E_PROFILE_READ/);
});
