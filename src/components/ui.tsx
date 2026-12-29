import Link from 'next/link';
import type { Article, Author } from '@/lib/content';
import type { T } from '@/lib/texts';
import { hexOk, hexToRgb, inkFor } from '@/lib/colors';

export const Icon = ({ name }: { name: 'arrow' | 'left' | 'right' | 'up' | 'down' | 'clock' | 'calendar' }) => (
  <svg className="icon" aria-hidden="true"><use href={`#i-${name}`} /></svg>
);

export const initial = (name: string) => (name.match(/\p{L}/u) || ['?'])[0].toUpperCase();

export const Ava = ({ p }: { p?: Author | null }) =>
  p ? <span className="ava" style={p.photo ? { backgroundImage: `url(${p.photo})` } : undefined}>{p.photo ? '' : initial(p.name)}</span>
    : <span className="ava empty" aria-hidden="true" />;

export function fmtDate(d: Date | string | null, T?: T) {
  if (!d) return T ? T('nodate') : 'Data a definir';
  return new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Bahia' }).replace(/\./g, '').replace(/ de /g, ' ');
}

export const mainAuthor = (list: Author[]) => list.find(p => p.role !== 'tradutor') || list[0];
export const translator = (list: Author[], main?: Author) => list.find(p => p.role === 'tradutor' && p !== main);

/** Botão que abre a apresentação de quem escreve (o painel é montado no navegador). */
export const Who = ({ p }: { p: Author }) => (
  <button type="button" className="who" data-person={JSON.stringify({ name: p.name, role: p.role, bio: p.bio || '', photo: p.photo || '', credit: p.credit || '' })}>{p.name}</button>
);

export function Byline({ a, T }: { a: Article; T: T }) {
  const list = a.authors || [];
  if (!list.length) return <p className="r-by"><Ava /><span>{T('by')} <button type="button" className="who" data-person="">{T('noauthor')}</button></span></p>;
  const main = mainAuthor(list), tr = translator(list, main);
  return <p className="r-by"><Ava p={main} /><span>{T('by')} <Who p={main} />{tr ? <>, {T('trans')} <Who p={tr} /></> : null}</span></p>;
}

/** Nome curto para os cartões e listas: primeiro e último nome. */
export function shortName(name: string) {
  const w = name.trim().split(/\s+/);
  if (w.length <= 2) return w.join(' ');
  const tail = /^(filho|neto|j[uú]nior|jr\.?|sobrinho)$/i.test(w[w.length - 1]) ? w.slice(-2) : w.slice(-1);
  return [w[0], ...tail].join(' ');
}

/** Autoria resumida: bolinha com a foto (ou a inicial) e o nome curto. Sem autor, não aparece. */
export function ByMini({ a }: { a: Article }) {
  const list = a.authors || [];
  if (!list.length) return null;
  const main = mainAuthor(list);
  return <span className="by-mini"><Ava p={main} /><span>{shortName(main.name)}</span></span>;
}

export const articleHref = (a: { slug: string }) => `/artigo/${a.slug}`;

/** `themeColor` é a cor do tema, usada quando o artigo não tem cor própria. O texto fica claro ou escuro conforme o contraste. */
export function Card({ a, pill, T, themeColor }: { a: Article; pill: string; T: T; themeColor?: string }) {
  const color = [a.color, themeColor].find(c => c && hexOk(c)) || '#111111';
  return (
    <article className="card" data-cut={a.cut} style={{ ['--theme' as any]: color, ['--on-theme' as any]: inkFor(hexToRgb(color)) }}>
      <div className="card-body">
        <Link prefetch className="card-link" href={articleHref(a)} aria-label={a.title} />
        <img src={a.coverUrl} alt="" width={640} height={760} loading="lazy" draggable={false} style={a.coverFocus ? { objectPosition: a.coverFocus } : undefined} />
        <div className="card-text">
          <p className="card-meta"><span className="pill">{pill}</span><span className="time"><Icon name="clock" />{a.min} {T('min')}</span>{a.audio ? <span className="ia-mark" title="Com narração para acessibilidade" aria-label="Com narração para acessibilidade"><svg className="a11y-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2"/><path d="M4 8.5c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2l-.7 2c-2 .6-4 .9-5.8 1v3l2.3 6.5h-2.4L12 16.5 10.6 21H8.2l2.3-6.5v-3c-1.8-.1-3.8-.4-5.8-1z"/></svg></span> : null}</p>
          <h3><Link prefetch href={articleHref(a)}>{a.title}</Link></h3>
          {a.synopsis ? <p>{a.synopsis}</p> : null}
          <div className="card-foot"><ByMini a={a} /><span className="card-go" aria-hidden="true">{T('i-go')}<Icon name="arrow" /></span></div>
        </div>
      </div>
    </article>
  );
}

/** Tamanho do título conforme o comprimento, para o texto longo não empurrar o resto para fora da tela. */
export const titleSize = (title: string) => (title.length > 48 ? 'longo' : title.length > 28 ? 'medio' : 'curto');

export function Entry({ a, T, pill }: { a: Article; T: T; pill?: string }) {
  return (
    <li>
      <Link href={articleHref(a)}>
        <span className="thumb"><img src={a.coverUrl} alt="" loading="lazy" style={a.coverFocus ? { objectPosition: a.coverFocus } : undefined} /></span>
        <span><h3>{a.title}</h3><p>{a.synopsis}</p><ByMini a={a} /></span>
        <span className="side"><span className="pill">{pill || a.type}</span><span>{a.min} {T('min')}</span><Icon name="arrow" /></span>
      </Link>
    </li>
  );
}

/** Texto com trechos [PREENCHER ...] destacados. */
export function WithPending({ text }: { text: string }) {
  const parts = String(text).split(/(\[[^\]]+\])/g);
  return <>{parts.map((s, i) => (/^\[[^\]]+\]$/.test(s) ? <span key={i} className="pending">{s}</span> : s))}</>;
}
