import pg from 'pg';

const g = globalThis as unknown as { __pool?: pg.Pool };

export function pool(): pg.Pool {
  if (!g.__pool) {
    if (!process.env.DATABASE_URL) throw new Error('Falta a variável DATABASE_URL.');
    g.__pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  }
  return g.__pool;
}

// Migração do acervo (tempo de leitura e busca) aplicada na primeira consulta
// que encontrar o banco ainda sem as colunas, para a publicação não depender
// de rodar o migrate à mão. É o mesmo DDL de db/schema.sql, idempotente.
let acervoPronto: Promise<void> | null = null;
function migrarAcervo(): Promise<void> {
  acervoPronto ??= (async () => {
    await pool().query(`alter table app_article add column if not exists reading_minutes integer generated always as (
      greatest(1, round(cardinality(regexp_split_to_array(
        trim(regexp_replace(regexp_replace(regexp_replace(body_html, '<figure.*?</figure>', ' ', 'gi'), '<[^>]+>', ' ', 'g'), '[[:space:]]+', ' ', 'g')),
        ' '
      )) / 200.0)::integer)
    ) stored`);
    await pool().query(`alter table app_article add column if not exists search_body text generated always as (
      unaccent_lite(regexp_replace(body_html, '<[^>]+>', ' ', 'g'))
    ) stored`);
  })();
  return acervoPronto;
}

export async function q<T = any>(text: string, params: any[] = []): Promise<T[]> {
  try {
    const r = await pool().query(text, params);
    return r.rows as T[];
  } catch (e: any) {
    if (e?.code !== '42703') throw e; // coluna inexistente: banco ainda sem a migração do acervo
    await migrarAcervo();
    const r = await pool().query(text, params);
    return r.rows as T[];
  }
}

export async function one<T = any>(text: string, params: any[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
