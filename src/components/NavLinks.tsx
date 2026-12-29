'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLinks({ themes, current, listen }: { themes: { slug: string; name: string }[]; current?: string; listen?: boolean }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Temas">
      {themes.map(t => (
        <Link key={t.slug} prefetch href={`/${t.slug}`} data-category={t.name} aria-current={path === `/${t.slug}` ? 'page' : current === t.slug ? 'true' : undefined}>{t.name}</Link>
      ))}
      {listen ? <Link className="nav-listen" href="/ouvir" aria-current={path === '/ouvir' ? 'page' : undefined}>Ouvir</Link> : null}
    </nav>
  );
}
