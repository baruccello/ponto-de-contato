import sanitizeHtml from 'sanitize-html';
import * as cheerio from 'cheerio';

export const WPM = 200;

export const stripTags = (html: string) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
export const wordsIn = (html: string) => (String(html || '').replace(/<figure[\s\S]*?<\/figure>/gi, ' ').replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length;
export const readMin = (html: string) => Math.max(1, Math.round(wordsIn(html) / WPM));

const FIG_CLASSES = ['fig', 'fig-text', 'fig-side', 'fig-cell', 'wide', 'left', 'sz-p', 'sz-m', 'sz-g'];

/** Limpa o HTML escrito no editor. Só entra o que o site sabe exibir. */
export function sanitizeBody(html: string): string {
  return sanitizeHtml(String(html || ''), {
    allowedTags: ['p', 'h2', 'h3', 'blockquote', 'cite', 'em', 'strong', 'b', 'i', 'mark', 'a', 'br', 'ul', 'ol', 'li', 'figure', 'figcaption', 'img', 'div', 'span', 'button'],
    allowedAttributes: {
      a: ['href', 'rel', 'target'],
      img: ['src', 'alt', 'loading', 'style'],
      figure: ['class', 'data-fig'],
      div: ['class', 'tabindex', 'role', 'aria-label'],
      span: ['class'],
      mark: ['class'],
      button: ['type', 'class', 'data-nid']
    },
    allowedClasses: {
      figure: FIG_CLASSES, mark: ['grifo'], div: ['fig-card', 'fig-scroll', 'fig-row'], span: ['cap', 'credit'], button: ['fn']
    },
    allowedStyles: { img: { '--min': [/^\d{2,4}px$/] } },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tag, attribs) => ({ tagName: 'a', attribs: { ...attribs, rel: 'noopener noreferrer', ...(attribs.href && /^https?:/i.test(attribs.href) ? { target: '_blank' } : {}) } }),
      button: (tag, attribs) => ({ tagName: 'button', attribs: { type: 'button', class: 'fn', ...(attribs['data-nid'] ? { 'data-nid': attribs['data-nid'].replace(/[^a-z0-9_-]/gi, '').slice(0, 40) } : {}) } })
    },
    exclusiveFilter: f => f.tag === 'img' && !/^(https:\/\/|\/)/.test(f.attribs.src || '')
  });
}

/** Limpa trechos curtos (notas e leituras): só formatação simples e links. */
export function sanitizeInline(html: string): string {
  return sanitizeHtml(String(html || ''), {
    allowedTags: ['em', 'strong', 'i', 'b', 'a', 'br'],
    allowedAttributes: { a: ['href', 'rel', 'target'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    transformTags: { a: (t, a) => ({ tagName: 'a', attribs: { ...a, rel: 'noopener noreferrer', target: '_blank' } }) }
  });
}

export type NoteItem = { n: number; html: string };

/** Numera as notas na ordem em que aparecem e devolve o texto pronto para exibir. */
export function renderBody(html: string, notes: Record<string, string>): { html: string; notes: NoteItem[] } {
  const $ = cheerio.load(`<div id="root">${html}</div>`, null, false);
  const list: NoteItem[] = [];
  $('#root button.fn').each((_, el) => {
    const nid = $(el).attr('data-nid') || '';
    const text = notes?.[nid];
    if (!text) { $(el).remove(); return; }
    const n = list.length + 1;
    list.push({ n, html: sanitizeInline(text) });
    $(el).replaceWith(`<button type="button" class="fn" id="ref-${n}" data-note="${n}" aria-label="Nota ${n}">${n}</button>`);
  });
  const first = $('#root').children('p').first();
  first.addClass('opening');
  return { html: $('#root').html() || '', notes: list };
}

/** Divide o texto em blocos de primeiro nível. */
function blocks(html: string): { html: string; words: number; heading: boolean }[] {
  const $ = cheerio.load(`<div id="root">${html}</div>`, null, false);
  return $('#root').children().toArray().map(el => {
    const h = $.html(el);
    return { html: h, words: wordsIn(h), heading: /^h[1-6]$/i.test((el as any).tagName || '') };
  });
}

/** Corta o texto depois de pct% das palavras (no fim do primeiro bloco que não seja título). */
export function splitAt(html: string, pct: number): { before: string; after: string } {
  const bs = blocks(html);
  const total = bs.reduce((s, b) => s + b.words, 0) || 1;
  let acc = 0, cut = bs.length - 1;
  for (let i = 0; i < bs.length; i++) {
    acc += bs[i].words;
    if (!bs[i].heading && acc / total >= pct / 100) { cut = i; break; }
  }
  return { before: bs.slice(0, cut + 1).map(b => b.html).join(''), after: bs.slice(cut + 1).map(b => b.html).join('') };
}

export const slugify = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'artigo';
