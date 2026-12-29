import { getVisibleThemes, getContact } from '@/lib/content';
import { getT } from '@/lib/texts';
import { SiteFooter, SiteHeader } from './SiteChrome';

/** Moldura das páginas comuns: cabeçalho, conteúdo e rodapé. */
export async function SitePage({ children }: { children: React.ReactNode }) {
  const [themes, T, contact] = await Promise.all([getVisibleThemes(), getT(), getContact()]);
  return (
    <div className="sheet">
      <SiteHeader themes={themes} T={T} />
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <SiteFooter themes={themes} T={T} contact={contact} />
    </div>
  );
}
