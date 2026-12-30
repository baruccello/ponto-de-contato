import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import data from './texts-data.json';
import { one } from './db';

export type TextDef = { id: string; g: string; l: string; def: string; m: boolean; th?: string };
export const TEXT_DEFS = data as TextDef[];
export const TEXT_DEFAULTS: Record<string, string> = Object.fromEntries(TEXT_DEFS.map(d => [d.id, d.def]));
export const ARTICLE_GROUP = 'Leitura do artigo';

export const getTextOverrides = cache(unstable_cache(async (): Promise<Record<string, string>> => {
  const r = await one<{ value: Record<string, string> }>("select value from app_setting where key = 'texts'");
  return r?.value || {};
}, ['public-texts'], { tags: ['public-texts'], revalidate: 300 }));

/** Devolve a função T(id) com os textos já mesclados com o que o dono editou. */
export const getT = cache(async () => {
  const o = await getTextOverrides();
  return (id: string) => (o[id] != null ? o[id] : TEXT_DEFAULTS[id] ?? '');
});
export type T = Awaited<ReturnType<typeof getT>>;
