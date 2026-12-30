import type { ArticleSummary } from './content';
import type { Cut } from './media';
import { hexToRgb, inkFor } from './colors';

/** O que o player precisa saber de um artigo narrado. */
export type Track = { id: string; href: string; title: string; synopsis: string; theme: string; cover: string; focus: string; color: string; ink: string; cut: Cut; src: string; dur: number; episode: boolean };

export function toTrack(a: ArticleSummary, themeName: string, color: string): Track {
  return { id: a.id, href: `/artigo/${a.slug}`, title: a.title, synopsis: a.synopsis, theme: themeName, cover: a.coverUrl, focus: a.coverFocus, color, ink: inkFor(hexToRgb(color)), cut: a.cut, src: a.audio, dur: a.audioDur, episode: a.type === 'Episódio' };
}

export const minutes = (sec: number) => (sec > 0 ? Math.max(1, Math.round(sec / 60)) : 0);
export function clock(sec: number) {
  const s = Math.max(0, Math.floor(sec || 0)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
}
