'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { close, nextRate, openPlayer, play, seek, skip, toggle, usePlayer } from '@/lib/player';
import { clock, minutes, type Track } from '@/lib/track';

const Ico = ({ n, size = 20 }: { n: 'play' | 'pause' | 'x' | 'down' | 'share' | 'back' | 'fwd'; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={n === 'play' || n === 'pause' ? 'currentColor' : 'none'} stroke={n === 'play' || n === 'pause' ? 'none' : 'currentColor'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {n === 'play' ? <path d="M8 5.2v13.6L19 12Z" /> : n === 'pause' ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
      : n === 'x' ? <path d="m6 6 12 12M18 6 6 18" /> : n === 'down' ? <path d="m5 9 7 7 7-7" />
      : n === 'share' ? <path d="M12 15V3.5m-4 4 4-4 4 4M5 12v8h14v-8" />
      : n === 'back' ? <path d="M11 4 7.5 6.5 11 9M8 6.6A8 8 0 1 1 4.6 10" /> : <path d="M13 4l3.500 2.500L13 9M16 6.600A8 8 0 1 0 19.400 10" />}
  </svg>
);

/** Desenho das ondas: alturas fixas para cada artigo; mexem enquanto toca. */
function Wave({ seed, bars, ratio = 1, playing }: { seed: string; bars: number; ratio?: number; playing: boolean }) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  return (
    <span className={`wave${playing ? ' on' : ''}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        h = (Math.imul(h, 1103515245) + 12345) >>> 0;
        const v = 18 + ((h >>> 16) % 83);
        return <i key={i} className={i / bars <= ratio ? 'done' : undefined} style={{ height: `${v}%`, animationDelay: `-${((i * 137) % 900) / 1000}s` }} />;
      })}
    </span>
  );
}

/** Ondas com posição arrastável. */
function Seek({ track, bars }: { track: Track; bars: number }) {
  const p = usePlayer(), mine = p.track?.src === track.src;
  const dur = (mine ? p.dur : track.dur) || 0, time = mine ? p.time : 0;
  return (
    <div className="seek">
      <div className="seek-track">
        <Wave seed={track.id} bars={bars} ratio={dur ? time / dur : 0} playing={mine && p.playing} />
        <input type="range" min={0} max={Math.max(1, Math.round(dur))} step={5} value={Math.round(time)} aria-label="Posição na narração" aria-valuetext={`${clock(time)} de ${clock(dur)}`}
          onChange={e => { const v = Number(e.target.value); if (mine) seek(v); else play(track, v); }} />
      </div>
      <p className="seek-time"><span>{clock(time)}</span><span>{dur ? `-${clock(dur - time)}` : ''}</span></p>
    </div>
  );
}

export function RoundPlay({ track, className = '' }: { track: Track; className?: string }) {
  const p = usePlayer(), mine = p.track?.src === track.src, on = mine && p.playing;
  return (
    <button type="button" className={`round-play${on ? ' on' : ''}${mine && p.loading ? ' busy' : ''} ${className}`} onClick={() => toggle(track)} aria-label={`${on ? 'Pausar' : 'Ouvir'}: ${track.title}`}>
      <Ico n={on ? 'pause' : 'play'} />
    </button>
  );
}

/** Botão "Ouvir este artigo", na abertura do artigo. */
export function ListenButton({ track }: { track: Track }) {
  const p = usePlayer(), mine = p.track?.src === track.src, on = mine && p.playing;
  const label = mine && p.error ? 'Não foi possível tocar. Tentar de novo' : on ? 'Ouvindo' : mine && p.time > 5 ? 'Continuar ouvindo' : track.episode ? 'Ouvir o episódio' : 'Ouvir este artigo';
  return (
    <button type="button" className="listen" onClick={() => toggle(track)}>
      <span className="listen-ico"><Ico n={on ? 'pause' : 'play'} size={18} /></span>
      <span className="listen-label">{label}<small className="listen-kind">{track.episode ? 'Episódio em áudio' : <><i className="ia-mark" aria-hidden="true"><svg className="a11y-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2"/><path d="M4 8.5c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2l-.7 2c-2 .6-4 .9-5.8 1v3l2.3 6.5h-2.4L12 16.5 10.6 21H8.2l2.3-6.5v-3c-1.8-.1-3.8-.4-5.8-1z"/></svg></i> Acessibilidade</>}</small></span>
      <Wave seed={track.id} bars={9} playing={on} />
      {minutes(track.dur) ? <span className="listen-min">{minutes(track.dur)} min</span> : null}
    </button>
  );
}

/** Destaque e lista de narrações (página Ouvir). */
export function ListenPage({ tracks }: { tracks: Track[] }) {
  const p = usePlayer();
  const cur = tracks.find(t => t.src === p.track?.src) || tracks[0];
  return (
    <>
      <section className="ep-hero" aria-label="Narração em destaque" style={{ ['--theme' as any]: cur.color, ['--on-theme' as any]: cur.ink }}>
        <div className="ep-hero-in shell">
          <div className="ep-hero-text">
            <p className="ep-kicker">{cur.theme}{minutes(cur.dur) ? ` · ${minutes(cur.dur)} min` : ''}</p>
            <h2><Link href={cur.href}>{cur.title}</Link></h2>
            {cur.synopsis ? <p className="ep-syn">{cur.synopsis}</p> : null}
            <div className="ep-controls"><RoundPlay track={cur} className="big" /><Seek track={cur} bars={52} /></div>
          </div>
          {cur.cover ? <img className="ep-cover cut-img" data-cut={cur.cut} src={cur.cover} alt="" style={{ objectPosition: cur.focus }} /> : null}
        </div>
      </section>
      <section className="shell ep-list-wrap" aria-labelledby="ep-list-title">
        <h2 id="ep-list-title">Para ouvir</h2>
        <EpisodeList tracks={tracks} />
      </section>
    </>
  );
}

export function EpisodeList({ tracks }: { tracks: Track[] }) {
  const p = usePlayer();
  return (
    <ul className="ep-list">
      {tracks.map(t => (
        <li key={t.id} style={{ ['--theme' as any]: t.color, ['--on-theme' as any]: t.ink }}>
          <RoundPlay track={t} />
          {t.cover ? <img src={t.cover} alt="" loading="lazy" style={{ objectPosition: t.focus }} /> : null}
          <span className="ep-info"><Link href={t.href}>{t.title}</Link><small>{t.theme}{minutes(t.dur) ? ` · ${minutes(t.dur)} min` : ''}</small></span>
          <Wave seed={t.id} bars={7} playing={p.track?.src === t.src && p.playing} />
        </li>
      ))}
    </ul>
  );
}

/** Barra fixa no rodapé e player aberto. Fica no layout do site. */
export function AudioDock() {
  const p = usePlayer(), path = usePathname(), t = p.track;
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { openPlayer(false); }, [path]);
  useEffect(() => () => close(), []);
  useEffect(() => { document.body.classList.toggle('has-audio', !!t); return () => document.body.classList.remove('has-audio'); }, [t]);
  useEffect(() => {
    const d = dialog.current; if (!d) return;
    if (p.open && !d.open) d.showModal(); else if (!p.open && d.open) d.close();
  }, [p.open, t]);

  if (!t) return null;
  const left = p.dur ? p.dur - p.time : 0;
  const share = async () => {
    const url = new URL(t.href, location.href).href;
    try {
      if (navigator.share) await navigator.share({ title: t.title, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };

  return (
    <>
      <div className="dock" role="region" aria-label="Narração">
        <div className="dock-bar" aria-hidden="true"><div style={{ width: `${p.dur ? Math.min(100, p.time / p.dur * 100) : 0}%` }} /></div>
        <div className="dock-in">
          {t.cover ? <img className="cut-img" data-cut={t.cut} src={t.cover} alt="" style={{ objectPosition: t.focus }} /> : null}
          <button type="button" className="dock-title" onClick={() => openPlayer(true)} aria-label={`Abrir o player: ${t.title}`} aria-haspopup="dialog">
            <strong>{t.title}</strong>
            <span><Wave seed={t.id} bars={5} playing={p.playing} />{p.error ? 'Não foi possível tocar' : p.loading ? 'Carregando' : left > 60 ? `Faltam ${Math.round(left / 60)} min` : left > 0 ? 'Falta menos de 1 min' : t.theme}</span>
          </button>
          <RoundPlay track={t} />
          <button type="button" className="dock-close" onClick={close} aria-label="Fechar a narração"><Ico n="x" /></button>
        </div>
      </div>

      <dialog ref={dialog} className="player" data-lenis-prevent aria-label="Player da narração" onClose={() => openPlayer(false)} onClick={e => { if (e.target === e.currentTarget) openPlayer(false); }} style={{ ['--theme' as any]: t.color, ['--on-theme' as any]: t.ink }}>
        <div className="player-in">
          <div className="player-top">
            <button type="button" onClick={() => openPlayer(false)} aria-label="Minimizar o player"><Ico n="down" size={24} /></button>
            <span>{copied ? 'Link copiado' : <>{t.episode ? 'Episódio' : 'Artigo narrado'}{t.episode ? null : <i className="ia-mark" title="Narração por IA" aria-label="Narração por IA"><svg className="a11y-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2"/><path d="M4 8.5c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2l-.7 2c-2 .6-4 .9-5.8 1v3l2.3 6.5h-2.4L12 16.5 10.6 21H8.2l2.3-6.5v-3c-1.8-.1-3.8-.4-5.8-1z"/></svg></i>}</>}</span>
            <button type="button" onClick={share} aria-label="Compartilhar"><Ico n="share" size={22} /></button>
          </div>
          {t.cover ? <img className="player-cover cut-img" data-cut={t.cut} src={t.cover} alt="" style={{ objectPosition: t.focus }} /> : null}
          <p className="player-title">{t.title}</p>
          {t.synopsis ? <p className="player-syn">{t.synopsis}</p> : null}<p className="player-theme"><img className="player-logo" src="/brand/logo.svg" alt="Ponto de Contato" /></p>
          <Seek track={t} bars={56} />
          <div className="player-controls">
            <button type="button" className="pill-btn" onClick={nextRate} aria-label={`Velocidade ${String(p.rate).replace('.', ',')}. Tocar para mudar`}>{String(p.rate).replace('.', ',')}x</button>
            <button type="button" className="jump" onClick={() => skip(-15)} aria-label="Voltar 15 segundos"><Ico n="back" size={38} /><b>15</b></button>
            <RoundPlay track={t} className="big" />
            <button type="button" className="jump" onClick={() => skip(30)} aria-label="Avançar 30 segundos"><Ico n="fwd" size={38} /><b>30</b></button>
            <Link className="pill-btn" href={t.href} onClick={() => openPlayer(false)}>Ler</Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
