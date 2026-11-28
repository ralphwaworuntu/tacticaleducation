'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const manifest=require('./migration-manifest.json');
const additive=require('./additive-migrations.json');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const baseline='a16971aecb5782613f8c256155778bf83bbca570075945422dd82ff41315e738';
// Credential-free request for independent operator review. No arbitrary arguments,
// credential files, child processes, network calls or engine dispatch here.
function prepare(args,environment) {
  if(args.length!==2 || args[0]!=='review-deploy' || !['local-dev','local-stg'].includes(args[1])) throw Error('E_CMD_FORBIDDEN');
  if(Object.keys(environment).some(k=>/^(?:.*DATABASE_URL|DIRECT_URL|SHADOW_DATABASE_URL|NODE_OPTIONS|NODE_PATH|PRISMA_.*|MYSQL.*)$/i.test(k))) throw Error('E_OS_OVERRIDE');
  if(digest(JSON.stringify(manifest))!==baseline) throw Error('E_MIGRATION_MANIFEST');
  const directory=path.resolve(__dirname,'../../backend/prisma/migrations');
  const names=manifest.map(([f])=>path.basename(path.dirname(f)));
  const added=additive.map(([f])=>path.basename(path.dirname(f)));
  if(fs.readdirSync(directory).filter(x=>x!=='migration_lock.toml').sort().join()!==[...names,...added].sort().join()) throw Error('E_MIGRATION_MANIFEST');
  for(const [file,hash] of additive){
    const full=path.resolve(__dirname,'../..',file);
    if(fs.realpathSync(full).toLowerCase()!==full.toLowerCase()||digest(Buffer.from(fs.readFileSync(full,'utf8').replace(/\r\n/g,'\n')))!==hash) throw Error('E_MIGRATION_MANIFEST');
  }
  for(const [file,hash] of manifest){
    const full=path.resolve(__dirname,'../..',file);
    if(fs.realpathSync(full).toLowerCase()!==full.toLowerCase()||digest(fs.readFileSync(full))!==hash) throw Error('E_MIGRATION_MANIFEST');
  }
  return {target:args[1],operation:'review-deploy',manifest:baseline,migrations:names,additive:added,execution:'HOLD'};
}
if(require.main===module){
  try {console.log(JSON.stringify(prepare(process.argv.slice(2),process.env)));}
  catch(e){console.error(['E_CMD_FORBIDDEN','E_OS_OVERRIDE','E_MIGRATION_MANIFEST'].includes(e.message)?e.message:'E_PREFLIGHT');process.exitCode=1;}
}
module.exports={prepare};
