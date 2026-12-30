import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArticleView } from '@/components/ArticleView';
import { currentUser } from '@/lib/session';
import { getSetting, getThemes, type Article } from '@/lib/content';
import { sanitizeBody, sanitizeInline, readMin } from '@/lib/html';
import { hexOk } from '@/lib/colors';
import { isCut } from '@/lib/media';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Visualização', robots: { index: false, follow: false } };

/** Prévia do que está no editor, sem publicar. Só quem está logado vê. */
export default async function Preview() {
  const u = await currentUser();
  if (!u) notFound();
  const b: any = await getSetting('preview:' + u.id, null);
  if (!b) notFound();
  const themes = await getThemes();
  const theme = themes.find(t => t.slug === b.theme) || themes[0];
  const html = sanitizeBody(String(b.html || ''));
  const notes: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.notes || {})) notes[k] = sanitizeInline(String(v));
  const a: Article = {
    id: 'preview', slug: 'previa', theme: theme.slug, type: String(b.type || 'Artigo'), title: String(b.title || 'Sem título').slice(0, 200), synopsis: String(b.synopsis || 'Sinopse do artigo.').slice(0, 180),
    bodyHtml: html, notes, refs: (Array.isArray(b.refs) ? b.refs : []).map((r: any) => sanitizeInline(String(r))), coverUrl: /^(https:\/\/|\/)/.test(b.cover || '') ? b.cover : '',
    coverFocus: Array.isArray(b.focus) ? `${+b.focus[0] || 50}% ${+b.focus[1] || 45}%` : '50% 45%', color: hexOk(b.color) ? b.color : theme.color, palette: [],
    authors: (Array.isArray(b.authors) ? b.authors : []).slice(0, 8), access: 'publico', gate: ['auto', 'sempre', 'nunca'].includes(b.gate) ? b.gate : 'auto', status: 'rascunho',
    publishedAt: new Date(), updatedAt: new Date(), min: readMin(html),
    openingNote: String(b.openingNote || '').slice(0, 320), noteAuthor: String(b.noteAuthor || '').slice(0, 120),
    cut: isCut(b.cut) ? b.cut : 'tl', audio: /^(https:\/\/|\/)/.test(b.audio || '') ? b.audio : '', audioDur: Math.max(0, +b.audioDur || 0), audioSize: 0
  };
  return <ArticleView a={a} preview />;
}
