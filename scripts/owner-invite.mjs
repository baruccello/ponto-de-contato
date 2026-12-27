import './load-env.mjs';
// Gera o link de primeiro acesso do DONO. Você abre o link e cria a sua própria senha no site.
// Uso:  npm run owner:invite -- seu@email.com
import pg from 'pg';
import crypto from 'node:crypto';

const email = (process.argv[2] || '').trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.error('Informe o e-mail do dono. Exemplo: npm run owner:invite -- voce@exemplo.com'); process.exit(1); }
if (!process.env.DATABASE_URL) { console.error('Falta DATABASE_URL (coloque no arquivo .env.local).'); process.exit(1); }
const base = (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const owner = await pool.query(`select 1 from "user" where role = 'dono' limit 1`);
  if (owner.rowCount) { console.error('Já existe um dono cadastrado. Novos acessos são criados por convite, dentro do admin.'); process.exit(1); }
  await pool.query(`delete from app_invite where role = 'dono' and accepted_at is null`);
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await pool.query(`insert into app_invite (email, role, token_hash, expires_at) values ($1,'dono',$2, now() + interval '7 days')`, [email, hash]);
  console.log(`\nLink de primeiro acesso (vale por 7 dias, uso único):\n\n  ${base}/admin/convite/${token}\n\nAbra no navegador e crie sua senha. Não compartilhe este link.\n`);
} finally { await pool.end(); }
