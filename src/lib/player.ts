'use client';
// Um único elemento de áudio para o site inteiro: a narração continua ao trocar de página,
// ao sair da aba e com a tela do celular bloqueada.
import { useSyncExternalStore } from 'react';
import type { Track } from './track';

type State = { track: Track | null; playing: boolean; loading: boolean; error: boolean; time: number; dur: number; rate: number; open: boolean };
const initial: State = { track: null, playing: false, loading: false, error: false, time: 0, dur: 0, rate: 1, open: false };
export const RATES = [1, 1.25, 1.5, 2, 0.8];

let state = initial;
const subs = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; subs.forEach(f => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const usePlayer = () => useSyncExternalStore(subscribe, () => state, () => initial);

let el: HTMLAudioElement | null = null;
let resumeAt = 0, savedAt = 0;

const key = (id: string) => 'pdc:audio:' + id;
const readPos = (id: string) => { try { return Number(localStorage.getItem(key(id))) || 0; } catch { return 0; } };
const writePos = (id: string, t: number) => { try { if (t > 5) localStorage.setItem(key(id), String(Math.floor(t))); else localStorage.removeItem(key(id)); } catch {} };
const save = () => { if (state.track && el && !resumeAt && !el.ended) writePos(state.track.id, el.currentTime); };

function lockScreen(track: Track | null) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  if (!track) { navigator.mediaSession.metadata = null; return; }
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title, artist: 'Ponto de Contato', album: track.theme,
    artwork: track.cover ? [{ src: new URL(track.cover, location.href).href }] : []
  });
}
function position() {
  if (!el || !('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
  if (!isFinite(el.duration) || el.duration <= 0) return;
  try { navigator.mediaSession.setPositionState({ duration: el.duration, playbackRate: el.playbackRate, position: Math.min(el.currentTime, el.duration) }); } catch {}
}

function audio() {
  if (el) return el;
  const a = (el = new Audio());
  a.preload = 'metadata';
  const meta = () => {
    if (isFinite(a.duration) && a.duration > 0) set({ dur: a.duration });
    if (resumeAt) { a.currentTime = resumeAt < (a.duration || Infinity) - 10 ? resumeAt : 0; resumeAt = 0; }
    position();
  };
  a.addEventListener('loadedmetadata', meta);
  a.addEventListener('durationchange', meta);
  a.addEventListener('play', () => set({ playing: true, error: false }));
  a.addEventListener('pause', () => { set({ playing: false, loading: false }); save(); });
  a.addEventListener('waiting', () => set({ loading: true }));
  a.addEventListener('playing', () => { set({ loading: false }); position(); });
  a.addEventListener('canplay', () => set({ loading: false }));
  a.addEventListener('seeked', position);
  a.addEventListener('ratechange', position);
  a.addEventListener('timeupdate', () => {
    if (resumeAt) return;
    set({ time: a.currentTime });
    if (Math.abs(a.currentTime - savedAt) > 5) { savedAt = a.currentTime; save(); }
  });
  a.addEventListener('ended', () => { if (state.track) writePos(state.track.id, 0); set({ playing: false, time: 0 }); });
  a.addEventListener('error', () => { if (a.getAttribute('src')) set({ error: true, playing: false, loading: false }); });
  addEventListener('pagehide', save);

  if ('mediaSession' in navigator) {
    const on = (action: MediaSessionAction, fn: MediaSessionActionHandler) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch {} };
    on('play', () => { a.play().catch(() => {}); });
    on('pause', () => a.pause());
    on('seekbackward', () => skip(-15));
    on('seekforward', () => skip(30));
    on('seekto', d => { if (d.seekTime != null) seek(d.seekTime); });
  }
  return a;
}

/** Precisa ser chamado direto do toque do leitor, para o celular liberar o som. */
export function play(track: Track, from?: number) {
  const a = audio();
  if (state.track?.src !== track.src || state.error) {
    save();
    const start = from ?? readPos(track.id);
    resumeAt = start; savedAt = start;
    a.src = track.src;
    a.defaultPlaybackRate = a.playbackRate = state.rate;
    set({ track, time: start, dur: track.dur, error: false, loading: true });
    lockScreen(track);
  } else if (from != null) seek(from);
  a.play().catch(err => { if (err?.name !== 'AbortError') set({ playing: false, loading: false }); });
}
export function toggle(track?: Track) {
  const t = track || state.track; if (!t) return;
  if (state.track?.src === t.src && state.playing) audio().pause(); else play(t);
}
export function seek(to: number) {
  const a = audio(), t = Math.max(0, Math.min(to, state.dur || to));
  if (a.readyState === 0) resumeAt = t; else a.currentTime = t;
  set({ time: t });
}
export function skip(d: number) { seek(state.time + d); }
export function nextRate() {
  const rate = RATES[(RATES.indexOf(state.rate) + 1) % RATES.length];
  const a = audio(); a.defaultPlaybackRate = a.playbackRate = rate;
  set({ rate });
}
export const openPlayer = (open: boolean) => set({ open });
export function close() {
  if (el) { save(); el.pause(); el.removeAttribute('src'); el.load(); }
  resumeAt = 0;
  lockScreen(null);
  set({ track: null, playing: false, loading: false, error: false, time: 0, dur: 0, open: false });
}
