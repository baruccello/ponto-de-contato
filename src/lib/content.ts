import { cache } from 'react';
import { q, one } from './db';
import { readMin } from './html';
import { CUTS, type Cut, type Media } from './media';

export type Author = { name: string; role: 'autor' | 'original' | 'tradutor'; bio?: string; photo?: string; credit?: string; link?: string; member?: string };
export type Theme = { slug: string; name: string; color: string; position: number };
export type Article = {
  id: string; slug: string; theme: string; type: string; title: string; synopsis: string; bodyHtml: string;
  notes: Record<string, string>; refs: string[]; coverUrl: string; coverFocus: string; color: string; palette: string[];
  authors: Author[]; bgUrl?: string; cut: Cut; audio: string; audioDur: number; audioSize: number; access: string; gate: 'auto' | 'sempre' | 'nunca'; status: string; publishedAt: Date | null; updatedAt: Date; min: number;
};

const map = (r: any): Article => ({
  id: r.id, slug: r.slug, theme: r.theme, type: r.type, title: r.title, synopsis: r.synopsis, bodyHtml: r.body_html,
  notes: r.notes || {}, refs: r.refs || [], coverUrl: r.cover_url, coverFocus: r.cover_focus, color: r.color, palette: r.palette || [],
  authors: r.authors || [], access: r.access, gate: r.gate, status: r.status, publishedAt: r.published_at, updatedAt: r.updated_at,
  min: r.body_html != null ? readMin(r.body_html) : Math.max(1, Math.round((r.words || 0) / 200)), cut: 'tl', audio: '', audioDur: 0, audioSize: 0
});

/** Áudio e corte da foto de cada artigo. Ficam em app_setting para não exigir mudança no banco. */
const getMedia = cache(async (): Promise<Map<string, Media>> =>
  new Map((await q(`select key, value from app_setting where key like 'media:%'`)).map((r: any) => [String(r.key).slice(6), r.value as Media])));

export const getThemes = cache(async (): Promise<Theme[]> =>
  (await q('select slug,name,color,position from app_theme order by position')).map(r => ({ slug: r.slug, name: r.name, color: r.slug==='filosofia' && r.color?.toLowerCase()==='#777d61' ? '#5c6248' : r.color, position: r.position })));

export const getTypes = cache(async (): Promise<string[]> => { const t = (await q('select name from app_type order by position, name')).map(r => r.name); return t.includes('Episódio') ? t : [...t, 'Episódio']; });

/** Todos os publicados, do mais novo ao mais antigo, já com áudio e corte. */
const listAll = cache(async (): Promise<Article[]> => {
  const [rows, media] = await Promise.all([
    // lista leve: sem o corpo dos artigos, só a contagem de palavras para o tempo de leitura
    q(`select id, slug, theme, type, title, synopsis, notes, refs, cover_url, cover_focus, color, palette, authors, access, gate, status, published_at, updated_at,
       coalesce(array_length(regexp_split_to_array(trim(regexp_replace(regexp_replace(body_html, '<figure[\\s\\S]*?</figure>', ' ', 'gi'), '<[^>]+>', ' ', 'g')), '\\s+'), 1), 0) as words
       from app_article where status='publicado' and (published_at is null or published_at <= now()) order by published_at desc nulls last`),
    getMedia()
  ]);
  return rows.map((r: any, i: number) => {
    const a = map(r), m = media.get(a.id);
    // sem escolha no admin, os cortes se revezam na ordem de publicação:
    // artigos vizinhos ficam diferentes e um artigo novo não muda o corte dos antigos
    a.cut = m?.cut || CUTS[(rows.length - 1 - i) % CUTS.length];
    a.audio = m?.audio || ''; a.audioDur = m?.dur || 0; a.audioSize = m?.size || 0;
    return a;
  });
});

export const listPublished = cache(async (theme?: string): Promise<Article[]> => {
  const all = await listAll();
  return theme ? all.filter(a => a.theme === theme) : all;
});

/** Artigos com narração, do mais novo ao mais antigo. */
export const listAudio = cache(async (): Promise<Article[]> => (await listAll()).filter(a => a.audio));

export const getPublishedBySlug = cache(async (slug: string): Promise<Article | null> => {
  // consulta direta pelo endereço: só o artigo pedido traz o texto integral
  const [r, media] = await Promise.all([
    one(`select * from app_article where slug=$1 and status='publicado' and (published_at is null or published_at <= now())`, [slug]),
    getMedia()
  ]);
  if (!r) return null;
  const a = map(r), m = media.get(a.id);
  a.cut = m?.cut || 'tl'; a.audio = m?.audio || ''; a.audioDur = m?.dur || 0; a.audioSize = m?.size || 0;
  return { ...a, bgUrl: (await getSetting<{ url: string }>('bg:' + a.id, { url: '' })).url || '' };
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
