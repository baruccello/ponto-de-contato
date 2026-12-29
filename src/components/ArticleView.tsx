import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { SiteFooter } from '@/components/SiteChrome';
import { Byline, Icon, fmtDate, articleHref } from '@/components/ui';
import { ReaderFx } from '@/components/Effects';
import { SubBox, SubGate } from '@/components/Subscribe';
import { getThemes, getVisibleThemes, getSubscribeCfg, listPublished, getContact, type Article } from '@/lib/content';
import { getT } from '@/lib/texts';
import { hexToRgb, inkFor, readable } from '@/lib/colors';
import { renderBody, splitAt, stripTags, wordsIn } from '@/lib/html';
import { subLabels } from '@/lib/sublabels';
import { SUB_COOKIE, validSubToken, isCrawler } from '@/lib/subscribe';

export async function ArticleView({ a, preview = false }: { a: Article; preview?: boolean }) {
  const [T, themes, visibleThemes, cfg, ck, hd, contact] = await Promise.all([getT(), getThemes(), getVisibleThemes(), getSubscribeCfg(), cookies(), headers(), getContact()]);
  const theme = themes.find(t => t.slug === a.theme);
  const color = a.color || theme?.color || '#111111';
  const rgb = hexToRgb(color);
  const subscriber = preview || validSubToken(ck.get(SUB_COOKIE)?.value);
  const crawler = isCrawler(hd.get('user-agent'));
  const full = renderBody(a.bodyHtml, a.notes);
  // Foto mencionada no texto ("na foto abaixo...") entra no corpo, após o parágrafo.
  if (a.coverUrl && /foto abaixo/i.test(full.html) && !full.html.includes('body-photo')) {
    const cap = /Murray/i.test(full.html) ? 'Padre Robert Murray' : a.title;
    full.html = full.html.replace(/(<p[^>]*>[^<]*foto abaixo[\s\S]*?<\/p>)/i,
      `$1<figure class="body-photo"><img src="${a.coverUrl}" alt="${cap}" loading="lazy" /><figcaption>${cap}</figcaption></figure>`);
  }

  const total = wordsIn(a.bodyHtml);
  let mode: 'gate' | 'mid' | 'end' = (a.gate === 'sempre' || (a.gate !== 'nunca' && total >= cfg.long)) ? 'gate' : total < cfg.short ? 'end' : 'mid';
  const blocked = mode === 'gate' && !subscriber && !crawler;
  let before = full.html, after = '';
  if (mode === 'gate') {
    const s = splitAt(full.html, cfg.cut);
    if (!s.after) mode = 'end'; else if (blocked) { before = s.before; after = ''; } else { before = s.before; after = s.after; }
  }
  let midA = '', midB = '';
  if (mode === 'mid') { const s = splitAt(full.html, 50); midA = s.before; midB = s.after; }

  const L = subLabels(T, cfg);
  const ctx = { theme: a.theme, article: a.title };
  const siblings = await listPublished(a.theme);
  const idx = siblings.findIndex(x => x.id === a.id);
  const nextUp = idx >= 0 ? (siblings.length > 1 ? siblings[(idx + 1) % siblings.length] : null) : siblings[0] || null;
  const showTail = !blocked;
  const base = (process.env.BETTER_AUTH_URL || '').replace(/\/$/, '');
  const authors = (a.authors || []).filter(p => p.role !== 'tradutor');

  const ld: any = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.synopsis,
    image: a.coverUrl ? [base + a.coverUrl] : undefined, datePublished: a.publishedAt?.toISOString(), dateModified: a.updatedAt.toISOString(),
    author: authors.map(p => ({ '@type': 'Person', name: p.name })), inLanguage: 'pt-BR',
    mainEntityOfPage: base + articleHref(a), isPartOf: { '@type': 'WebSite', name: 'Ponto de Contato', url: base || undefined },
    ...(mode === 'gate' ? { isAccessibleForFree: false, hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.prose' } } : { isAccessibleForFree: true })
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <article className="reader still" style={{ ['--theme' as any]: color, ['--on' as any]: inkFor(rgb), ['--mark' as any]: readable(rgb) }}>
        <nav className="r-bar" aria-label="Navegação da leitura"><Link href={`/${a.theme}`}><Icon name="left" />{T('back')}</Link></nav>
        <div className="r-hero">
          <div className="r-intro"><Link className="r-logo" href="/" aria-label="Ponto de Contato, início"><img src="/brand/logo.svg" width={520} height={181} alt="" /></Link>
            <p className="crumbs"><Link className="crumb-home" href="/"><Icon name="left" />Voltar ao início</Link><span className="crumb-theme"><span aria-hidden="true">/</span><Link href={`/${a.theme}`}>{theme?.name}</Link></span></p>
            <span className="r-type"><i aria-hidden="true" />{a.type}</span>
            <h1 tabIndex={-1}>{a.title}</h1>
            <p className="lede">{a.synopsis}</p>
            <Byline a={a} T={T} />
            <p className="r-meta"><span><Icon name="calendar" />{a.publishedAt ? fmtDate(a.publishedAt, T) : T('nodate')}</span>{a.publishedAt && a.updatedAt.getTime() - a.publishedAt.getTime() > 86400000 ? <span>Atualizado em {fmtDate(a.updatedAt, T)}</span> : null}<span><Icon name="clock" />{a.min} {T('minread')}</span></p>
          </div>
          <div className="r-slot" aria-hidden="true" />
        </div>
        <div className="r-wash" aria-hidden="true" />
        <figure className="r-cover" style={{ ['--focus' as any]: a.coverFocus || '50% 45%' }}><img src={a.coverUrl} alt={a.title} /><div className="r-light" aria-hidden="true" /></figure>
        <figure className="r-bg" aria-hidden="true" style={{ ['--focus' as any]: a.bgUrl ? '50% 50%' : (a.coverFocus || '50% 45%') }}><img src={a.bgUrl || a.coverUrl} alt="" /></figure>
        <div className="r-body" id="conteudo" tabIndex={-1}>
          <div className="glass">
            <div className="prose">
              {mode === 'mid'
                ? <><div dangerouslySetInnerHTML={{ __html: midA }} style={{ display: 'contents' }} /><SubBox L={L} ctx={ctx} /><div dangerouslySetInnerHTML={{ __html: midB }} style={{ display: 'contents' }} /></>
                : <div dangerouslySetInnerHTML={{ __html: before + after }} style={{ display: 'contents' }} />}
              {blocked ? <SubGate L={L} ctx={ctx} /> : null}
            </div>
            {showTail && full.notes.length > 0 ? (
              <section className="notes"><p className="label">{T('notes')}</p><ol>{full.notes.map(n => (
                <li key={n.n} id={`nota-${n.n}`} tabIndex={-1}><span dangerouslySetInnerHTML={{ __html: n.html }} /> <button type="button" className="fn-back" data-back={n.n}>{T('fnback')}</button></li>
              ))}</ol></section>
            ) : null}
            {showTail && a.refs.length > 0 ? (
              <section className="refs"><p className="label">{T('refs')}</p><ul>{a.refs.map((r, i) => <li key={i} dangerouslySetInnerHTML={{ __html: r }} />)}</ul></section>
            ) : null}
            {showTail && mode !== 'gate' ? <SubBox L={L} ctx={ctx} /> : null}
            {showTail ? (
              <div className="r-end">
                {nextUp ? <><p className="label">{T('next')}</p><Link className="next-card" href={articleHref(nextUp)}>{nextUp.coverUrl ? <img src={nextUp.coverUrl} alt="" loading="lazy" style={{ objectPosition: nextUp.coverFocus }} /> : null}<span><strong>{nextUp.title}</strong>{nextUp.synopsis ? <small>{nextUp.synopsis}</small> : null}</span><Icon name="arrow" /></Link></> : null}
                <div className="r-links"><Link className="back" href={`/${a.theme}`}><Icon name="left" />{T('backto')} {theme?.name}</Link><Link className="back" href="/"><Icon name="left" />{T('backhome')}</Link></div>
              </div>
            ) : null}
          </div>
        </div>
        <SiteFooter themes={visibleThemes} T={T} contact={contact} />
      </article>
      <ReaderFx />
    </>
  );
}
