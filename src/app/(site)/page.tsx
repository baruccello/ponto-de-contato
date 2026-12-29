import Link from 'next/link';
import { SitePage } from '@/components/SitePage';
import { Card, Icon, Ava, fmtDate, mainAuthor, translator, articleHref, titleSize } from '@/components/ui';
import { HeroFx } from '@/components/Effects';
import { getThemes, getSubscribeCfg, listPublished, listAudio } from '@/lib/content';
import { EpisodeList } from '@/components/Player';
import { toTrack } from '@/lib/track';
import { HomeJoin } from '@/components/Subscribe';
import { subLabels } from '@/lib/sublabels';
import { getT } from '@/lib/texts';
import { hexToRgb, inkFor } from '@/lib/colors';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [T, themes, all, cfg, narrated] = await Promise.all([getT(), getThemes(), listPublished(), getSubscribeCfg(), listAudio()]);
  const feature = all[0];
  if (!feature) return <SitePage><div className="shell" style={{ padding: '120px 0' }}><h1 style={{ fontFamily: 'var(--serif)', fontWeight: 300, fontSize: 48 }}>{T('i-latest')}</h1><p style={{ marginTop: 16 }}>Ainda não há artigos publicados.</p></div></SitePage>;
  const th = Object.fromEntries(themes.map(t => [t.slug, t]));
  const color = feature.color || th[feature.theme]?.color || '#111111';
  const list = feature.authors || [], main = mainAuthor(list), tr = translator(list, main);
  const rest = all.slice(1, 4);
  const listen = narrated.slice(0, 3).map(a => toTrack(a, th[a.theme]?.name || '', a.color || th[a.theme]?.color || '#111111'));
  return (
    <SitePage>
      <div id="view-home" className="shell">
        <article className="hero" aria-labelledby="feature-title" data-href={articleHref(feature)} style={{ ['--theme' as any]: color, ['--on-theme' as any]: inkFor(hexToRgb(color)) }}>
          <div className="hero-media" data-cut={feature.cut}>
            <div className="drift"><div className="zoom"><img src={feature.coverUrl} width={2200} height={1300} fetchPriority="high" decoding="async" alt="" style={{ objectPosition: feature.coverFocus }} /></div></div>
          </div>
          <div className="plaque">
            <p className="latest-tag">{T('i-recent')}</p>
            <p className="kicker"><span className="pill">{feature.type}</span><span className="pill">{th[feature.theme]?.name}</span><span className="time"><Icon name="clock" />{feature.min} {T('min')}</span>{feature.audio ? <span className="ia-mark" title="Com narração para acessibilidade" aria-label="Com narração para acessibilidade"><svg className="a11y-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2"/><path d="M4 8.5c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2l-.7 2c-2 .6-4 .9-5.8 1v3l2.3 6.5h-2.4L12 16.5 10.6 21H8.2l2.3-6.5v-3c-1.8-.1-3.8-.4-5.8-1z"/></svg></span> : null}</p>
            <h1 id="feature-title" data-size={titleSize(feature.title)}><Link prefetch className="title-link" href={articleHref(feature)}>{feature.title}</Link></h1>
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
              <h2 id="latest-title">{T('i-latest')}</h2>
              <Link className="text-link" href="/artigos">{T('i-all')} <Icon name="arrow" /></Link>
            </div>
            <div className="shelf" id="shelf">{rest.map(a => <Card key={a.id} a={a} pill={th[a.theme]?.name || ''} T={T} themeColor={th[a.theme]?.color} />)}</div>
          </section>
        )}
        {listen.length > 0 && (
          <section className="ep-list-wrap home-listen" aria-labelledby="listen-title">
            <div className="ep-list-head">
              <h2 id="listen-title">Para ouvir</h2>
              <Link className="text-link" href="/ouvir">Ver todos <Icon name="arrow" /></Link>
            </div>
            <EpisodeList tracks={listen} />
          </section>
        )}
        <HomeJoin L={subLabels(T, cfg)} />
      </div>
      <HeroFx />
    </SitePage>
  );
}
