import initSqlJs, { type SqlJsStatic } from 'sql.js';
import type { RawSt3Score } from '../types/arcaea';

let sqlPromise: Promise<SqlJsStatic> | null = null;

function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    const baseUrl = import.meta.env.BASE_URL || './';
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    sqlPromise = initSqlJs({
      locateFile: (file: string) =>
        `${normalizedBase}${file.endsWith('.wasm') ? file : 'sql-wasm-browser.wasm'}`,
    });
  }
  return sqlPromise!;
}

/**
 * Parses an Arcaea local `st3` SQLite database entirely in the browser.
 * Read-only: never modifies the uploaded file.
 */
export async function parseSt3Buffer(buffer: ArrayBuffer): Promise<RawSt3Score[]> {
  const SQL = await getSqlJs();
  const db = new SQL.Database(new Uint8Array(buffer));

  try {
    // Verify the `scores` table exists so we fail fast on non-st3 files.
    const tableCheck = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='scores'"
    );
    if (!tableCheck.length || !tableCheck[0].values.length) {
      throw new Error('INVALID_ST3_SCHEMA');
    }

    // Read `cleartypes` if present (optional join).
    const clearTypeMap = new Map<string, number>();
    const clearTableCheck = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='cleartypes'"
    );
    if (clearTableCheck.length && clearTableCheck[0].values.length) {
      const ctRes = db.exec(
        'SELECT songId, songDifficulty, clearType FROM cleartypes'
      );
      if (ctRes.length) {
        for (const row of ctRes[0].values) {
          const songId = String(row[0] ?? '');
          const diff = Number(row[1] ?? 0);
          const ct = Number(row[2] ?? 0);
          clearTypeMap.set(`${songId}:${diff}`, ct);
        }
      }
    }

    const res = db.exec(`
      SELECT
        songId,
        songDifficulty,
        score,
        shinyPerfectCount,
        perfectCount,
        nearCount,
        missCount,
        date
      FROM scores
    `);

    if (!res.length) {
      return [];
    }

    const scores: RawSt3Score[] = [];
    for (const row of res[0].values) {
      const songId = String(row[0] ?? '');
      const songDifficulty = Number(row[1] ?? 0);
      if (!songId) continue;

      scores.push({
        songId,
        songDifficulty,
        score: Number(row[2] ?? 0),
        shinyPerfectCount: Number(row[3] ?? 0),
        perfectCount: Number(row[4] ?? 0),
        nearCount: Number(row[5] ?? 0),
        missCount: Number(row[6] ?? 0),
        date: Number(row[7] ?? 0),
        clearType: clearTypeMap.get(`${songId}:${songDifficulty}`) ?? null,
      });
    }

    return scores;
  } finally {
    db.close();
  }
}
