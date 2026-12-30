import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { Byline, Icon, fmtDate, articleHref, titleSize } from '@/components/ui';
import { ReaderFx } from '@/components/Effects';
import { SubBox, SubGate } from '@/components/Subscribe';
import { ListenButton } from '@/components/Player';
import { FioNota } from '@/components/FioNota';
import { ShareButton } from '@/components/Share';
import { toTrack } from '@/lib/track';
import { getThemes, getSubscribeCfg, suggestedArticle, getContact, type Article } from '@/lib/content';
import { getT } from '@/lib/texts';
import { hexToRgb, inkFor, readable } from '@/lib/colors';
import { renderBody, splitAt, stripTags, wordsIn } from '@/lib/html';
import { subLabels } from '@/lib/sublabels';
import { SUB_COOKIE, validSubToken, isCrawler } from '@/lib/subscribe';

export async function ArticleView({ a, preview = false }: { a: Article; preview?: boolean }) {
  const [T, themes, cfg, ck, hd, contact] = await Promise.all([getT(), getThemes(), getSubscribeCfg(), cookies(), headers(), getContact()]);
  const theme = themes.find(t => t.slug === a.theme);
  const color = a.color || theme?.color || '#111111';
  const rgb = hexToRgb(color);
  const subscriber = preview || validSubToken(ck.get(SUB_COOKIE)?.value);
  const crawler = isCrawler(hd.get('user-agent'));
  const full = renderBody(a.bodyHtml, a.notes);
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
  // sugestão do fim: o artigo publicado imediatamente antes deste, de qualquer tema.
  // O mais antigo de todos não tem anterior: nele, a sugestão é o mais recente do site.
  const next = blocked ? null : await suggestedArticle(a);
  const suggestion = next?.article;
  const previous = next?.previous;
  const suggestionTheme = suggestion ? themes.find(t => t.slug === suggestion.theme)?.name : '';
  const showTail = !blocked;
  const base = (process.env.BETTER_AUTH_URL || '').replace(/\/$/, '');
  const authors = (a.authors || []).filter(p => p.role !== 'tradutor');

  const cover = a.coverUrl && URL.canParse(a.coverUrl, base || 'http://localhost:3000')
    ? new URL(a.coverUrl, base || 'http://localhost:3000').href : undefined;
  const ld: any = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.synopsis,
    image: cover ? [cover] : undefined, datePublished: a.publishedAt?.toISOString(), dateModified: a.updatedAt.toISOString(),
    author: authors.map(p => ({ '@type': 'Person', name: p.name })), inLanguage: 'pt-BR',
    mainEntityOfPage: base + articleHref(a), isPartOf: { '@type': 'WebSite', name: 'Ponto de Contato', url: base || undefined },
    ...(mode === 'gate' ? { isAccessibleForFree: false, hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.prose' } } : { isAccessibleForFree: true })
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <article className="reader still" style={{ ['--theme' as any]: color, ['--on' as any]: inkFor(rgb), ['--mark' as any]: readable(rgb) }}>
        <SiteHeader themes={themes} T={T} current={a.theme} />
        <div className="r-hero">
          <div className="r-intro">
            <p className="crumbs"><Link className="crumb-home" href="/"><Icon name="left" />Voltar ao início</Link><span className="crumb-theme"><span aria-hidden="true">/</span><Link href={`/${a.theme}`}>{theme?.name}</Link></span></p>
            <span className="r-type"><i aria-hidden="true" />{a.type}</span>
            <div className={a.openingNote ? 'abertura-grade' : undefined}><div className="abertura-coluna"><h1 tabIndex={-1} data-size={titleSize(a.title)}>{a.title}</h1>
            <p className="lede">{a.synopsis}</p>
            <div className="r-credit">
              <Byline a={a} T={T} />
              <p className="r-meta"><span><Icon name="calendar" />{a.publishedAt ? fmtDate(a.publishedAt, T) : T('nodate')}</span>{a.publishedAt && a.updatedAt.getTime() - a.publishedAt.getTime() > 86400000 ? <span>Atualizado em {fmtDate(a.updatedAt, T)}</span> : null}<span><Icon name="clock" />{a.min} {T('minread')}</span></p>
            </div>
            {a.audio ? <ListenButton track={toTrack(a, theme?.name || '', color)} /> : null}</div>{a.openingNote && <FioNota nota={a.openingNote} autor={a.noteAuthor || ''} />}</div>
          </div>
        <figure className="r-cover" data-cut={a.cut} style={{ ['--focus' as any]: a.coverFocus || '50% 45%' }}><img src={a.coverUrl} alt={a.title} /><div className="r-light" aria-hidden="true" /></figure>
        </div>
        {a.openingNote && <aside className="opening-note-mobile" aria-label="Nota de abertura">
          <p>{a.openingNote}</p>{a.noteAuthor && <small>{a.noteAuthor}</small>}
        </aside>}
        <div className="r-wash" aria-hidden="true" />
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
                <ShareButton title={a.title} href={articleHref(a)} cover={a.coverUrl} focus={a.coverFocus} className="share-open"><svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5m-4 4 4-4 4 4M5 12v8h14v-8" /></svg>Compartilhar este artigo</ShareButton>
                {suggestion ? <><p className="label">{previous ? T('next') : T('i-recent')}</p><Link className="next-card" href={articleHref(suggestion)}>{suggestion.coverUrl ? <img src={suggestion.coverUrl} alt="" loading="lazy" style={{ objectPosition: suggestion.coverFocus }} /> : null}<span><em className="next-meta">{suggestionTheme ? `${suggestionTheme} · ` : ''}{suggestion.min} {T('min')}</em><strong>{suggestion.title}</strong>{suggestion.synopsis ? <small>{suggestion.synopsis}</small> : null}</span><Icon name="arrow" /></Link></> : null}
                <div className="r-links"><Link className="back" href={`/${a.theme}`}><Icon name="left" />{T('backto')} {theme?.name}</Link><Link className="back" href="/"><Icon name="left" />{T('backhome')}</Link></div>
              </div>
            ) : null}
          </div>
        </div>
        <SiteFooter themes={themes} T={T} contact={contact} />
      </article>
      <ReaderFx />
    </>
  );
}
