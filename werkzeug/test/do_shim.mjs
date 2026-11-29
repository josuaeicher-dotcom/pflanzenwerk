// Ersatz für Cloudflare-Durable-Object-SQLite (ctx.storage.sql) in Node-Tests, über node:sqlite.
import { DatabaseSync } from 'node:sqlite';
export function neuesCtx() {
  const db = new DatabaseSync(':memory:');
  const sql = {
    exec(q, ...p) {
      const st = db.prepare(q);
      let rows = [], written = 0;
      if (/^\s*(select|with)\b/i.test(q) || /\breturning\b/i.test(q)) rows = st.all(...p).map(r => ({ ...r }));
      else written = st.run(...p).changes;
      return { toArray: () => rows, one() { if (rows.length !== 1) throw new Error('one(): ' + rows.length + ' Zeilen'); return rows[0]; }, [Symbol.iterator]: () => rows[Symbol.iterator](), rowsRead: rows.length, rowsWritten: written };
    }
  };
  return { storage: { sql }, blockConcurrencyWhile: async f => f(), id: { toString: () => 'alle' }, waitUntil() {} };
}
