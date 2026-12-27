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
  return (
    <SitePage>
      <section id="view-about" className="shell about-page" aria-labelledby="about-title">
        <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
        <div className="about-grid">
          <div className="about-text">
            <h1 id="about-title" tabIndex={-1}>{T('s-title')}</h1>
            <p className="about-lede" id="about-lede" hidden={!lede}>{lede}</p>
            <dl className="about-info">
              <div><dt>{T('s-wl')}</dt><dd id="about-writers"><WithPending text={T('s-writers')} /></dd></div>
              <div><dt id="contato" tabIndex={-1}>{T('s-cl')}</dt>
                <dd>{T('s-contact')}{contact
                  ? <> Escreva para <a href={contact}>{contact.replace(/^mailto:/, '')}</a>.</>
                  : <span className="pending">[A definir: endereço de contato]</span>}</dd></div>
            </dl>
          </div>
          <figure className="about-media" id="about-media">
            {about.team
              ? <img src={about.team} alt="Equipe do Ponto de Contato" />
              : <div className="about-slot"><span>Imagem da equipe</span><small>PNG com fundo transparente, com pelo menos 1600 px de largura</small></div>}
          </figure>
        </div>
      </section>
    </SitePage>
  );
}
