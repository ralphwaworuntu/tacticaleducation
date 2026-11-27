const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

test('scanner checks the index even after a synthetic secret is removed from disk', () => {
  const tmpRoot = fs.realpathSync(os.tmpdir());
  const cwd = fs.mkdtempSync(path.join(tmpRoot,'tai-synthetic-index-'));
  const options = {cwd, encoding:'utf8',env:{
    PATH:process.env.PATH, SystemRoot:process.env.SystemRoot,
    GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:process.platform === 'win32' ? 'NUL' : '/dev/null',
  }};
  const git = (...args) => assert.equal(spawnSync('git',args,options).status,0);
  const scan = () => spawnSync(process.execPath,[path.join(__dirname,'secret-scan.cjs')],options);
  try {
    git('init','-q','--template=');
    const file = path.join(cwd,'sample.txt');
    fs.writeFileSync(file,'JWT_ACCESS_'+'SECRET='+'CANARY-SYNTHETIC');
    git('add','--','sample.txt');
    fs.writeFileSync(file,'safe text');
    const result = scan();
    assert.equal(result.status,1);
    assert.match(result.stderr,/E_SECRET_CONTENT/);
    assert.doesNotMatch(result.stderr+result.stdout,/CANARY/);
    const toolsDir = path.join(cwd,'tools','tai');
    fs.mkdirSync(toolsDir,{recursive:true});
    fs.copyFileSync(path.join(__dirname,'secret-scan.cjs'),path.join(toolsDir,'secret-scan.cjs'));
    const hooks = path.resolve(__dirname,'../../.githooks');
    const hook = spawnSync('git',['-c','core.hooksPath='+hooks,'hook','run','pre-commit'],options);
    assert.notEqual(hook.status,0);
    assert.match(hook.stderr,/E_SECRET_CONTENT/);
    assert.doesNotMatch(hook.stderr,/CANARY/);
    git('add','--','sample.txt');
    assert.equal(scan().status,0);
  } finally {
    const dir = fs.realpathSync(cwd);
    if(path.dirname(dir) !== tmpRoot || !path.basename(dir).startsWith('tai-synthetic-index-')) throw Error('E_TEMP_PATH');
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
