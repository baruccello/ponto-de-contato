import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
import { mainAuthor, shortName } from '@/components/ui';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const term = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 80);
  if (term.length < 2) return NextResponse.json([]);
  const like = '%' + term.replace(/[%_\\]/g, m => '\\' + m) + '%';
  const rows = await q(
    `select a.slug, a.title, a.authors, t.name as theme from app_article a join app_theme t on t.slug = a.theme
     where a.status = 'publicado' and (a.published_at is null or a.published_at <= now())
       and (unaccent_lite(a.title) ilike unaccent_lite($1) or unaccent_lite(t.name) ilike unaccent_lite($1) or unaccent_lite(regexp_replace(a.body_html, '<[^>]+>', ' ', 'g')) ilike unaccent_lite($1))
     order by a.published_at desc nulls last limit 20`, [like]);
  return NextResponse.json(rows.map(({ authors, ...r }: any) => {
    const main = authors?.length ? mainAuthor(authors) : null;
    return { ...r, by: main ? shortName(main.name) : '', photo: main?.photo || '' };
  }));
}
