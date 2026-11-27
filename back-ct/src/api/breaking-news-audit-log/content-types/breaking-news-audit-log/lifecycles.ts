/**
 * Bloque toute modification/suppression via l'API document (append-only).
 * Le Content Manager admin reste disponible pour consultation / debug.
 */
export default {
  async beforeUpdate() {
    throw new Error('breaking-news-audit-log: append-only — update interdit');
  },
  async beforeDelete() {
    throw new Error('breaking-news-audit-log: append-only — delete interdit');
  },
};
