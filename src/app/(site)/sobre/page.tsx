import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Icon, WithPending } from '@/components/ui';
import { getAbout, getContact } from '@/lib/content';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sobre' };

export default async function About() {
  const [T, about, contact] = await Promise.all([getT(), getAbout(), getContact()]);
  const lede = T('s-lede');
  const writers = T('s-writers').includes('[PREENCHER') ? 'Baruc Silva é o fundador do Ponto de Contato. Cada texto é assinado, e o nome do autor, no alto do artigo, abre uma pequena apresentação.' : T('s-writers');
  return (
    <SitePage>
      <section id="view-about" className="shell about-page" aria-labelledby="about-title">
        <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
        <div className="about-grid">
          <div className="about-text">
            <h1 id="about-title" tabIndex={-1}>{T('s-title')}</h1>
            <p className="about-lede" id="about-lede" hidden={!lede}>{lede}</p>
            <dl className="about-info">
              <div><dt>{T('s-wl')}</dt><dd id="about-writers"><WithPending text={writers} /></dd></div>
              <div><dt id="contato" tabIndex={-1}>{T('s-cl')}</dt>
                <dd>{T('s-contact')}{contact
                  ? <> Escreva para <a href={contact}>{contact.replace(/^mailto:/, '')}</a>.</>
                  : <span className="pending">[A definir: endereço de contato]</span>}</dd></div>
            </dl>
          </div>
          <figure className="about-media" id="about-media">
            {about.team
              ? <img src={about.team} alt="Equipe do Ponto de Contato" />
              : <div className="about-slot about-symbol" aria-hidden="true"><img src="/brand/simbolo-branco.svg" alt="" /></div>}
          </figure>
        </div>
      </section>
    </SitePage>
  );
}
