import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Icon } from '@/components/ui';
import { ListenPage } from '@/components/Player';
import { getThemes, listAudio } from '@/lib/content';
import { getT } from '@/lib/texts';
import { toTrack } from '@/lib/track';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Ouvir',
  description: 'Artigos do Ponto de Contato narrados, para ouvir onde você estiver.',
  alternates: { canonical: '/ouvir', types: { 'application/rss+xml': '/podcast.xml' } }
};

export default async function Listen() {
  const [themes, T, items] = await Promise.all([getThemes(), getT(), listAudio()]);
  const th = Object.fromEntries(themes.map(t => [t.slug, t]));
  const tracks = items.map(a => toTrack(a, th[a.theme]?.name || '', a.color || th[a.theme]?.color || '#111111'));
  return (
    <SitePage>
      <div className="shell"><Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link><h1 className="ep-title">Ouvir</h1></div>
      {tracks.length ? (
        <>
          <ListenPage tracks={tracks} />
          <p className="shell ep-feed">Para acompanhar em um aplicativo de podcast, use o <a href="/podcast.xml">endereço do feed</a>.</p>
        </>
      ) : <p className="shell" style={{ paddingBottom: 96 }}>As narrações ainda estão sendo preparadas.</p>}
    </SitePage>
  );
}
