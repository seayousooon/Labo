-- Compatible avec le schéma initial observé dans projet-db.
-- Conserve intégralement l'ancienne table, même si elle contient des lignes.
CREATE TABLE IF NOT EXISTS commentaires (id INTEGER PRIMARY KEY AUTOINCREMENT, fiche_id TEXT NOT NULL);
ALTER TABLE commentaires RENAME TO commentaires_legacy;
CREATE TABLE commentaires (
  id TEXT PRIMARY KEY NOT NULL,
  outil_id TEXT NOT NULL,
  texte TEXT NOT NULL CHECK(length(texte) BETWEEN 1 AND 2000),
  auteur TEXT,
  cree_le TEXT NOT NULL
);
CREATE INDEX idx_commentaires_outil_cree ON commentaires(outil_id, cree_le DESC, id DESC);
CREATE INDEX idx_commentaires_expiration ON commentaires(cree_le);
