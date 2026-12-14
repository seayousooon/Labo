-- Preuve technique d'un choix, sans identité, IP ni informations de navigateur.
CREATE TABLE IF NOT EXISTS consentements (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id) = 36),
  version TEXT NOT NULL CHECK(length(version) BETWEEN 1 AND 32),
  choix TEXT NOT NULL CHECK(json_valid(choix) AND json_type(choix) = 'object'),
  cree_le TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consentements_expiration ON consentements(cree_le);
