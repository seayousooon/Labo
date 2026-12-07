import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './contact-index.js';
const origin = 'https://labo.allonsalaplage.workers.dev';
const env = { ALLOWED_ORIGIN: origin, TURNSTILE_SITE_KEY: 'test-public', TURNSTILE_SECRET_KEY: 'test-only', TURNSTILE_ACTION: 'soumission' };
const payload = { email: 'test@example.org', sujet: 'Test', message: 'Message fictif', turnstileToken: 'token' };
const request = (method = 'GET', body, site = origin, path = '/contact') => new Request('https://contact.example' + path, { method, headers: { Origin: site, 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
test('configuration publique et prévol limités au site, sans cookies ni secret', async () => {
  const r = await worker.fetch(request(), env);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { siteKey: env.TURNSTILE_SITE_KEY, action: 'soumission' });
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(r.headers.get('Set-Cookie'), null);
  assert.equal((await worker.fetch(request(), { ALLOWED_ORIGIN: origin })).status, 503);
  const preflight = new Request('https://contact.example/contact', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' } });
  assert.equal((await worker.fetch(preflight, env)).status, 204);
});
test('routes privées, mauvaise origine, corps invalide et jeton absent refusés avant stockage', async () => {
  const blocked = { ...env, OUTILS: { put() { throw Error('Aucune écriture attendue'); } } };
  for (const path of ['/edition/outils.html', '/api/commentaires', '/api/fiches', '/contacts/a.json']) assert.equal((await worker.fetch(request('GET', undefined, origin, path), blocked)).status, 404);
  assert.equal((await worker.fetch(request('POST', payload, 'https://evil.example'), blocked)).status, 403);
  assert.equal((await worker.fetch(new Request('https://contact.example/contact', { method: 'POST', body: '{}' }), blocked)).status, 403);
  assert.equal((await worker.fetch(request('POST', { ...payload, email: 'invalide' }), blocked)).status, 400);
  assert.equal((await worker.fetch(request('POST', { ...payload, message: 'a'.repeat(33000) }), blocked)).status, 400);
  assert.equal((await worker.fetch(request('POST', { ...payload, turnstileToken: '' }), blocked)).status, 400);
});
test('Turnstile vérifié côté serveur, puis confirmation uniquement après R2', async () => {
  const previous = globalThis.fetch;
  let result = { success: true, hostname: new URL(origin).hostname, action: 'soumission' };
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(options.body.get('secret'), env.TURNSTILE_SECRET_KEY);
    return Response.json(result);
  };
  try {
    let writes = 0;
    const storage = { put: async (key, body, options) => {
      writes++;
      assert.match(key, /^contacts\/\d{4}-\d{2}-\d{2}\/[\w-]+\.json$/);
      assert.equal(JSON.parse(body).message, payload.message);
      assert.equal(options.onlyIf.get('If-None-Match'), '*');
      return { key };
    } };
    const e = { ...env, OUTILS: storage };
    for (const invalid of [{ success: false }, { success: true, hostname: 'evil.example', action: 'soumission' }, { success: true, hostname: new URL(origin).hostname, action: 'wrong' }]) {
      result = invalid;
      assert.equal((await worker.fetch(request('POST', payload), e)).status, 403);
    }
    assert.equal(writes, 0);
    result = { success: true, hostname: new URL(origin).hostname, action: 'soumission' };
    assert.equal((await worker.fetch(request('POST', payload), e)).status, 201);
    assert.equal(writes, 1);
    assert.equal((await worker.fetch(request('POST', payload), { ...env, OUTILS: { put: async () => { throw Error('panne'); } } })).status, 503);
    let release;
    const response = worker.fetch(request('POST', payload), { ...env, OUTILS: { put: () => new Promise(resolve => { release = resolve; }) } });
    let finished = false;
    response.then(() => { finished = true; });
    while (!release) await new Promise(resolve => setImmediate(resolve));
    assert.equal(finished, false);
    release({ key: 'saved' });
    assert.equal((await response).status, 201);
  } finally { globalThis.fetch = previous; }
});
