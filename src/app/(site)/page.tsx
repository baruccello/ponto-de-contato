import Link from 'next/link';
import { SitePage } from '@/components/SitePage';
import { Byline, Card, Icon, Ava, fmtDate, mainAuthor, translator, articleHref } from '@/components/ui';
import { HeroFx } from '@/components/Effects';
import { getThemes, getSubscribeCfg, listPublished } from '@/lib/content';
import { HomeJoin } from '@/components/Subscribe';
import { subLabels } from '@/lib/sublabels';
import { getT } from '@/lib/texts';
import { hexToRgb, inkFor } from '@/lib/colors';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [T, themes, all, cfg] = await Promise.all([getT(), getThemes(), listPublished(), getSubscribeCfg()]);
  const feature = all[0];
  if (!feature) return <SitePage><div className="shell" style={{ padding: '120px 0' }}><h1 style={{ fontFamily: 'var(--serif)', fontWeight: 300, fontSize: 48 }}>{T('i-latest')}</h1><p style={{ marginTop: 16 }}>Ainda não há artigos publicados.</p></div></SitePage>;
  const th = Object.fromEntries(themes.map(t => [t.slug, t]));
  const color = feature.color || th[feature.theme]?.color || '#111111';
  const list = feature.authors || [], main = mainAuthor(list), tr = translator(list, main);
  const rest = all.slice(1, 9);
  return (
    <SitePage>
      <div id="view-home" className="shell">
        <article className="hero" aria-labelledby="feature-title" data-href={articleHref(feature)} style={{ ['--theme' as any]: color, ['--on-theme' as any]: inkFor(hexToRgb(color)) }}>
          <div className="hero-media">
            <div className="drift"><div className="zoom"><img src={feature.coverUrl} width={2200} height={1300} fetchPriority="high" decoding="async" alt="" style={{ objectPosition: feature.coverFocus }} /></div></div>
          </div>
          <div className="plaque">
            <p className="latest-tag">{T('i-recent')}</p>
            <p className="kicker"><span className="pill">{feature.type}</span><span className="pill">{th[feature.theme]?.name}</span><span className="time"><Icon name="clock" />{feature.min} {T('min')}</span></p>
            <h1 id="feature-title"><Link prefetch className="title-link" href={articleHref(feature)}>{feature.title}</Link></h1>
            <p className="synopsis">{feature.synopsis}</p>
            <div className="meta">
              <div className="meta-by" id="feature-by"><Ava p={main} /><span>{T('by')} {main ? main.name : T('noauthor')}{tr ? `, ${T('trans')} ${tr.name}` : ''}<small>{fmtDate(feature.publishedAt, T)}</small></span></div>
              <span className="go">{T('i-go')}<Icon name="arrow" /></span>
            </div>
          </div>
        </article>
        {rest.length > 0 && (
          <section className="latest" aria-labelledby="latest-title">
            <div className="latest-head">
              <h2 id="latest-title">{T('i-latest')}</h2><div className="shelf-nav"><button type="button" data-shelf="-1" aria-label="Artigos anteriores">←</button><button type="button" data-shelf="1" aria-label="Próximos artigos">→</button></div>
            </div>
            <div className="shelf" id="shelf">{rest.map(a => <Card key={a.id} a={a} pill={th[a.theme]?.name || ''} T={T} color={a.color && a.color.toLowerCase() !== '#111111' ? a.color : th[a.theme]?.color} />)}<button type="button" className="shelf-all" data-action="all" aria-haspopup="dialog">Ver todos os artigos <Icon name="arrow" /></button></div>
          </section>
        )}
        <HomeJoin L={subLabels(T, cfg)} />
      </div>
      <HeroFx />
    </SitePage>
  );
}
