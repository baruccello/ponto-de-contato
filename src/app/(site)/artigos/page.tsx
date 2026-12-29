import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Entry, Icon } from '@/components/ui';
import { getThemes, getVisibleThemes, listPublished } from '@/lib/content';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';
// os filtros apontam para o mesmo endereço principal, para não gerar páginas repetidas nos buscadores
export const metadata: Metadata = {
  title: 'Todos os artigos',
  description: 'Todos os ensaios, artigos e traduções publicados no Ponto de Contato, do mais recente ao mais antigo.',
  alternates: { canonical: '/artigos' }
};

export default async function AllArticles({ searchParams }: { searchParams: Promise<{ tema?: string | string[] }> }) {
  const { tema } = await searchParams;
  const [themes, visible, T, all] = await Promise.all([getThemes(), getVisibleThemes(), getT(), listPublished()]);
  const current = visible.find(t => t.slug === tema);
  const names = Object.fromEntries(themes.map(t => [t.slug, t.name]));
  const items = current ? all.filter(a => a.theme === current.slug) : all;
  return (
    <SitePage>
      <section className="shell all-page" aria-labelledby="all-title">
        <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
        <h1 id="all-title">Todos os artigos</h1>
        <nav className="filters" aria-label="Filtrar por tema">
          <Link href="/artigos" scroll={false} aria-current={current ? undefined : 'true'}>Todos <span>{all.length}</span></Link>
          {visible.map(t => (
            <Link key={t.slug} href={`/artigos?tema=${t.slug}`} scroll={false} data-category={t.name} aria-current={current?.slug === t.slug ? 'true' : undefined}>{t.name} <span>{all.filter(a => a.theme === t.slug).length}</span></Link>
          ))}
        </nav>
        {items.length
          ? <ul className="index">{items.map(a => <Entry key={a.id} a={a} T={T} pill={names[a.theme]} />)}</ul>
          : <p style={{ margin: '32px 0' }}>Ainda não há artigos publicados.</p>}
      </section>
    </SitePage>
  );
}
