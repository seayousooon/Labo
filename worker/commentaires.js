export class CommentError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function cutoffDate(now = new Date()) {
  const cutoff = new Date(now);
  const day = cutoff.getUTCDate();
  cutoff.setUTCDate(1);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() + 1, 0);
  cutoff.setUTCDate(Math.min(day, cutoff.getUTCDate()));
  return cutoff.toISOString();
}
const columns = 'id, outil_id, texte, auteur, cree_le';
const output = row => ({ id: row.id, outilId: row.outil_id, texte: row.texte, date: row.cree_le });
function checkDb(db) {
  if (!db) throw new CommentError(503, 'La base de commentaires est indisponible.');
}
function decodeCursor(value) {
  if (!value) return null;
  try {
    if (value.length > 1024) throw Error();
    const parsed = JSON.parse(atob(value));
    if (!Array.isArray(parsed) || parsed.length !== 2 || !validId(parsed[1])
        || typeof parsed[0] !== 'string' || new Date(parsed[0]).toISOString() !== parsed[0]) throw Error();
    return parsed;
  } catch { throw new CommentError(400, 'Curseur de commentaires invalide.'); }
}
export const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
export async function listComments(db, outilId, cursor, now = new Date()) {
  checkDb(db);
  const after = decodeCursor(cursor);
  const cutoff = cutoffDate(now);
  const statement = after
    ? db.prepare('SELECT ' + columns + ' FROM commentaires WHERE outil_id = ? AND cree_le >= ? AND (cree_le < ? OR (cree_le = ? AND id < ?)) ORDER BY cree_le DESC, id DESC LIMIT ?')
      .bind(outilId, cutoff, after[0], after[0], after[1], 21)
    : db.prepare('SELECT ' + columns + ' FROM commentaires WHERE outil_id = ? AND cree_le >= ? ORDER BY cree_le DESC, id DESC LIMIT ?')
      .bind(outilId, cutoff, 21);
  const result = await statement.all();
  if (!result.success) throw new CommentError(503, 'Lecture des commentaires indisponible.');
  const rows = result.results.slice(0, 20);
  const last = rows.at(-1);
  return { items: rows.map(output), next: result.results.length > 20 ? btoa(JSON.stringify([last.cree_le, last.id])) : null };
}
export async function addComment(db, outilId, payload, auteur, now = new Date()) {
  checkDb(db);
  const texte = typeof payload?.texte === 'string' ? payload.texte.trim() : '';
  if (!validId(payload?.id) || !texte || texte.length > 2000) throw new CommentError(400, 'Commentaire invalide (1 à 2 000 caractères).');
  const row = { id: payload.id, outil_id: outilId, texte, auteur: auteur || null, cree_le: now.toISOString() };
  // INSERT + relecture atomiques : un nouvel essai avec le même UUID ne crée pas de doublon.
  const results = await db.batch([
    db.prepare('INSERT INTO commentaires (id, outil_id, texte, auteur, cree_le) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(row.id, row.outil_id, row.texte, row.auteur, row.cree_le),
    db.prepare('SELECT ' + columns + ' FROM commentaires WHERE id = ?').bind(row.id)
  ]);
  if (results.some(result => !result.success)) throw new CommentError(503, 'Enregistrement du commentaire indisponible.');
  const saved = results[1].results[0];
  if (!saved || saved.outil_id !== outilId || saved.texte !== texte || saved.auteur !== row.auteur)
    throw new CommentError(409, 'Ce commentaire a déjà été enregistré avec un autre contenu.');
  return { comment: output(saved), created: results[0].meta.changes === 1 };
}
export async function purgeComments(db, now = new Date()) {
  checkDb(db);
  const result = await db.prepare('DELETE FROM commentaires WHERE cree_le < ?').bind(cutoffDate(now)).run();
  if (!result.success) throw new Error('Purge D1 indisponible.');
  return result.meta.changes;
}
