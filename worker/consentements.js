import configuration from '../consentement-config.json' with { type: 'json' };
export const consentVersion = configuration.version;
export const consentUsages = Object.freeze([...configuration.usages]);
const origins = new Set([
  'https://labo.allonsalaplage.workers.dev',
  'https://seayousooon.github.io',
  'https://labo-outils.allonsalaplage.workers.dev'
]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export class ConsentError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function proofCutoff(now = new Date()) {
  const date = new Date(now), day = date.getUTCDate();
  date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() - 13);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date.toISOString();
}
export function validateConsent(value) {
  if (!plain(value) || Object.keys(value).sort().join(',') !== 'choix,id,version'
    || typeof value.id !== 'string' || !uuid.test(value.id)
    || value.version !== consentVersion || !plain(value.choix)
    || Object.keys(value.choix).length !== consentUsages.length
    || Object.keys(value.choix).some(key => !consentUsages.includes(key))
    || consentUsages.some(key => typeof value.choix[key] !== 'boolean'))
    throw new ConsentError(400, 'Choix incomplet, version invalide ou usage inconnu.');
  return { id: value.id, version: value.version,
    choix: JSON.stringify(Object.fromEntries(consentUsages.map(key => [key, value.choix[key]]))) };
}
export async function saveConsent(db, payload, now = new Date()) {
  const value = validateConsent(payload);
  if (!db) throw new ConsentError(503, 'Le stockage des preuves est indisponible.');
  const date = now.toISOString();
  const results = await db.batch([
    db.prepare('INSERT INTO consentements (id, version, choix, cree_le) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(value.id, value.version, value.choix, date),
    db.prepare('SELECT version, choix, cree_le FROM consentements WHERE id = ?').bind(value.id)
  ]);
  if (results.some(result => !result.success)) throw new ConsentError(503, 'Enregistrement indisponible.');
  const saved = results[1].results[0];
  if (!saved || saved.version !== value.version || saved.choix !== value.choix)
    throw new ConsentError(409, 'Identifiant déjà utilisé pour un autre choix.');
  return { id: value.id, date: saved.cree_le, created: results[0].meta.changes === 1 };
}
async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''))
    throw new ConsentError(415, 'Un document JSON est requis.');
  const reader = request.body?.getReader();
  if (!reader) throw new ConsentError(400, 'Choix manquant.');
  const chunks = []; let size = 0;
  for (;;) {
    const {value, done} = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); throw new ConsentError(413, 'Document trop volumineux.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw new ConsentError(400, 'JSON invalide.'); }
}
export async function consentRoute(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = origins.has(origin);
  const headers = { 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', Vary:'Origin' };
  if (allowed) headers['Access-Control-Allow-Origin'] = origin;
  const json = (body, status) => Response.json(body, { status, headers });
  if (!allowed) return json({ message:'Origine refusée.' }, 403);
  if (request.method === 'OPTIONS') {
    if (request.headers.get('Access-Control-Request-Method') !== 'POST')
      return json({message:'Méthode non autorisée.'}, 405);
    return new Response(null, {status:204, headers:{...headers,
      'Access-Control-Allow-Methods':'POST', 'Access-Control-Allow-Headers':'Content-Type'}});
  }
  if (request.method !== 'POST') return json({ message:'Méthode non autorisée.' }, 405);
  try {
    const result = await saveConsent(env.DB, await readJson(request));
    return json({id:result.id, date:result.date}, result.created ? 201 : 200);
  } catch (error) {
    return json({message:error instanceof ConsentError ? error.message : 'Le stockage des preuves est indisponible.'},
      error instanceof ConsentError ? error.status : 503);
  }
}
export async function purgeConsents(db, now = new Date()) {
  if (!db) throw new Error('Base des preuves indisponible.');
  const result = await db.prepare('DELETE FROM consentements WHERE cree_le < ?').bind(proofCutoff(now)).run();
  if (!result.success) throw new Error('Purge des preuves indisponible.');
  return result.meta.changes;
}
