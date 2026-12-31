import '../audio.css';
import { SiteEffects } from '@/components/Effects';
import { AudioDock } from '@/components/Player';
import { getThemes, listPublished, hasAudio } from '@/lib/content';
import { getT } from '@/lib/texts';
import { ThemeMode } from '@/components/ThemeMode';
import { mainAuthor, shortName } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [themes, T, latest, listen] = await Promise.all([getThemes(), getT(), listPublished(undefined, 12), hasAudio()]);
  const names = Object.fromEntries(themes.map(t => [t.slug, t.name]));
  return (
    <>
      <ThemeMode />
      <div className="progress" id="progress" aria-hidden="true" />
              <a className="skip" href="#conteudo">Ir para o conteúdo</a>
              <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M6 18 18 6M7.5 6H18v10.5" /></symbol>
                <symbol id="i-left" viewBox="0 0 24 24"><path d="M20 12H4m6-6-6 6 6 6" /></symbol>
                <symbol id="i-right" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6" /></symbol>
                <symbol id="i-up" viewBox="0 0 24 24"><path d="M12 20V4m-6 6 6-6 6 6" /></symbol>
                <symbol id="i-down" viewBox="0 0 24 24"><path d="M12 4v16m-6-6 6 6 6-6" /></symbol>
                <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2.5h5" /></symbol>
                <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M3.5 10h17M8 2.5V7M16 2.5V7" /></symbol>
              </svg>
              {children}
              <div id="scrim" hidden />
              <dialog id="dialog" data-lenis-prevent aria-labelledby="dialog-title">
                <div className="dialog-head">
                  <h2 id="dialog-title" />
                  <form method="dialog"><button className="icon-button" aria-label="Fechar"><svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></form>
                </div>
                <div className="dialog-body" id="dialog-body" />
              </dialog>
              <SiteEffects themes={themes.map(t => ({ slug: t.slug, name: t.name }))} latest={latest.slice(0, 12).map(a => ({ title: a.title, slug: a.slug, theme: names[a.theme] || '', by: a.authors.length ? shortName(mainAuthor(a.authors).name) : '', photo: a.authors.length ? mainAuthor(a.authors).photo || '' : '' }))} labels={{ about: T('h-about') }} listen={listen} />
              <AudioDock />
    </>
  );
}
