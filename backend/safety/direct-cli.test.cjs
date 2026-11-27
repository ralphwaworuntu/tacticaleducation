const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname,'..');

function fixture(t) {
  const parent = fs.realpathSync(os.tmpdir());
  const cwd = fs.mkdtempSync(path.join(parent,'tai-cli-test-'));
  t.after(()=>{
    if (path.dirname(fs.realpathSync(cwd)) !== parent || !path.basename(cwd).startsWith('tai-cli-test-')) throw Error('E_TEMP_PATH');
    fs.rmSync(cwd,{recursive:true,force:true});
  });
  const pkg = require('../package.json');
  for (const dir of ['prisma','safety']) fs.mkdirSync(path.join(cwd,dir));
  for (const name of ['prisma/seed.ts','safety/command.cjs','safety/environment.cjs','safety/database.cjs','tsconfig.json'])
    fs.copyFileSync(path.join(root,name),path.join(cwd,name));
  fs.writeFileSync(path.join(cwd,'prisma/schema.prisma'), 'datasource db {\n provider = "mysql"\n url = env("DATABASE_URL")\n}\nmodel Fixture {\n id Int @id\n}\n');
  fs.writeFileSync(path.join(cwd,'package.json'),JSON.stringify({name:'tai-fixture',prisma:pkg.prisma,scripts:{seed:pkg.scripts.seed}}));
  const log = path.join(cwd,'events.txt');
  const preload = path.join(__dirname,'fixtures/cli-sentinel.cjs').split(path.sep).join('/');
  return function run(args, probeWithURL = false, childEnvironment = {}) {
    fs.writeFileSync(log,'');
    const env={SystemRoot:process.env.SystemRoot,PATH:path.dirname(process.execPath),TEMP:cwd,TMP:cwd,
      APPDATA:cwd,LOCALAPPDATA:cwd,USERPROFILE:cwd,HOME:cwd,CHECKPOINT_DISABLE:'1',
      PRISMA_HIDE_UPDATE_MESSAGE:'1',PRISMA_GENERATE_SKIP_AUTOINSTALL:'1',
      NODE_OPTIONS:'--require "'+preload+'"',TAI_SENTINEL_LOG:log};
    if (probeWithURL) env.DATABASE_URL=['mysql:','//tai_dev_mig:','fixture','@127.0.0.1:3316/tactical_education_dev'].join('');
    const result=spawnSync(process.execPath,args,{cwd,env:{...env,...childEnvironment},encoding:'utf8',timeout:15000});
    const events=fs.readFileSync(log,'utf8').trim();
    assert.equal(result.error,undefined);
    assert.notEqual(result.status,0);
    if (probeWithURL) return {events,output:result.stdout+result.stderr};
    assert.equal(events,'','unexpected sentinel event: '+events);
    return result.stdout + result.stderr;
  };
}
test('NS-44 actual local CLI entry points select the checked-in refusal stub',t=>{
  const run=fixture(t);
  const pkg=require('../package.json');
  assert.equal(pkg.scripts.seed,'node safety/command.cjs forbidden');
  assert.ok(!pkg.scripts.preseed && !pkg.scripts.postseed);
  const npm = path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
  assert.match(run([npm,'--offline','--no-update-notifier','run','seed']),/E_CMD_FORBIDDEN/);
  assert.match(run([path.join(root,'node_modules/ts-node/dist/bin.js'),'--transpile-only','prisma/seed.ts']),/E_CMD_FORBIDDEN/);
  assert.match(run([path.join(root,'node_modules/prisma/build/index.js'),'db','seed']),/E_CMD_FORBIDDEN/);
});
test('NS-48 with a synthetic URL records the direct CLI boundary',t=>{
  const run=fixture(t);
  for (const args of [['migrate','reset','--force'],['db','push'],['migrate','dev']]) {
    const {events,output}=run([path.join(root,'node_modules/prisma/build/index.js'),...args],true);
    // This is evidence of an uncovered direct CLI path, not a product guard PASS.
    assert.match(events,/^child-spawn(?:\nchild-spawn)*$/);
    assert.match(output,/E_TEST_SENTINEL/);
  }
});
test('NS-48 direct Prisma CLI rejects missing database URL before engine dispatch',t=>{
  const run=fixture(t);
  for (const args of [['migrate','reset','--force'],['db','push'],['migrate','dev']]) {
    const output=run([path.join(root,'node_modules/prisma/build/index.js'),...args]);
    assert.match(output,/Environment variable not found:\s*DATABASE_URL/);
  }
});
test('NS-48 general child gets no migration URL even when a synthetic parent holds one',t=>{
  const {childEnv}=require('./command.cjs');
  const parent={DATABASE_URL:['mysql:','//tai_dev_mig:','fixture','@127.0.0.1:3316/tactical_education_dev'].join(''),DIRECT_URL:'fixture',MYSQL_PWD:'fixture'};
  const inherited=childEnv(parent,'local-unit');
  for(const name of Object.keys(parent)) assert.ok(!(name in inherited));
  const run=fixture(t);
  for(const args of [['migrate','reset','--force'],['db','push'],['migrate','dev']]){
    assert.match(run([path.join(root,'node_modules/prisma/build/index.js'),...args],false,inherited),/Environment variable not found:\s*DATABASE_URL/);
  }
});
