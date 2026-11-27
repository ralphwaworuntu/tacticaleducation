import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {localNetwork,checkEnvFiles,checkBind,filterRedirect} from './local-network.mts';
import {verifyDirectory} from './verify-dist.mjs';

for(const [id,values] of Object.entries({
  'NS-37':['http://203.0.113.5:5000'],
  'NS-38':['https://tacticaleducation.id','https://app.tacticaleducation.id','https://api.tacticaleducation.id'],
  'NS-39':['http://203.0.113.5:5000','http://192.168.0.10:5000','http://localhost:5000','http://127.0.0.1:5000@evil.invalid','http://127.0.0.1:5000/api','http://127.0.0.1:5001'],
})) test(id,t=>{
  let calls=0;
  t.mock.method(http,'request',()=>{calls++;throw Error('network');});
  for(const value of values) assert.throws(()=>localNetwork('local-dev',Object.keys({DEV_PROXY_TARGET:value})),{message:'E_PROXY_TARGET'});
  assert.equal(localNetwork('local-dev',[]).backend,'http://127.0.0.1:5000');
  assert.equal(calls,0);
});
test('NS-40',async t=>{
  const listen=async server=>{
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
    t.after(()=>new Promise(resolve=>server.close(resolve)));
    return 'http://127.0.0.1:'+server.address().port;
  };
  const backend=await listen(http.createServer((_,res)=>{res.writeHead(302,{Location:'http://203.0.113.5/'});res.end();}));
  const proxy=await listen(http.createServer((_,res)=>{
    http.get(backend,upstream=>{
      filterRedirect(upstream,backend);
      res.writeHead(upstream.statusCode,upstream.headers);
      upstream.pipe(res);
    }).on('error',()=>res.destroy());
  }));
  const response=await fetch(proxy,{redirect:'manual'});
  await response.text();
  assert.equal(response.status,502);
  assert.equal(response.headers.has('location'),false);
});
test('NS-42',()=>{
  for(const profile of ['local-dev','local-stg']) assert.throws(()=>localNetwork(profile,['VITE_API_URL']),{message:'E_VITE_API_URL'});
  assert.throws(()=>checkEnvFiles(['.env.production']),{message:'E_REPO_ENV'});
});
test('NS-43',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tai-dist-test-'));
  const file=path.join(dir,'fixture.js');
  try {
    fs.writeFileSync(file,'fetch("https://api.example.invalid")');
    assert.throws(()=>verifyDirectory(dir),{message:'E_DIST_URL: fixture.js'});
  } finally { fs.unlinkSync(file); fs.rmdirSync(dir); }
});
test('NS-54',()=>{
  for(const host of [true,undefined,'0.0.0.0'])assert.throws(()=>checkBind(host,5173,true,5173),{message:'E_BIND'});
  checkBind('127.0.0.1',5173,true,5173);
  assert.match(fs.readFileSync(new URL('../../backend/src/server.ts',import.meta.url),'utf8'),/server\.listen\(port, '127\.0\.0\.1'/);
});
