import Link from 'next/link';
import { listAudio, type Theme } from '@/lib/content';
import type { T } from '@/lib/texts';
import { Icon } from './ui';
import { NavLinks } from './NavLinks';

/** `current`: tema do artigo aberto, marcado no menu durante a leitura. */
export async function SiteHeader({ themes, T, current }: { themes: Theme[]; T: T; current?: string }) {
  const listen = (await listAudio()).length > 0;
  return (
    <header className="shell">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label="Ponto de Contato, início"><img src="/brand/logo.svg" width={520} height={181} alt="" /></Link>
        <NavLinks themes={themes.map(t => ({ slug: t.slug, name: t.name }))} current={current} listen={listen} />
        <div className="tools">
          <button className="icon-button" data-action="search" aria-label="Buscar artigos" aria-haspopup="dialog"><svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8" /><path d="m15.6 15.6 4.9 4.9" /></svg></button>
          <Link className="about" href="/sobre">{T('h-about')}<Icon name="arrow" /></Link>
          <button type="button" className="icon-button theme-toggle" data-theme-toggle aria-label="Alternar entre modo claro e escuro" title="Modo claro ou escuro">
            <svg className="icon moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2Z" /></svg>
            <svg className="icon sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7" /></svg>
          </button>
          <button className="icon-button menu-toggle" data-action="menu" aria-label="Abrir menu" aria-haspopup="dialog"><svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h16M4 15.5h16" /></svg></button>
        </div>
      </div>
    </header>
  );
}

export async function SiteFooter({ themes, T, contact }: { themes: Theme[]; T: T; contact: string }) {
  const listen = (await listAudio()).length > 0;
  return (
    <footer className="shell" id="site-footer">
      <div className="foot-main">
        <div className="foot-brand">
          <Link className="foot-logo" href="/" aria-label="Ponto de Contato, início"><img src="/brand/logo.svg" width={520} height={181} alt="" /></Link>
          <p>{T('f-tag')}</p>
          <nav className="foot-inst" aria-label="Institucional">
            <Link className="flink" href="/sobre">{T('f-about')}<Icon name="arrow" /></Link>
            {listen ? <Link className="flink" href="/ouvir">Ouvir<Icon name="arrow" /></Link> : null}
            <Link className="flink" href="/sobre#contato" data-contact>{T('f-contact')}<Icon name="arrow" /></Link>
            <Link className="flink" href="/privacidade">{T('f-privacy')}<Icon name="arrow" /></Link>
          </nav>
        </div>
        <nav className="foot-themes" aria-labelledby="foot-themes-title">
          <h2 id="foot-themes-title">{T('f-themes')}</h2>
          {themes.map(t => <Link key={t.slug} className="flink" href={`/${t.slug}`}>{t.name}<Icon name="arrow" /></Link>)}
        </nav>
      </div>
      <div className="foot-bar">
        <p>{T('f-copy')}</p>
        <button type="button" className="text-link to-top" data-action="top">{T('f-top')} <Icon name="up" /></button>
      </div>
    </footer>
  );
}
