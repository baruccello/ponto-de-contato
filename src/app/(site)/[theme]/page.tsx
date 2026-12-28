import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Card, Entry, Icon } from '@/components/ui';
import { RailFx } from '@/components/Effects';
import { getThemes, listPublished } from '@/lib/content';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ theme: string }> }): Promise<Metadata> {
  const { theme } = await params;
  const [themes, T] = await Promise.all([getThemes(), getT()]);
  const t = themes.find(x => x.slug === theme);
  const description = t ? (T('th-' + t.slug) || undefined) : undefined;
  return t ? { title: t.name, description, alternates: { canonical: `/${t.slug}` }, openGraph: { title: `${t.name} · Ponto de Contato`, description, type: 'website', locale: 'pt_BR' } } : {};
}

export default async function ThemePage({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  const [themes, T] = await Promise.all([getThemes(), getT()]);
  const t = themes.find(x => x.slug === theme);
  if (!t) notFound();
  const items = await listPublished(theme);
  const desc = T('th-' + theme);
  return (
    <SitePage>
      <section id="view-theme" className="theme" aria-labelledby="theme-title" style={{ ['--c' as any]: `var(--${t.slug})` }}>
        <div className="shell">
          <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
          <div className="theme-head">
            <h1 id="theme-title" tabIndex={-1}>{t.name}</h1>
            <p id="theme-desc" hidden={!desc}>{desc}</p>
            <div className="arrows">
              <button type="button" id="prev" aria-label="Artigos anteriores"><Icon name="left" /></button>
              <button type="button" id="next" aria-label="Próximos artigos"><Icon name="right" /></button>
            </div>
          </div>
        </div>
        <div className="rail" id="rail" data-lenis-prevent-horizontal>{items.map(a => <Card key={a.id} a={a} pill={a.type} T={T} />)}</div>
        <div className="shell">
          {items.length ? (
            <div className="theme-actions">
              <button type="button" className="solid" id="toggle-all" aria-expanded="false" aria-controls="index"><span>{T('tog1')}</span><Icon name="down" /></button>
            </div>
          ) : <p style={{ margin: '32px 0' }}>Ainda não há artigos neste tema.</p>}
          <ul className="index" id="index" hidden>{items.map(a => <Entry key={a.id} a={a} T={T} />)}</ul>
          <Link className="back theme-end" href="/"><Icon name="left" />{T('t-back')}</Link>
        </div>
      </section>
      {items.length ? <RailFx tog0={T('tog0')} tog1={T('tog1')} /> : null}
    </SitePage>
  );
}
