'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ShareButton } from './Share';
import { RATES, close, openPlayer, play, seek, setRate, skip, toggle, usePlayer } from '@/lib/player';
import { clock, minutes, type Track } from '@/lib/track';

const Ico = ({ n, size = 20 }: { n: 'play' | 'pause' | 'x' | 'down' | 'share' | 'back' | 'fwd'; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={n === 'play' || n === 'pause' ? 'currentColor' : 'none'} stroke={n === 'play' || n === 'pause' ? 'none' : 'currentColor'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {n === 'play' ? <path d="M8 5.2v13.6L19 12Z" /> : n === 'pause' ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
      : n === 'x' ? <path d="m6 6 12 12M18 6 6 18" /> : n === 'down' ? <path d="m5 9 7 7 7-7" />
      : n === 'share' ? <path d="M12 15V3.5m-4 4 4-4 4 4M5 12v8h14v-8" />
      : n === 'back' ? <path d="M12 3.6a9 9 0 1 1-8.2 5.3M12 3.6 14.6 1.2M12 3.6l2.600 2.500" /> : <path d="M12 3.600a9 9 0 1 0 8.200 5.300M12 3.600 9.400 1.200M12 3.600 9.400 6.100" />}
  </svg>
);

/** Desenho das ondas: alturas fixas para cada artigo; mexem enquanto toca, mais forte perto do ponto atual. */
function Wave({ seed, bars, ratio = 1, playing }: { seed: string; bars: number; ratio?: number; playing: boolean }) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  const phase = h % 97, at = ratio * bars, long = bars > 20;
  return (
    <span className={`wave${playing ? ' on' : ''}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        h = (Math.imul(h, 1103515245) + 12345) >>> 0;
        const r = ((h >>> 16) % 100) / 100;
        // nas ondas longas, o volume sobe e desce em frases, como na fala
        const v = long ? 12 + 88 * (0.25 + 0.75 * Math.abs(Math.sin(i * 0.42 + phase) * Math.cos(i * 0.13 + phase))) * (0.5 + 0.5 * r) : 18 + 82 * r;
        const cls = [i < at ? 'done' : '', long && Math.abs(i - at) < 4 ? 'near' : ''].join(' ').trim();
        return <i key={i} className={cls || undefined} style={{ height: `${v.toFixed(1)}%`, animationDelay: `-${((i * 137) % 900) / 1000}s` }} />;
      })}
    </span>
  );
}

/** Símbolo discreto de narração por IA: o texto se abre ao passar o mouse, focar ou tocar. */
function AiMark() {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" className={`ai-mark${open ? ' open' : ''}`} aria-label="Narração por IA" onClick={() => setOpen(o => !o)} onPointerLeave={e => { if (e.pointerType === 'mouse') setOpen(false); }}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M10 4c.9 5.200 2.800 7.100 8 8-5.200.9-7.100 2.800-8 8-.9-5.200-2.800-7.100-8-8 5.200-.9 7.100-2.800 8-8ZM19 2.500c.4 2.200 1.300 3.100 3.500 3.500-2.200.4-3.100 1.300-3.500 3.500-.4-2.200-1.300-3.100-3.500-3.500 2.200-.4 3.100-1.300 3.500-3.500Z" /></svg>
      <span aria-hidden="true"><i>Narração por IA</i></span>
    </button>
  );
}

/** Ondas com posição arrastável. */
function Seek({ track, bars, children }: { track: Track; bars: number; children?: ReactNode }) {
  const p = usePlayer(), mine = p.track?.src === track.src;
  const dur = (mine ? p.dur : track.dur) || 0, time = mine ? p.time : 0, ratio = dur ? Math.min(1, time / dur) : 0;
  return (
    <div className="seek">
      <div className="seek-track">
        <Wave seed={track.id} bars={bars} ratio={ratio} playing={mine && p.playing} />
        <span className="seek-head" style={{ left: `${ratio * 100}%` }} aria-hidden="true" />
        <input type="range" min={0} max={Math.max(1, Math.round(dur))} step={1} value={Math.round(time)} aria-label="Posição na narração" aria-valuetext={`${clock(time)} de ${clock(dur)}`}
          onKeyDown={e => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (d && mine) { e.preventDefault(); skip(d); } }}
          onChange={e => { const v = Number(e.target.value); if (mine) seek(v); else play(track, v); }} />
      </div>
      <div className="seek-time"><span>{clock(time)}</span>{children}<span>{dur ? (time ? `-${clock(dur - time)}` : clock(dur)) : ''}</span></div>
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

/** Faixa "Ouvir este artigo", na base da abertura do artigo. */
export function ListenButton({ track }: { track: Track }) {
  const p = usePlayer(), mine = p.track?.src === track.src, on = mine && p.playing, min = minutes(track.dur);
  const label = mine && p.error ? 'Não foi possível tocar. Tentar de novo' : on ? 'Ouvindo' : mine && p.time > 5 ? 'Continuar ouvindo' : track.episode ? 'Ouvir o episódio' : 'Ouvir este artigo';
  return (
    <button type="button" className={`listen${on ? ' on' : ''}${mine && p.loading ? ' busy' : ''}`} onClick={() => toggle(track)}>
      <span className="listen-ico"><Ico n={on ? 'pause' : 'play'} size={22} /></span>
      <span className="listen-label">{label}<small>{[min ? `${min} min` : '', track.episode ? 'Episódio em áudio' : 'Narração por IA'].filter(Boolean).join(' · ')}</small></span>
      <Wave seed={track.id} bars={64} playing={on} ratio={mine && p.dur ? p.time / p.dur : 0} />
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

  useEffect(() => { openPlayer(false); }, [path]);
  useEffect(() => () => close(), []);
  useEffect(() => { document.body.classList.toggle('has-audio', !!t); return () => document.body.classList.remove('has-audio'); }, [t]);
  useEffect(() => {
    const d = dialog.current; if (!d) return;
    if (p.open && !d.open) d.showModal(); else if (!p.open && d.open) d.close();
  }, [p.open, t]);

  if (!t) return null;
  const left = p.dur ? p.dur - p.time : 0;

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

      <dialog ref={dialog} className="player" data-lenis-prevent aria-label="Player da narração" onClose={e => { if (e.target === e.currentTarget) openPlayer(false); }} onClick={e => { if (e.target === e.currentTarget) openPlayer(false); }} style={{ ['--theme' as any]: t.color, ['--on-theme' as any]: t.ink }}>
        <div className="player-in">
          <div className="player-top">
            <button type="button" onClick={() => openPlayer(false)} aria-label="Minimizar o player"><Ico n="down" size={24} /></button>
            <span className="player-logo" role="img" aria-label="Ponto de Contato" />
            <ShareButton title={t.title} href={t.href} cover={t.cover} focus={t.focus} label="Compartilhar"><Ico n="share" size={22} /></ShareButton>
          </div>
          {t.cover ? <img className="player-cover cut-img" data-cut={t.cut} src={t.cover} alt="" style={{ objectPosition: t.focus }} /> : null}
          <div className="player-text">
            <p className="player-title">{t.title}</p>
            {t.synopsis ? <p className="player-syn">{t.synopsis}</p> : null}
          </div>
          <Seek track={t} bars={64}>{t.episode ? null : <AiMark key={t.id} />}</Seek>
          <div className="player-controls">
            <button type="button" className="jump" onClick={() => skip(-15)} aria-label="Voltar 15 segundos"><Ico n="back" size={46} /><b>15</b></button>
            <RoundPlay track={t} className="big" />
            <button type="button" className="jump" onClick={() => skip(30)} aria-label="Avançar 30 segundos"><Ico n="fwd" size={46} /><b>30</b></button>
          </div>
          <div className="player-foot">
            <label className="pill-btn rate"><span aria-hidden="true">{String(p.rate).replace('.', ',')}x</span>
              <select aria-label="Velocidade" value={p.rate} onChange={e => setRate(Number(e.target.value))}>{RATES.map(r => <option key={r} value={r}>{String(r).replace('.', ',')}x</option>)}</select>
            </label>
            <p role="status">{p.error ? 'Não foi possível tocar' : p.loading ? 'Carregando' : ''}</p>
            <Link className="pill-btn" href={t.href} onClick={() => openPlayer(false)}>{t.episode ? 'Ver o episódio' : 'Ler o artigo'}</Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
