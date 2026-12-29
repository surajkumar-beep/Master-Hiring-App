import { readdir, readFile } from 'node:fs/promises';
import { pool } from '../config/db.js';

const folder = new URL('../../db/migration/', import.meta.url);
const versionOf = (name) => Number(name.match(/^V(\d+)__/)[1]);

export async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      file_name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);

    const { rows } = await client.query('SELECT file_name FROM schema_migrations');
    const done = new Set(rows.map((r) => r.file_name));
    const files = (await readdir(folder))
      .filter((f) => /^V\d+__.+\.sql$/.test(f))
      .sort((a, b) => versionOf(a) - versionOf(b));

    for (const file of files) {
      if (done.has(file)) continue;
      const sql = await readFile(new URL(file, folder), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (file_name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`Applied ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`${file} failed: ${error.message}`);
      }
    }
  } finally {
    client.release();
  }
}
