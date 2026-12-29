import { listAudio, getContact } from '@/lib/content';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';

const esc = (s: string) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c] as string));

/** Feed de podcast: é o endereço que se cadastra no Spotify, no Apple Podcasts e nos aplicativos. */
export async function GET() {
  const base = (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
  const abs = (u: string) => (/^https?:\/\//.test(u) ? u : base + u);
  const [items, T, contact] = await Promise.all([listAudio(), getT(), getContact()]);
  const mail = contact.replace(/^mailto:/, '');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel>
<title>Ponto de Contato</title>
<link>${esc(base)}/ouvir</link>
<language>pt-BR</language>
<description>${esc(T('f-tag') || 'Artigos do Ponto de Contato narrados.')}</description>
<itunes:author>Ponto de Contato</itunes:author>
<itunes:image href="${esc(base)}/brand/podcast.jpg"/>
<itunes:category text="Society &amp; Culture"/>
<itunes:explicit>false</itunes:explicit>
${mail ? `<itunes:owner><itunes:name>Ponto de Contato</itunes:name><itunes:email>${esc(mail)}</itunes:email></itunes:owner>` : ''}
${items.map(a => `<item>
<title>${esc(a.title)}</title>
<link>${esc(base)}/artigo/${esc(a.slug)}</link>
<guid isPermaLink="false">${esc(a.id)}</guid>
<description>${esc(a.synopsis || a.title)}</description>
${a.publishedAt ? `<pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>` : ''}
<enclosure url="${esc(abs(a.audio))}" length="${a.audioSize || 0}" type="${/\.(m4a|mp4|aac)($|\?)/i.test(a.audio) ? 'audio/mp4' : 'audio/mpeg'}"/>
${a.audioDur ? `<itunes:duration>${a.audioDur}</itunes:duration>` : ''}
</item>`).join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
