import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { q, one } from './db';
import { CUTS, type Cut, type Media } from './media';

export type Author = { name: string; role: 'autor' | 'original' | 'tradutor'; bio?: string; photo?: string; credit?: string; link?: string; member?: string };
export type Theme = { slug: string; name: string; color: string; position: number };
export type Article = {
  id: string; slug: string; theme: string; type: string; title: string; synopsis: string; bodyHtml: string;
  notes: Record<string, string>; refs: string[]; coverUrl: string; coverFocus: string; color: string; palette: string[];
  authors: Author[]; bgUrl?: string; openingNote?: string; noteAuthor?: string; cut: Cut; audio: string; audioDur: number; audioSize: number; access: string; gate: 'auto' | 'sempre' | 'nunca'; status: string; publishedAt: Date | null; updatedAt: Date; min: number;
};

export type ArticleSummary = Pick<Article, 'id' | 'slug' | 'theme' | 'type' | 'title' | 'synopsis' |
  'coverUrl' | 'coverFocus' | 'color' | 'authors' | 'publishedAt' | 'updatedAt' |
  'min' | 'cut' | 'audio' | 'audioDur' | 'audioSize'>;

function summary(r: any): ArticleSummary {
  const media: Media = r.media || {};
  return {
    id: r.id, slug: r.slug, theme: r.theme, type: r.type, title: r.title, synopsis: r.synopsis,
    coverUrl: r.cover_url, coverFocus: r.cover_focus, color: r.color, authors: r.authors || [],
    publishedAt: r.published_at, updatedAt: r.updated_at, min: r.reading_minutes,
    cut: media.cut || CUTS[Number(r.position || 0) % CUTS.length], audio: media.audio || '',
    audioDur: media.dur || 0, audioSize: media.size || 0
  };
}

function fullArticle(r: any): Article {
  return { ...summary(r), bodyHtml: r.body_html, notes: r.notes || {}, refs: r.refs || [],
    palette: r.palette || [], access: r.access, gate: r.gate, status: r.status, bgUrl: r.background || '',
    openingNote: r.media?.openingNote, noteAuthor: r.media?.noteAuthor };
}

export const getThemes = cache(unstable_cache(async (): Promise<Theme[]> =>
  (await q('select slug,name,color,position from app_theme order by position')).map(r => ({ slug: r.slug, name: r.name, color: r.slug==='filosofia' && r.color?.toLowerCase()==='#777d61' ? '#5c6248' : r.color, position: r.position })), ['public-themes'], { tags: ['public-themes'], revalidate: 300 }));

export const getTypes = cache(async (): Promise<string[]> => { const t = (await q('select name from app_type order by position, name')).map(r => r.name); return t.includes('Episódio') ? t : [...t, 'Episódio']; });

const published = "status='publicado' and (published_at is null or published_at <= now())";
const ordering = "published_at desc nulls last, id desc";
const summaryColumns = `a.id, a.slug, a.title, a.theme, a.type, a.synopsis, a.cover_url, a.cover_focus,
  a.color, a.authors, a.published_at, a.updated_at, a.reading_minutes`;
const mediaJoin = "left join app_setting m on m.key = 'media:' || a.id::text";

// A posição global define o corte de capas antigas sem escolha manual.
// Apenas ids e datas entram na ordenação, mesmo quando há textos extensos.
const positions = `select id, row_number() over (order by published_at asc nulls first, id) - 1 as position
  from app_article where ${published}`;

async function summaries(theme?: string, limit?: number, offset = 0, audioOnly = false) {
  const rows = await q(`select ${summaryColumns}, p.position, m.value as media
    from app_article a join (${positions}) p on p.id=a.id ${mediaJoin}
    where ($1::text is null or theme=$1) ${audioOnly ? "and coalesce(m.value->>'audio','') <> ''" : ''}
    order by ${ordering} limit $2 offset $3`, [theme ?? null, limit ?? null, offset]);
  return rows.map(summary);
}

export const listPublished = cache((theme?: string, limit?: number, offset = 0) => summaries(theme, limit, offset));
export const listAudio = cache((limit?: number) => summaries(undefined, limit, 0, true));
export const hasAudio = cache(async () => !!(await one(`select 1 from app_article a
  join app_setting m on m.key = 'media:' || a.id::text where ${published} and coalesce(m.value->>'audio','') <> '' limit 1`)));

export const getPublishedBySlug = cache(async (slug: string): Promise<Article | null> => {
  const r = await one(`select ${summaryColumns}, a.notes, a.refs, a.body_html, a.palette, a.access, a.status, a.gate,
    m.value as media, bg.value->>'url' as background,
    case when m.value->>'cut' is null then (
      select count(*) from app_article older where ${published}
      and (coalesce(older.published_at, '-infinity'), older.id) < (coalesce(a.published_at, '-infinity'), a.id)
    ) end as position
    from app_article a ${mediaJoin} left join app_setting bg on bg.key = 'bg:' || a.id::text
    where a.slug=$1 and ${published}`, [slug]);
  return r ? fullArticle(r) : null;
});

export async function suggestedArticle(article: Article) {
  // O mais antigo remete ao mais recente. Datas iguais têm desempate estável por id.
  const r = await one(`with ordered as (
    select id, lead(id) over (order by ${ordering}) as next_id from app_article where ${published}
  ), neighbor as (select next_id from ordered where id::text=$1)
  select ${summaryColumns}, a.id=(select next_id from neighbor) as previous
  from app_article a where a.id=coalesce((select next_id from neighbor),
    (select id from app_article where ${published} order by ${ordering} limit 1)) and a.id::text<>$1`, [article.id]);
  return r ? { article: summary(r), previous: !!r.previous } : null;
}

export const publishedCounts = cache(async () => Object.fromEntries(
  (await q(`select theme, count(*)::integer as total from app_article where ${published} group by theme`))
    .map(r => [r.theme, Number(r.total)])) as Record<string, number>);

export const getArticleAny = async (id: string): Promise<Article | null> => {
  const r = await one('select * from app_article where id=$1', [id]);
  return r ? fullArticle(r) : null;
};

export const getSetting = cache(async <T = any>(key: string, fallback: T): Promise<T> => {
  const r = await one<{ value: T }>('select value from app_setting where key=$1', [key]);
  return (r?.value ?? fallback) as T;
});

export type SubscribeCfg = { short: number; long: number; cut: number; waReq: boolean };
export const getSubscribeCfg = async (): Promise<SubscribeCfg> => ({ short: 200, long: 800, cut: 35, waReq: false, ...(await getSetting('subscribe', {})) });
export const getContact = async (): Promise<string> => (await getSetting<{ href: string }>('contact', { href: '' })).href || '';
export const getAbout = async (): Promise<{ team: string }> => ({ team: '', ...(await getSetting('about', {})) });

/** Temas com ao menos um artigo publicado (menu e rodapé). */
export const getVisibleThemes = cache(async (): Promise<Theme[]> => {
  const [themes, rows] = await Promise.all([getThemes(), q(`select distinct theme from app_article where status='publicado' and (published_at is null or published_at <= now())`)]);
  const used = new Set(rows.map((r:any)=>r.theme));
  return themes.filter(t=>used.has(t.slug));
});
