import type { MetadataRoute } from 'next';
import { getThemes, listPublished } from '@/lib/content';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
  const [themes, arts] = await Promise.all([getThemes(), listPublished()]);
  return [
    { url: base + '/' }, { url: base + '/artigos' }, { url: base + '/sobre' }, { url: base + '/privacidade' },
    ...(arts.some(a => a.audio) ? [{ url: base + '/ouvir' }] : []),
    ...themes.map(t => ({ url: `${base}/${t.slug}` })),
    ...arts.map(a => ({ url: `${base}/artigo/${a.slug}`, lastModified: a.updatedAt }))
  ];
}
