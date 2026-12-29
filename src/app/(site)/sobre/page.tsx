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
          <figure className="about-team-photo">
            {about.team
              ? <img src={about.team} alt="Equipe do Ponto de Contato" />
              : <div className="about-team-slot" aria-hidden="true"><img src="/brand/simbolo-branco.svg" alt="" /><span>Foto da equipe</span></div>}
          </figure>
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
