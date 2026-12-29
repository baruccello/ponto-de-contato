import { cache } from 'react';
import { q, one } from './db';
import { readMin } from './html';

export type Author = { name: string; role: 'autor' | 'original' | 'tradutor'; bio?: string; photo?: string; credit?: string; link?: string; member?: string };
export type Theme = { slug: string; name: string; color: string; position: number };
export type Article = {
  id: string; slug: string; theme: string; type: string; title: string; synopsis: string; bodyHtml: string;
  notes: Record<string, string>; refs: string[]; coverUrl: string; coverFocus: string; color: string; palette: string[];
  authors: Author[]; bgUrl?: string; access: string; gate: 'auto' | 'sempre' | 'nunca'; status: string; publishedAt: Date | null; updatedAt: Date; min: number;
};

const map = (r: any): Article => ({
  id: r.id, slug: r.slug, theme: r.theme, type: r.type, title: r.title, synopsis: r.synopsis, bodyHtml: r.body_html,
  notes: r.notes || {}, refs: r.refs || [], coverUrl: r.cover_url, coverFocus: r.cover_focus, color: r.color, palette: r.palette || [],
  authors: r.authors || [], access: r.access, gate: r.gate, status: r.status, publishedAt: r.published_at, updatedAt: r.updated_at,
  min: readMin(r.body_html)
});

export const getThemes = cache(async (): Promise<Theme[]> =>
  (await q('select slug,name,color,position from app_theme order by position')).map(r => ({ slug: r.slug, name: r.name, color: r.slug==='filosofia' && r.color?.toLowerCase()==='#777d61' ? '#5c6248' : r.color, position: r.position })));

export const getTypes = cache(async (): Promise<string[]> => (await q('select name from app_type order by position, name')).map(r => r.name));

export const listPublished = cache(async (theme?: string): Promise<Article[]> => {
  const rows = theme
    ? await q(`select * from app_article where status='publicado' and theme=$1 and (published_at is null or published_at <= now()) order by published_at desc nulls last`, [theme])
    : await q(`select * from app_article where status='publicado' and (published_at is null or published_at <= now()) order by published_at desc nulls last`);
  return rows.map(map);
});

export const getPublishedBySlug = cache(async (slug: string): Promise<Article | null> => {
  const r = await one(`select * from app_article where slug=$1 and status='publicado' and (published_at is null or published_at <= now())`, [slug]);
  if (!r) return null;
  const a = map(r);
  a.bgUrl = (await getSetting<{ url: string }>('bg:' + r.id, { url: '' })).url || '';
  return a;
});

export const getArticleAny = async (id: string): Promise<Article | null> => {
  const r = await one('select * from app_article where id=$1', [id]);
  return r ? map(r) : null;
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
