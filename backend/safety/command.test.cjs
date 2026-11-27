const assert = require('node:assert/strict');
const {test} = require('node:test');
const {childEnv,run} = require('./command.cjs');
test('child inherits only required OS paths and the selected profile', () => {
  assert.deepEqual(childEnv({TEMP:'tmp',DEV_PROXY_TARGET:'x',OPENAI_API_KEY:'x'},'local-unit'),
    {TEMP:'tmp',TAI_APP_ENV:'local-unit',NODE_ENV:'test'});
});
test('forbidden operations never dispatch', () => {
  for (const name of ['seed','reset','db push','migrate dev','deploy','generate','start']) {
    assert.throws(() => run(name,[]),/E_CMD_FORBIDDEN/);
  }
  assert.throws(() => run('unit',['--override']),/E_CMD_FORBIDDEN/);
});
