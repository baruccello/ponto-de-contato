import crypto from 'node:crypto';
import { q, one, pool } from './db';
import { HttpError, type SessionUser } from './session';
import { sanitizeBody, sanitizeInline, slugify } from './html';
import { hexOk } from './colors';
import { isCut, type Media } from './media';

export const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const TZ = 'America/Bahia';
export const todayBA = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
export const isoDate = (d: Date | null) => d ? new Date(d).toLocaleDateString('en-CA', { timeZone: TZ }) : '';

/** Hoje vale "agora"; dia passado ou futuro vale meio-dia no horário da Bahia. */
export function stampFor(date: string | undefined, prev: Date | null): Date {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return prev || new Date();
  if (date === todayBA()) return prev && isoDate(prev) === date ? prev : new Date();
  return new Date(`${date}T12:00:00-03:00`);
}

export type ListItem = { id: string; slug: string; theme: string; title: string; synopsis: string; image: string; type: string; authors: any[]; status: string; prev: string; date: string; home: boolean };

export async function listForAdmin(user: SessionUser): Promise<ListItem[]> {
  const rows = await q(`select id, slug, theme, title, synopsis, cover_url, type, authors, status, coalesce(prev_status, status) as prev, published_at, created_at from app_article
    ${user.role === 'dono' ? '' : "where status <> 'removido'"} order by coalesce(published_at, created_at) desc`);
  const home = await one<{ id: string }>(`select id from app_article where status='publicado' and (published_at is null or published_at <= now()) order by published_at desc nulls last limit 1`);
  return rows.map(r => ({ id: r.id, slug: r.slug, theme: r.theme, title: r.title, synopsis: r.synopsis, image: r.cover_url, type: r.type, authors: r.authors || [], status: r.status, prev: r.prev, date: isoDate(r.published_at || r.created_at), home: home?.id === r.id }));
}

export async function getFull(id: string) {
  const r = await one('select * from app_article where id=$1', [id]);
  if (!r) throw new HttpError(404, 'Artigo não encontrado.');
  const vs = await q('select snapshot, reason, created_at from app_article_version where article_id=$1 order by id desc limit 10', [id]);
  const [x, y] = String(r.cover_focus || '50% 45%').split(' ').map(v => parseInt(v) || 50);
  const media = (await one<{ value: Media }>('select value from app_setting where key=$1', ['media:' + id]))?.value || {};
  return {
    openingNote: media.openingNote || '', noteAuthor: media.noteAuthor || '', cut: media.cut || '', audio: media.audio || '', audioDur: media.dur || 0, audioSize: media.size || 0,
    id: r.id, title: r.title, synopsis: r.synopsis, theme: r.theme, type: r.type, cover: r.cover_url, focus: [x, y], color: r.color, palette: r.palette || [],
    authors: r.authors || [], date: r.published_at ? isoDate(r.published_at) : '', access: r.access, gate: r.gate, html: r.body_html, notes: r.notes || {}, refs: r.refs || [],
    status: r.status, bg: (await one<{ value: any }>('select value from app_setting where key=$1', ['bg:' + id]))?.value?.url || '', versions: vs.map(v => v.snapshot)
  };
}

const AUTH_ROLES = ['autor', 'original', 'tradutor'];
const clean = (s: any, n: number) => String(s ?? '').trim().slice(0, n);
const safeUrl = (u: any) => { const s = String(u || '').trim(); return /^(https:\/\/|\/)/.test(s) ? s.slice(0, 1000) : ''; };

export async function saveArticle(user: SessionUser, id: string | null, b: any) {
  const status: 'rascunho' | 'publicado' = b.status === 'publicado' ? 'publicado' : 'rascunho';
  const theme = await one('select slug from app_theme where slug=$1', [String(b.theme || '')]);
  if (!theme) throw new HttpError(400, 'Escolha um tema.');
  const types = (await q<{ name: string }>('select name from app_type')).map(t => t.name);
  const type = types.includes(b.type) || b.type === 'Episódio' ? b.type : 'Artigo';
  const html = sanitizeBody(String(b.html || ''));
  const notes: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.notes || {})) if (/^[\w-]{1,40}$/.test(k)) notes[k] = sanitizeInline(String(v));
  const refs = (Array.isArray(b.refs) ? b.refs : []).slice(0, 60).map((r: any) => sanitizeInline(String(r))).filter((r: string) => r.replace(/<[^>]+>/g, '').trim());
  const authors = (Array.isArray(b.authors) ? b.authors : []).slice(0, 8).map((p: any) => ({
    name: clean(p.name, 120), role: AUTH_ROLES.includes(p.role) ? p.role : 'autor', bio: clean(p.bio, 400), photo: safeUrl(p.photo), credit: clean(p.credit, 160), ...(p.member ? { member: clean(p.member, 60) } : {})
  })).filter((p: any) => p.name);
  const color = hexOk(b.color) ? String(b.color).toLowerCase() : '';
  const palette = (Array.isArray(b.palette) ? b.palette : []).filter(hexOk).slice(0, 6);
  const f = Array.isArray(b.focus) ? b.focus.map((v: any) => Math.max(0, Math.min(100, Math.round(+v || 50)))) : [50, 45];
  const title = clean(b.title, 200), synopsis = clean(b.synopsis, 180), cover = safeUrl(b.cover);
  const gate = ['auto', 'sempre', 'nunca'].includes(b.gate) ? b.gate : 'auto';

  if (status === 'publicado') {
    const miss: string[] = [];
    if (!title) miss.push('título'); if (!cover) miss.push('capa'); if (!authors.length) miss.push('autoria'); if (!color) miss.push('cor');
    if (miss.length) throw new HttpError(400, 'Falta para publicar: ' + miss.join(', ') + '.');
  }

  const cx = pool();
  const c = await cx.connect();
  try {
    await c.query('begin');
    let prev: any = null;
    if (id) {
      prev = (await c.query('select * from app_article where id=$1 for update', [id])).rows[0];
      if (!prev) throw new HttpError(404, 'Artigo não encontrado.');
      if (prev.status === 'removido') throw new HttpError(409, 'Este artigo está removido. Peça ao dono para restaurá-lo.');
    }
    let slug = prev?.slug as string | undefined;
    // o rascunho é salvo enquanto se escreve: o endereço acompanha o título até a primeira publicação
    if (!slug || prev.status === 'rascunho') {
      const base = slugify(title || 'sem-titulo');
      slug = base; let n = 2;
      while ((await c.query('select 1 from app_article where slug=$1 and ($2::uuid is null or id<>$2::uuid)', [slug, id])).rowCount) slug = `${base}-${n++}`;
    }
    const finalStatus = prev?.status === 'publicado' && status === 'rascunho' ? 'publicado' : status; // salvar um publicado não o tira do ar
    const pub = finalStatus === 'publicado' ? stampFor(b.date, prev?.published_at || null) : (b.date ? stampFor(b.date, prev?.published_at || null) : prev?.published_at || null);
    const vals = [slug, theme.slug, type, title, synopsis, html, JSON.stringify(notes), JSON.stringify(refs), cover, `${f[0]}% ${f[1]}%`, color, JSON.stringify(palette), JSON.stringify(authors), gate, finalStatus, pub];
    let rid = id;
    if (id) {
      await c.query(`update app_article set slug=$1, theme=$2, type=$3, title=$4, synopsis=$5, body_html=$6, notes=$7::jsonb, refs=$8::jsonb, cover_url=$9, cover_focus=$10, color=$11, palette=$12::jsonb, authors=$13::jsonb, gate=$14, status=$15, published_at=$16, updated_at=now() where id=$17`, [...vals, id]);
    } else {
      rid = (await c.query(`insert into app_article (slug, theme, type, title, synopsis, body_html, notes, refs, cover_url, cover_focus, color, palette, authors, gate, status, published_at, created_by) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12::jsonb,$13::jsonb,$14,$15,$16,$17) returning id`, [...vals, user.id])).rows[0].id;
    }
    // histórico: o que o editor mandou (até 10), mais o instante deste salvamento
    const vs = (Array.isArray(b.versions) ? b.versions : []).slice(0, 9).map((v: any) => ({
      t: clean(v.t, 10), reason: clean(v.reason, 60), openingNote: clean(v.openingNote, 320), noteAuthor: clean(v.noteAuthor, 120), title: clean(v.title, 200), synopsis: clean(v.synopsis, 180), html: sanitizeBody(String(v.html || '')), color: hexOk(v.color) ? v.color : '',
      notes: Object.fromEntries(Object.entries(v.notes || {}).map(([k, x]) => [k, sanitizeInline(String(x))])), refs: (Array.isArray(v.refs) ? v.refs : []).map((r: any) => sanitizeInline(String(r)))
    }));
    const now = new Date().toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
    const head = { t: now, reason: finalStatus === 'publicado' && status === 'publicado' ? 'Publicado' : 'Salvo', openingNote: clean(b.openingNote, 320), noteAuthor: clean(b.noteAuthor, 120), title, synopsis, html, color, notes, refs };
    await c.query('delete from app_article_version where article_id=$1', [rid]);
    for (const v of [head, ...vs].reverse()) await c.query('insert into app_article_version (article_id, snapshot, reason) values ($1,$2::jsonb,$3)', [rid, JSON.stringify(v), v.reason]);
    await c.query(`insert into app_setting (key,value) values ($1,$2::jsonb) on conflict (key) do update set value=excluded.value, updated_at=now()`, ['bg:' + rid, JSON.stringify({ url: safeUrl(b.bg) })]);
    const count = (v: any, max: number) => Math.max(0, Math.min(max, Math.round(+v || 0)));
    const audio = safeUrl(b.audio);
    const media: Media = { openingNote: clean(b.openingNote, 320), noteAuthor: clean(b.noteAuthor, 120), ...(isCut(b.cut) ? { cut: b.cut } : {}), ...(audio ? { audio, dur: count(b.audioDur, 36000), size: count(b.audioSize, 500_000_000) } : {}) };
    await c.query(`insert into app_setting (key,value) values ($1,$2::jsonb) on conflict (key) do update set value=excluded.value, updated_at=now()`, ['media:' + rid, JSON.stringify(media)]);
    await c.query('commit');
    return { id: rid!, slug, status: finalStatus };
  } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
}
