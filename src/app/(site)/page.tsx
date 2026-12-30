import Link from 'next/link';
import { SitePage } from '@/components/SitePage';
import { Card, Icon, Ava, CoverAva, fmtDate, mainAuthor, translator, articleHref, titleSize } from '@/components/ui';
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
  const [T, themes, all, cfg, narrated] = await Promise.all([getT(), getThemes(), listPublished(undefined, 4), getSubscribeCfg(), listAudio(3)]);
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
            <CoverAva a={feature} /><div className="drift"><div className="zoom"><img src={feature.coverUrl} srcSet={[640,828,1080,1600].map(w=>`/_next/image?url=${encodeURIComponent(feature.coverUrl)}&w=${w}&q=75 ${w}w`).join(', ')} sizes="(max-width:820px) 100vw, 55vw" width={2200} height={1300} fetchPriority="high" decoding="async" alt="" style={{ objectPosition: feature.coverFocus }} /></div></div>
          </div>
          <div className="plaque">
            <p className="latest-tag">{T('i-recent')}</p>
            <p className="kicker"><span className="pill">{feature.type}</span><span className="pill">{th[feature.theme]?.name}</span><span className="time"><Icon name="clock" />{feature.min} {T('min')}</span>{feature.audio ? <span className="ia-mark" role="img" title="Com narração para acessibilidade" aria-label="Com narração para acessibilidade"><svg className="a11y-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7 7 0 0 0-7 7v4a3 3 0 0 0 3 3h1v-7H7v-.5A5 5 0 0 1 17 9.5V10h-2v7h1a3 3 0 0 0 3-3v-4a7 7 0 0 0-7-7z"/></svg></span> : null}</p>
            <h1 id="feature-title" data-size={titleSize(feature.title)}><Link prefetch className="title-link" href={articleHref(feature)}>{feature.title}</Link></h1>
            <p className="synopsis">{feature.synopsis}</p>
            <Link className="feature-cta" href={articleHref(feature)}>{T('i-go')}<Icon name="arrow" /></Link>
            <div className="meta">
              <div className="meta-by" id="feature-by"><Ava p={main} /><span>{main ? T('by') + ' ' + main.name : ''}{tr ? `, ${T('trans')} ${tr.name}` : ''}<small>{fmtDate(feature.publishedAt, T)}</small></span></div>
            </div>
          </div>
        </article>
        {rest.length > 0 && (
          <section className="latest" aria-labelledby="latest-title">
            <div className="latest-head">
              <h2 id="latest-title">{T('i-latest')}</h2>
              <Link className="text-link" href="/artigos" aria-label="Ver todos os artigos">{T('i-all')} <Icon name="arrow" /></Link>
            </div>
            <div className="shelf" id="shelf">{rest.map(a => <Card key={a.id} a={a} pill={th[a.theme]?.name || ''} T={T} themeColor={th[a.theme]?.color} />)}</div>
          </section>
        )}
        {listen.length > 0 && (
          <section className="ep-list-wrap home-listen" aria-labelledby="listen-title">
            <div className="ep-list-head">
              <h2 id="listen-title">Para ouvir</h2>
              <Link className="text-link" href="/ouvir" aria-label="Ver todos os áudios">Ver todos <Icon name="arrow" /></Link>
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
