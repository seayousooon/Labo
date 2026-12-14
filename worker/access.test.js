import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccessIdentity, editionAccess } from './access.js';
const issuer = 'https://icy-frost-20ce.cloudflareaccess.com';
const env = { ACCESS_TEAM_DOMAIN: issuer.slice(8), ACCESS_AUD: 'application-test' };
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign','verify']);
const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'test', alg: 'RS256', use: 'sig' };
const encode = value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
async function token(changes = {}, key = pair.privateKey, header = {}) {
  const claims = { sub: 'personne', email: 'autorise@example.com', iss: issuer, aud: env.ACCESS_AUD, exp: Math.floor(Date.now()/1000)+300, ...changes };
  const body = encode({ alg: 'RS256', kid: 'test', ...header }) + '.' + encode(claims);
  return body + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body))).toString('base64url');
}
const req = jwt => new Request('https://example.com/edition/outils.html', { headers: jwt ? { 'Cf-Access-Jwt-Assertion': jwt, 'Cf-Access-Authenticated-User-Email':'usurpe@example.com' } : {} });
let calls = 0;
const verify = createAccessIdentity(async (url, options) => {
  calls++;
  assert.equal(String(url), issuer + '/cdn-cgi/access/certs');
  assert.equal(options.redirect, 'manual');
  return Response.json({ keys: [jwk] });
});
test('sans jeton : 401', async () => assert.equal((await editionAccess(req(), env, verify)).response.status, 401));
test('faux jeton et signature forgée : 401', async () => {
  const other = await crypto.subtle.generateKey({ name:'RSASSA-PKCS1-v1_5', modulusLength:2048, publicExponent:new Uint8Array([1,0,1]), hash:'SHA-256' }, true, ['sign','verify']);
  for (const jwt of ['faux', await token({}, other.privateKey), await token({}, pair.privateKey, {alg:'none'})])
    assert.equal((await editionAccess(req(jwt), env, verify)).response.status, 401);
});
test('mauvaise audience : 401', async () => assert.equal((await editionAccess(req(await token({aud:'autre'})), env, verify)).response.status, 401));
test('jeton périmé : 401', async () => assert.equal((await editionAccess(req(await token({exp:1})), env, verify)).response.status, 401));
test('bon jeton : identité signée, clés mises en cache', async () => {
  const result = await editionAccess(req(await token()), env, verify);
  assert.deepEqual(result, { identity: {email:'autorise@example.com'} });
  assert.equal(calls, 1);
  assert.deepEqual(await verify(req(await token({aud:['autre', env.ACCESS_AUD]})), env), result.identity);
});
test('émetteur, nbf, expiration absente, e-mail invalide et clé inconnue : 401', async () => {
  for (const changes of [{iss:'https://autre.cloudflareaccess.com'},{nbf:9999999999},{exp:null},{email:null}])
    assert.equal((await editionAccess(req(await token(changes)), env, verify)).response.status, 401);
  assert.equal((await editionAccess(req(await token({},pair.privateKey,{kid:'inconnue'})),env,verify)).response.status,401);
});
test('réglages absents, incomplets ou non fiables : 503 ; aucune requête externe', async () => {
  for (const config of [{},{ACCESS_AUD:'x'},{ACCESS_TEAM_DOMAIN:env.ACCESS_TEAM_DOMAIN},{...env,ACCESS_TEAM_DOMAIN:'https://attaquant.example'}]) {
    assert.equal((await editionAccess(req(await token()), config, () => { throw Error('ne doit pas être appelé'); })).response.status,503);
  }
});
test('clés indisponibles : refus fermé, sans détails internes', async () => {
  const bad = createAccessIdentity(async () => {throw Error('secret interne');});
  const response = (await editionAccess(req(await token()),env,bad)).response;
  assert.equal(response.status,401); assert.doesNotMatch(await response.text(),/secret interne/);
});

test('redirection des clés refusée sans suivre la destination', async () => {
  const redirected = createAccessIdentity(async (_url, options) => {
    assert.equal(options.redirect, 'manual');
    return new Response(null, {status:302, headers:{Location:'https://autre.example/cles'}});
  });
  assert.equal((await editionAccess(req(await token()),env,redirected)).response.status,401);
});
