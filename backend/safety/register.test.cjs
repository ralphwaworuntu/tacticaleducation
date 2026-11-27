const assert = require('node:assert/strict');
const {test} = require('node:test');
const {validateDatabase, checkSeparation} = require('./database.cjs');
const {checkProcess,checkProfile} = require('./environment.cjs');
const dev = 'tactical_education_dev';
function target(host='127.0.0.1',port='3316',database=dev,user='tai_dev_app'){
  return ['mysql:','//',user,':','FAKE','@',host,':',port,'/',database].join('');
}
function rejects(id,reason,values,profile='local-dev'){
  test(id,{concurrency:false},t=>{
    let calls = 0;
    const trap = () => {calls++; throw Error('unexpected network operation');};
    t.mock.method(require('node:dns'),'lookup',trap);
    t.mock.method(require('node:net').Socket.prototype,'connect',trap);
    for(const input of values) assert.throws(()=>validateDatabase(input,profile),{message:reason});
    assert.equal(calls,0);
  });
}
rejects('NS-01','E_DB_URL_EMPTY',['']);
rejects('NS-02','E_DB_URL_MALFORMED',[' \n',target()+'\0']);
rejects('NS-03','E_DB_URL_MALFORMED',['mysql//x','mysql://:@:/']);
rejects('NS-04','E_DB_PROTO',[target().replace('mysql:','postgresql:')]);
for(const [id,hosts] of Object.entries({
  'NS-05':['prod-db.example.invalid'],'NS-06':['203.0.113.10'],'NS-07':['192.168.0.10'],
  'NS-08':['localhost','127.0.0.2','[::1]','0x7f.1','2130706433','127.1'],
})) rejects(id,'E_DB_HOST',hosts.map(h=>target(h)));
rejects('NS-09','E_DB_URL_MALFORMED',['127.0.0.1@other','host\\path','127.0.0.1%40other'].map(h=>target(h)));
rejects('NS-10','E_DB_PORT',['3306','33060','0','65536'].map(p=>target(undefined,p)));
test('NS-11',()=>assert.throws(()=>validateDatabase(target(),'local-dev','app',null),{message:'E_DB_PORT_UNSET'}));
rejects('NS-12','E_DB_NAME',['tactical_education','tactical_education_prod'].map(d=>target(undefined,undefined,d)));
rejects('NS-13','E_DB_NAME',[dev+'_x',dev.toUpperCase(),dev+'%00','tactical%5Feducation_dev','x_test'].map(d=>target(undefined,undefined,d)));
rejects('NS-14','E_DB_USER_FORBIDDEN',[target(undefined,undefined,dev,'root')]);
rejects('NS-15','E_DB_USER_FORBIDDEN',['admin','mysql.sys','debian-sys-maint',''].map(u=>target(undefined,undefined,dev,u)));
rejects('NS-16','E_DB_USER_MISMATCH',[target(undefined,undefined,dev,'tai_test')]);
rejects('NS-17','E_DB_PARAM',['socket=C:\\x','sslaccept=accept_invalid_certs','schema=x','connection_limit=1&connection_limit=2'].map(q=>target()+'?'+q));
const fields={NODE_ENV:'test',PORT:'5001',APP_URL:'http://127.0.0.1:5174',FRONTEND_URL:'http://127.0.0.1:5174',TAI_WORKTREE_ID:'tactical-ai-office-dev'};
test('NS-18',()=>assert.throws(()=>checkProfile('local-test',{...fields,TEST_DATABASE_URL:''}),{message:'E_TEST_URL_REQUIRED'}));
test('NS-19',()=>assert.throws(()=>checkProfile('local-test',{...fields,DATABASE_URL:target()}),{message:'E_TEST_URL_REQUIRED'}));
test('NS-20',()=>assert.throws(()=>checkProfile('local-test',{...fields,TEST_DATABASE_URL:target(undefined,undefined,dev,'tai_test')}),{message:'E_DB_NAME'}));
test('NS-21',()=>assert.throws(()=>checkSeparation({'local-dev':{DATABASE_URL:target()},'local-test':{TEST_DATABASE_URL:target(undefined,undefined,dev,'tai_test')},'local-stg':{DATABASE_URL:target(undefined,undefined,dev,'tai_stg_app')}}),{message:'E_DB_SAME_TARGET'}));
test('NS-30',()=>assert.throws(()=>checkProcess({TAI_APP_ENV:'local-dev',NODE_ENV:'production'}),{message:'E_NODEENV_MISMATCH'}));
test('NS-31',()=>assert.throws(()=>checkProfile('local-stg',{...fields,NODE_ENV:'production',PORT:'5002',APP_URL:'http://127.0.0.1:4173',FRONTEND_URL:'http://127.0.0.1:4173',DATABASE_URL:target('example.invalid')}),{message:'E_DB_HOST'}));
test('NS-32',()=>{for(const value of ['staging','prod','Production','local-dev ','LOCAL-DEV'])assert.throws(()=>checkProcess({TAI_APP_ENV:value}),{message:'E_ENV_UNKNOWN'});});
test('NS-33',()=>assert.throws(()=>checkProcess({}),{message:'E_ENV_MISSING'}));
test('NS-34',()=>assert.throws(()=>checkProcess({TAI_APP_ENV:'production'}),{message:'E_ENV_PROD_DISABLED'}));
test('NS-35',()=>assert.throws(()=>checkProcess({TAI_APP_ENV:'local-test',DATABASE_URL:'canary'}),{message:'E_OS_OVERRIDE'}));
test('NS-52',()=>{for(const name of ['NODE_OPTIONS','PRISMA_QUERY_ENGINE_LIBRARY'])assert.throws(()=>checkProcess({TAI_APP_ENV:'local-dev',[name]:'fixture'}),{message:'E_OS_OVERRIDE'});});
test('NS-53',()=>{for(const name of ['SMTP_HOST','OPENAI_API_KEY'])assert.throws(()=>checkProfile('local-test',{...fields,[name]:'fixture'}),{message:'E_ENV_FORBIDDEN_KEY'});});
