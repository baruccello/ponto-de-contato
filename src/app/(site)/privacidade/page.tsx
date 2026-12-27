import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Icon, WithPending } from '@/components/ui';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Política de privacidade' };

export default async function Privacy() {
  const T = await getT();
  return (
    <SitePage>
      <section id="view-privacy" className="shell about-page priv-page" aria-labelledby="priv-title">
        <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
        <h1 id="priv-title" tabIndex={-1}>{T('ptitle')}</h1>
        {T('plede') ? <p className="about-lede" id="priv-lede">{T('plede')}</p> : null}
        {T('pnote') ? <p className="priv-note" id="priv-note">{T('pnote')}</p> : null}
        <div className="priv-body" id="priv-body">
          {[1, 2, 3, 4, 5, 6, 7, 8].filter(n => T(`p${n}t`) || T(`p${n}x`)).map(n => (
            <div key={n}>{T(`p${n}t`) ? <h2>{T(`p${n}t`)}</h2> : null}{T(`p${n}x`) ? <p><WithPending text={T(`p${n}x`)} /></p> : null}</div>
          ))}
        </div>
      </section>
    </SitePage>
  );
}
