import './load-env.mjs';
// Cria/atualiza as tabelas do login (Better Auth) e as do site. Pode rodar várias vezes.
import pg from 'pg';
import fs from 'node:fs';
import { getMigrations } from 'better-auth/db/migration';
import { buildAuthOptions } from '../src/lib/auth-options.mjs';

if (!process.env.DATABASE_URL) { console.error('Falta DATABASE_URL (coloque no arquivo .env.local).'); process.exit(1); }
if (!process.env.BETTER_AUTH_SECRET) { console.error('Falta BETTER_AUTH_SECRET (coloque no arquivo .env.local).'); process.exit(1); }

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const { runMigrations, toBeCreated, toBeAdded } = await getMigrations(buildAuthOptions({ database: pool }));
  console.log('Login: tabelas a criar:', toBeCreated.map(t => t.table).join(', ') || 'nenhuma', '| colunas a adicionar:', toBeAdded.map(t => t.table).join(', ') || 'nenhuma');
  await runMigrations();
  await pool.query(fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  console.log('Banco pronto.');
} finally {
  await pool.end();
}
