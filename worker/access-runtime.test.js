import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('Access dans workerd avec la date de compatibilité de production', async () => {
  const config = JSON.parse(readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8'));
  const pair = await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const jwk = {...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'runtime',alg:'RS256'};
  const env = {ACCESS_TEAM_DOMAIN:config.vars.ACCESS_TEAM_DOMAIN, ACCESS_AUD:config.vars.ACCESS_AUD};
  const issuer = 'https://' + env.ACCESS_TEAM_DOMAIN.replace(/^https:\/\//,'');
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const text = encode({alg:'RS256',kid:'runtime'}) + '.' + encode({iss:issuer,aud:env.ACCESS_AUD,sub:'test',email:'runtime@example.com',exp:Math.floor(Date.now()/1000)+300});
  const token = text + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(text))).toString('base64url');
  const source = readFileSync(new URL('./access.js',import.meta.url),'utf8').replace(/^export /gm,'');
  const script = source + `\nconst verify = createAccessIdentity(async (url, options) => {
    new Request(url, options); // Le runtime réel valide les options de fetch.
    return Response.json({keys:[${JSON.stringify(jwk)}]});
  });
  export default {async fetch(request){
    const result = await editionAccess(request, ${JSON.stringify(env)}, verify);
    return result.response || Response.json({authorized:true});
  }};`;
  const mf = new Miniflare(convertV4MiniflareOptions({modules:true,compatibilityDate:config.compatibility_date,script}));
  try {
    assert.equal((await mf.dispatchFetch('http://localhost/edition/')).status,401);
    const good = await mf.dispatchFetch('http://localhost/edition/',{headers:{'Cf-Access-Jwt-Assertion':token}});
    assert.equal(good.status,200);
    assert.deepEqual(await good.json(),{authorized:true});
  } finally {await mf.dispose();}
});
