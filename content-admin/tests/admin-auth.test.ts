import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../lib/admin-auth.ts',import.meta.url),'utf8');
const logout=source.slice(source.indexOf('export async function deleteAdminSession')).replace('export ','');
test('logout expires the session with the attributes required by the production __Host- prefix',async()=>{
 for(const mode of ['production','development']){
  let received:unknown[]=[];
  const name=mode==='production'?'__Host-vivaci_admin_session':'vivaci_admin_session';
  await vm.runInNewContext(logout+'; deleteAdminSession();',{
   process:{env:{NODE_ENV:mode}},COOKIE_NAME:name,cookies:async()=>({set:(...args:unknown[])=>{received=args;}}),
  });
  assert.equal(received[0],name);assert.equal(received[1],'');
  const options=received[2] as Record<string,unknown>;
  assert.equal(options.maxAge,0);assert.equal(options.path,'/');assert.equal(options.secure,mode==='production');assert.equal(options.httpOnly,true);assert.equal(options.sameSite,'strict');
 }
});
