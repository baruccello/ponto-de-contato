import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Entry, Icon } from '@/components/ui';
import { getThemes, publishedCounts, listPublished } from '@/lib/content';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';
// os filtros apontam para o mesmo endereço principal, para não gerar páginas repetidas nos buscadores
export const metadata: Metadata = {
  title: 'Todos os artigos',
  description: 'Todos os ensaios, artigos e traduções publicados no Ponto de Contato, do mais recente ao mais antigo.',
  alternates: { canonical: '/artigos' }
};

export default async function AllArticles({ searchParams }: { searchParams: Promise<{ tema?: string | string[]; pagina?: string }> }) {
  const { tema, pagina } = await searchParams;
  const [themes, counts, T] = await Promise.all([getThemes(), publishedCounts(), getT()]);
  const visible = themes.filter(t => counts[t.slug]);
  const current = visible.find(t => t.slug === tema);
  const names = Object.fromEntries(themes.map(t => [t.slug, t.name]));
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const pages = Math.max(1, Math.ceil((current ? counts[current.slug] : total) / 20));
  const page = Math.min(pages, Math.max(1, Number.parseInt(pagina || '', 10) || 1));
  const items = await listPublished(current?.slug, 20, (page - 1) * 20);
  const href = (n: number) => ({ pathname: '/artigos', query: { ...(current && { tema: current.slug }), pagina: n } });
  return (
    <SitePage>
      <section className="shell all-page" aria-labelledby="all-title">
        <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
        <h1 id="all-title">Todos os artigos</h1>
        <nav className="filters" aria-label="Filtrar por tema">
          <Link href="/artigos" scroll={false} aria-current={current ? undefined : 'true'}>Todos <span>{total}</span></Link>
          {visible.map(t => (
            <Link key={t.slug} href={`/artigos?tema=${t.slug}`} scroll={false} data-category={t.name} aria-current={current?.slug === t.slug ? 'true' : undefined}>{t.name} <span>{counts[t.slug]}</span></Link>
          ))}
        </nav>
        {items.length
          ? <ul className="index">{items.map(a => <Entry key={a.id} a={a} T={T} pill={names[a.theme]} />)}</ul>
          : <p style={{ margin: '32px 0' }}>Ainda não há artigos publicados.</p>}
        {pages > 1 && <nav className="archive-pages" aria-label="Paginação">
          {page > 1 && <Link href={href(page - 1)}>← Anterior</Link>}
          <span>Página {page} de {pages}</span>
          {page < pages && <Link href={href(page + 1)}>Próxima →</Link>}
        </nav>}
      </section>
    </SitePage>
  );
}
