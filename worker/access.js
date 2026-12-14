// Validation Access sans dépendance d’exécution : WebCrypto / RS256 uniquement.
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
export function accessSettings(env) {
  const domain = typeof env.ACCESS_TEAM_DOMAIN === 'string' ? env.ACCESS_TEAM_DOMAIN.trim() : '';
  const issuer = domain.startsWith('https://') ? domain : 'https://' + domain;
  if (!/^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.cloudflareaccess\.com$/.test(issuer)
      || typeof env.ACCESS_AUD !== 'string' || !env.ACCESS_AUD.trim()) return null;
  return { issuer, audience: env.ACCESS_AUD.trim() };
}
function decode(part) {
  if (!part || !/^[A-Za-z0-9_-]+$/.test(part)) throw Error('JWT invalide');
  return Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - part.length % 4) % 4)), c => c.charCodeAt(0));
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export function createAccessIdentity(fetchKeys = fetch, now = () => Date.now()) {
  const caches = new Map();
  async function keys(issuer, kid) {
    let cache = caches.get(issuer);
    if (cache?.pending) cache = await cache.pending;
    const time = now();
    if (!cache || time >= cache.expires || (!cache.keys.some(key => key.kid === kid) && time - cache.loaded >= 30000)) {
      // Une seule requête en vol par émetteur ; rafraîchissement pour rotation de clé.
      if (!cache?.pending) {
        const previous = cache;
        cache = { ...previous, pending: (async () => {
          const response = await fetchKeys(issuer + '/cdn-cgi/access/certs', {
            signal: AbortSignal.timeout(5000), redirect: 'manual'
          });
          if (!response.ok) throw Error('JWKS indisponible');
          const body = await response.text();
          if (body.length > 131072) throw Error('JWKS trop volumineux');
          const jwks = JSON.parse(body);
          if (!Array.isArray(jwks.keys) || jwks.keys.length > 32) throw Error('JWKS invalide');
          const loaded = now();
          const fresh = { keys: jwks.keys, loaded, expires: loaded + 300000 };
          caches.set(issuer, fresh);
          return fresh;
        })() };
        caches.set(issuer, cache);
      }
      try { cache = await cache.pending; } catch (error) { caches.delete(issuer); throw error; }
    } else if (cache.pending) cache = await cache.pending;
    return cache.keys;
  }
  return async function accessIdentity(request, env) {
    const settings = accessSettings(env);
    if (!settings) return null;
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token || token.length > 32768) return null;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const header = JSON.parse(decoder.decode(decode(parts[0])));
      if (!object(header) || header.alg !== 'RS256' || typeof header.kid !== 'string'
          || !header.kid || header.kid.length > 256 || header.crit !== undefined || header.b64 !== undefined) return null;
      const candidates = (await keys(settings.issuer, header.kid)).filter(key => key.kid === header.kid
        && key.kty === 'RSA' && (!key.alg || key.alg === 'RS256') && (!key.use || key.use === 'sig'));
      if (candidates.length !== 1) return null;
      const key = await crypto.subtle.importKey('jwk', candidates[0], { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decode(parts[2]), encoder.encode(parts[0] + '.' + parts[1]))) return null;
      const claims = JSON.parse(decoder.decode(decode(parts[1])));
      const seconds = now() / 1000;
      if (!object(claims) || claims.iss !== settings.issuer || !Number.isSafeInteger(claims.exp) || claims.exp <= seconds
          || (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > seconds))
          || typeof claims.sub !== 'string' || !claims.sub
          || typeof claims.email !== 'string' || claims.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claims.email)) return null;
      const audiences = typeof claims.aud === 'string' ? [claims.aud] : claims.aud;
      if (!Array.isArray(audiences) || !audiences.every(value => typeof value === 'string') || !audiences.includes(settings.audience)) return null;
      return { email: claims.email };
    } catch { return null; }
  };
}
export const accessIdentity = createAccessIdentity();
export async function editionAccess(request, env, verify = accessIdentity) {
  if (!accessSettings(env)) return { response: Response.json({ message: 'Cloudflare Access doit être configuré.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }) };
  const identity = await verify(request, env);
  return identity ? { identity } : { response: Response.json({ message: 'Authentification Access requise ou invalide.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } }) };
}
