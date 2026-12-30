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
      <div className="shell">
        <section className="sb-hero" aria-labelledby="about-title">
          <div className="sb-text">
            <Link className="back" href="/"><Icon name="left" />{T('t-back')}</Link>
            <div>
              <h1 id="about-title" tabIndex={-1}>Informação confiável para compreender melhor o mundo.</h1>
              <p className="sb-lede">Newsletter e comunidade de ensaios sobre filosofia, teologia, música, cinema e cultura, para discutir assuntos profundos sem medo do questionamento.</p>
            </div>
          </div>
          {/* foto enviada no admin, em Imagem da equipe: PNG ou WebP com fundo transparente */}
          {about.team
            ? <figure className="sb-photo"><img src={about.team} alt="Equipe do Ponto de Contato" /></figure>
            : <div className="sb-photo vazia" aria-hidden="true"><img src="/brand/simbolo-branco.svg" alt="" width={200} height={200} /></div>}
        </section>
      </div>
      <section className="shell sb-body" aria-labelledby="sb-label">
        <div className="sb-grid">
          <h2 className="sb-label" id="sb-label">Sobre</h2>
          <div>
            <p className="sb-manifesto">O Ponto de Contato é uma newsletter e uma comunidade para discutir assuntos profundos sem medo do questionamento.</p>
            <div className="sb-more">
              <p>Produzimos conteúdo e buscamos o conhecimento nas diversas áreas do saber humano: filosofia, teologia, música, cinema e cultura. Cada texto é assinado, pensado para render reflexão e conversa, e chega aos leitores às segundas, quartas e sextas.</p>
              <p>Queremos sair do senso comum sem perder o rigor: informação confiável, fontes na mesa e espaço para discordar bem. Quem lê pode responder, sugerir temas e propor textos. A conversa faz parte do projeto.</p>
            </div>
            <p className="sb-contact" id="contato" tabIndex={-1}>Sugestões, correções e propostas de texto são bem-vindas.{contact
              ? <> Escreva para <a href={contact}>{contact.replace(/^mailto:/, '')}</a>.</>
              : null}</p>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
