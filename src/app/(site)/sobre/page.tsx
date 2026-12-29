import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { Icon } from '@/components/ui';
import { getAbout, getContact } from '@/lib/content';
import { getT } from '@/lib/texts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sobre' };

export default async function About() {
  const [T, about, contact] = await Promise.all([getT(), getAbout(), getContact()]);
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
        <p className="about-kicker about-kicker-dark">● O Ponto de Contato</p>
        <div className="about-body-text">
          <p className="about-manifesto">O Ponto de Contato é uma newsletter e uma comunidade para discutir assuntos profundos sem medo do questionamento.</p>
          <p>Produzimos conteúdo e buscamos o conhecimento nas diversas áreas do saber humano: filosofia, teologia, música, cinema e cultura. Cada texto é assinado, pensado para render reflexão e conversa, e chega aos leitores às segundas, quartas e sextas.</p>
          <p>Queremos sair do senso comum sem perder o rigor: informação confiável, fontes na mesa e espaço para discordar bem. Quem lê pode responder, sugerir temas e propor textos. A conversa faz parte do projeto.</p>
          <p id="contato" tabIndex={-1}>Sugestões, correções e propostas de texto são bem-vindas.{contact
            ? <> Escreva para <a href={contact}>{contact.replace(/^mailto:/, '')}</a>.</>
            : null}</p>
        </div>
      </section>
    </SitePage>
  );
}
