'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLinks({ themes, current }: { themes: { slug: string; name: string }[]; current?: string }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Temas">
      {themes.map(t => (
        <Link key={t.slug} prefetch href={`/${t.slug}`} data-category={t.name} aria-current={path === `/${t.slug}` ? 'page' : current === t.slug ? 'true' : undefined}>{t.name}</Link>
      ))}
    </nav>
  );
}
