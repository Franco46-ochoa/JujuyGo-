import pg from 'pg';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Carga .env del backend para que DATABASE_URL_TEST esté disponible sin
// depender del orden de imports en cada test.
const envPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}

// Guard de base descartable (B-01): los tests con DB solo pueden apuntar a
// una base del pool local con marca `descartable.marca`. Ante cualquier otra
// URL lanza un error: la suite con DB falla con el motivo, no se saltea.
export function urlDescartable(url = process.env.DATABASE_URL_TEST) {
  if (!url) {
    throw new Error('DATABASE_URL_TEST no está definida: se necesita una base del pool descartable.');
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`DATABASE_URL_TEST no es una URL válida: ${url}`);
  }
  const host = parsed.hostname;
  const user = decodeURIComponent(parsed.username);
  const db = parsed.pathname.replace(/^\//, '');

  if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
    throw new Error(`urlDescartable: host no permitido (${host}); solo bases locales del pool.`);
  }
  if (user !== 'jujuygo_wt') {
    throw new Error(`urlDescartable: usuario no permitido (${user}); se espera jujuygo_wt.`);
  }
  if (!/^jujuygo_test_wt_\d{2}$/.test(db)) {
    throw new Error(`urlDescartable: base no permitida (${db}); se espera jujuygo_test_wt_NN.`);
  }
  return url;
}

// Valida la marca del pool: SELECT ok FROM descartable.marca → true.
// El schema lo crea el administrador del pool; si falta, la base no es
// descartable y la suite con DB debe fallar.
export async function assertDescartable(clientOrPool) {
  const { rows } = await clientOrPool.query('SELECT ok FROM descartable.marca');
  if (!rows.length || rows[0].ok !== true) {
    throw new Error('La base no tiene marca descartable.marca=true: no es una base del pool.');
  }
}

export function crearPoolDescartable() {
  const url = urlDescartable();
  const pool = new pg.Pool({ connectionString: url });
  return pool;
}

// Helper completo: valida URL + marca y devuelve el pool listo.
export async function poolDescartable() {
  const pool = crearPoolDescartable();
  try {
    await assertDescartable(pool);
  } catch (err) {
    await pool.end().catch(() => {});
    throw err;
  }
  return pool;
}
