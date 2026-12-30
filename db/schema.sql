-- Tabelas do Ponto de Contato. Pode ser executado quantas vezes quiser.
-- (As tabelas do login são criadas pelo Better Auth em scripts/migrate.mjs.)

create table if not exists app_theme (
  slug text primary key,
  name text not null,
  color text not null,
  position int not null default 0
);

create table if not exists app_type (
  name text primary key,
  position int not null default 0
);

create table if not exists app_article (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  theme text not null references app_theme(slug),
  type text not null default 'Artigo',
  title text not null default '',
  synopsis text not null default '',
  body_html text not null default '',
  notes jsonb not null default '{}'::jsonb,
  refs jsonb not null default '[]'::jsonb,
  cover_url text not null default '',
  cover_focus text not null default '50% 45%',
  color text not null default '',
  palette jsonb not null default '[]'::jsonb,
  authors jsonb not null default '[]'::jsonb,
  access text not null default 'publico',
  gate text not null default 'auto' check (gate in ('auto','sempre','nunca')),
  status text not null default 'rascunho' check (status in ('rascunho','publicado','removido')),
  prev_status text,
  published_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists app_article_status_idx on app_article (status, published_at desc);
create index if not exists app_article_theme_idx on app_article (theme);

create table if not exists app_article_version (
  id bigserial primary key,
  article_id uuid not null references app_article(id) on delete cascade,
  snapshot jsonb not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists app_article_version_idx on app_article_version (article_id, id desc);

create table if not exists app_setting (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists app_subscriber (
  id bigserial primary key,
  email text not null,
  email_key text not null unique,
  whatsapp text,
  theme text,
  article text,
  origin text,
  consent_text text not null,
  consent_at timestamptz not null default now(),
  ip_hash text,
  sheet_synced boolean not null default false
);

create table if not exists app_invite (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('desenvolvedor','editor','dono')),
  token_hash text not null unique,
  invited_by text,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists app_rate (
  key text primary key,
  count int not null default 0,
  window_start timestamptz not null default now()
);

-- Busca sem acento (a extensão unaccent não é necessária)
create or replace function unaccent_lite(t text) returns text language sql immutable as
$$ select translate(lower(t), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn') $$;

-- Calculado ao gravar o texto, inclusive para artigos anteriores à migração.
alter table app_article add column if not exists reading_minutes integer generated always as (
  greatest(1, round(cardinality(regexp_split_to_array(
    trim(regexp_replace(regexp_replace(regexp_replace(body_html, '<figure.*?</figure>', ' ', 'gi'), '<[^>]+>', ' ', 'g'), '[[:space:]]+', ' ', 'g')),
    ' '
  )) / 200.0)::integer)
) stored;

-- Preserva a busca por trechos, inclusive com acentos e dentro de uma palavra.
alter table app_article add column if not exists search_body text generated always as (
  unaccent_lite(regexp_replace(body_html, '<[^>]+>', ' ', 'g'))
) stored;

-- Aproveita pg_trgm quando o banco já fornece a extensão.
do $$
begin
  if exists (select 1 from pg_extension where extname='pg_trgm') then
    create index if not exists app_article_search_body_trgm on app_article using gin
      (search_body gin_trgm_ops) where status='publicado';
  end if;
end $$;
