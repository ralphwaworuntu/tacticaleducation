import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localNetwork,allowedLocation} from './local-network.mts';
import {verifyText} from './verify-dist.mjs';
test('artifact text rejects an external endpoint without printing it', () => {
  assert.throws(()=>verifyText('fetch("https://example.invalid/api")'),/^Error: E_DIST_URL$/);
  verifyText('fetch("http://127.0.0.1:5002/api/v1")');
});
test('only fixed local endpoints and profiles', () => {
  assert.equal(localNetwork('local-dev',[]).backend,'http://127.0.0.1:5000');
  assert.equal(localNetwork('local-stg',[]).backend,'http://127.0.0.1:5002');
  for(const key of ['dev_proxy_target','VITE_API_URL','https_proxy']) assert.throws(()=>localNetwork('local-dev',[key]));
  assert.throws(()=>localNetwork('production',[]));
});
test('reject redirects leaving the exact backend origin', () => {
  const base=localNetwork('local-dev',[]).backend;
  for(const loc of ['//example.invalid','https://example.invalid','http://localhost:5000','data:text/plain,n']) assert.equal(allowedLocation(loc,base),false);
  assert.equal(allowedLocation('/api/v1',base),true);
});
