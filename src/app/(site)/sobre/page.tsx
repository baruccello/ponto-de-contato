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
      <section className="about-hero" aria-labelledby="about-title">
        <div className="shell about-hero-in">
          <div className="about-hero-text">
            <Link className="back about-back" href="/"><Icon name="left" />{T('t-back')}</Link>
            <p className="about-kicker">Sobre</p>
            <h1 id="about-title" tabIndex={-1}>Informação confiável para compreender melhor o mundo.</h1>
            <p className="about-hero-lede">Newsletter e comunidade de ensaios sobre filosofia, teologia, música, cinema e cultura, para discutir assuntos profundos sem medo do questionamento.</p>
          </div>
          <div className="about-cards" aria-label="Equipe editorial">
            <figure className="about-card">
              <div className="about-card-slot" aria-hidden="true"><img src="/brand/simbolo-branco.svg" alt="" /></div>
              <figcaption><strong>Editor</strong><span>equipe editorial</span></figcaption>
            </figure>
            <figure className="about-card about-card-main">
              <img src="/brand/baruc.jpg" alt="Baruc Silva" />
              <figcaption><strong>Baruc Silva</strong><span>nosso fundador</span></figcaption>
            </figure>
            <figure className="about-card">
              <div className="about-card-slot" aria-hidden="true"><img src="/brand/simbolo-branco.svg" alt="" /></div>
              <figcaption><strong>Editor</strong><span>equipe editorial</span></figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section className="shell about-body" aria-label="Sobre o Ponto de Contato">
        <p className="about-kicker about-kicker-dark">● {T('s-title')}</p>
        <div className="about-body-text">
          {lede ? <p className="about-manifesto">{lede}</p> : null}
          <dl className="about-info">
            <div><dt>{T('s-wl')}</dt><dd><WithPending text={writers} /></dd></div>
            <div><dt id="contato" tabIndex={-1}>{T('s-cl')}</dt>
              <dd>{T('s-contact')}{contact
                ? <> Escreva para <a href={contact}>{contact.replace(/^mailto:/, '')}</a>.</>
                : <span className="pending">[A definir: endereço de contato]</span>}</dd></div>
          </dl>
        </div>
      </section>
    </SitePage>
  );
}
