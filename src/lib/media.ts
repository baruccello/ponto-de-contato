/** Os quatro cortes da foto: em cima à esquerda, em cima à direita, embaixo à esquerda e embaixo à direita. */
export const CUTS = ['tl', 'tr', 'bl', 'br'] as const;
export type Cut = (typeof CUTS)[number];
export type Media = { openingNote?: string; noteAuthor?: string; cut?: Cut; audio?: string; dur?: number; size?: number };
export const isCut = (v: unknown): v is Cut => (CUTS as readonly string[]).includes(String(v));
