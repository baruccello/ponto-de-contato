// Ajuda de revisão do editor: colar sem perder a formatação, aspas curvas e traços, e avisos de leitura.

const OPENS = /[\s([{—–\-/“‘«]/;
const BLOCKS = /^(P|H[1-6]|LI|BLOCKQUOTE|UL|OL|DIV|TABLE|TBODY|TR|TD|SECTION|ARTICLE)$/;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Aspa certa conforme o que vem antes dela. */
export function curly(ch, prev) {
  const open = !prev || OPENS.test(prev);
  return ch === '"' ? (open ? '“' : '”') : open ? '‘' : '’';
}
const dashes = s => s
  .replace(/(\d{1,3}:\d{1,3})-(?=\d)/g, '$1–')   // versículos: 4:20–22
  .replace(/(\S) (?:-|--) (?=\S)/g, '$1 — ');     // hífen usado como travessão

/** Corrige um texto simples (título, subtítulo). */
export function fixText(text, prev = '') {
  let out = '';
  for (const ch of dashes(text)) out += ch === '"' || ch === "'" ? curly(ch, out.slice(-1) || prev) : ch;
  return out;
}
/** Nós de texto de um bloco, sem figuras e sem números de nota. */
function textNodes(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeType === 1 ? (n.matches('.fig,.fig-row,.fn') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT });
  const list = []; let n; while ((n = w.nextNode())) list.push(n);
  return list;
}
const textBlocks = root => [...root.querySelectorAll('p,h2,h3,li,cite')].filter(e => !e.closest('.fig,.fig-row'));

/** Corrige aspas e traços dentro do editor. Devolve quantos sinais mudaram. */
export function fixElement(root) {
  let count = 0;
  const found = textBlocks(root);
  for (const b of found.length ? found : [root]) {
    let prev = '';
    for (const n of textNodes(b)) {
      const old = n.nodeValue, now = fixText(old, prev);
      if (now !== old) { for (let i = 0; i < old.length; i++) if (/["']/.test(old[i])) count++; count += (now.match(/[–—]/g) || []).length - (old.match(/[–—]/g) || []).length; n.nodeValue = now; }
      if (now) prev = now.slice(-1);
    }
  }
  return count;
}

const excerpt = s => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > 70 ? t.slice(0, 70).replace(/\s\S*$/, '') + '…' : t; };

/** O que o editor não corrige sozinho: precisa da decisão de quem escreve. */
export function reviewElement(root) {
  const out = [];
  const paras = textBlocks(root).filter(b => b.tagName !== 'CITE');
  let words = 0;
  for (const b of paras) {
    const t = fixText(textNodes(b).map(n => n.nodeValue).join(''));
    const w = (t.match(/\S+/g) || []).length; words += w;
    const open = (t.match(/“/g) || []).length, shut = (t.match(/”/g) || []).length;
    if (open !== shut) { const at = open > shut ? t.lastIndexOf('“') : t.indexOf('”'); out.push({ el: b, title: open > shut ? 'Aspas que abrem e não fecham' : 'Aspas que fecham sem abrir', text: excerpt(t.slice(open > shut ? at : Math.max(0, at - 50))) }); }
    if (b.tagName === 'P' && !b.closest('blockquote') && w > 110) out.push({ el: b, title: `Parágrafo longo (${w} palavras). Se couber, divida em dois`, text: excerpt(t) });
  }
  if (words > 450 && !root.querySelector('h2')) out.push({ el: null, title: `Texto de ${words} palavras sem intertítulo`, text: 'Selecione uma frase curta e clique em Intertítulo, na barra de formatação.' });
  return out;
}

/** Limpa o que foi colado do Word, do Google Docs ou de um site: mantém itálico, negrito, títulos, listas, citações e links. */
export function cleanPaste(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const inline = (n, skip = {}) => {
    if (n.nodeType === 3) return esc(n.nodeValue.replace(/[\r\n\t]+/g, ' '));
    if (n.nodeType !== 1 || /^(STYLE|SCRIPT|META|LINK|TITLE|IMG|O:P)$/.test(n.tagName)) return '';
    if (n.tagName === 'BR') return '<br>';
    const st = n.style, weight = st.fontWeight;
    const it = !skip.i && (st.fontStyle ? st.fontStyle === 'italic' : /^(I|EM)$/.test(n.tagName));
    // o Google Docs envolve tudo em <b style="font-weight:normal">
    const bo = !skip.b && (weight ? weight === 'bold' || +weight >= 600 : /^(B|STRONG)$/.test(n.tagName));
    let s = [...n.childNodes].map(c => inline(c, { i: skip.i || it, b: skip.b || bo })).join('');
    if (!s.trim()) return s;
    if (n.tagName === 'A' && /^https?:/i.test(n.getAttribute('href') || '')) s = `<a href="${esc(n.getAttribute('href'))}">${s}</a>`;
    if (bo) s = `<strong>${s}</strong>`;
    if (it) s = `<em>${s}</em>`;
    return s;
  };
  const out = []; let run = '';
  const flush = () => { const s = run.replace(/^(\s|<br>)+|(\s|<br>)+$/g, ''); if (s) out.push(`<p>${s}</p>`); run = ''; };
  const hasBlock = n => [...n.children].some(c => BLOCKS.test(c.tagName) || hasBlock(c));
  const walk = n => {
    if (n.nodeType === 1 && BLOCKS.test(n.tagName)) {
      flush();
      if (/^(UL|OL)$/.test(n.tagName)) { const t = n.tagName.toLowerCase(), li = [...n.querySelectorAll('li')].map(l => inline(l).trim()).filter(Boolean); if (li.length) out.push(`<${t}>${li.map(l => `<li>${l}</li>`).join('')}</${t}>`); return; }
      if (/^H[1-6]$/.test(n.tagName)) { const s = inline(n, { b: true }).trim(); if (s) out.push(`<h2>${s}</h2>`); return; }
      if (n.tagName === 'BLOCKQUOTE') { const p = hasBlock(n) ? [...n.querySelectorAll('p')] : [n], s = p.map(x => inline(x, { i: true }).trim()).filter(Boolean); if (s.length) out.push(`<blockquote>${s.map(x => `<p>${x}</p>`).join('')}</blockquote>`); return; }
      n.childNodes.forEach(walk); flush(); return;
    }
    if (n.nodeType === 1 && hasBlock(n)) { n.childNodes.forEach(walk); return; }
    run += inline(n);
  };
  doc.body.childNodes.forEach(walk); 
  const blocks = out.length; flush();
  // um trecho sem parágrafos entra no meio da frase, sem quebrar a linha
  if (!blocks && out.length === 1) return out[0].replace(/^<p>|<\/p>$/g, '');
  return out.join('');
}
