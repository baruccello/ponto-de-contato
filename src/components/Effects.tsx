'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

type Row = { title: string; slug: string; theme: string; by?: string; photo?: string };
type Props = { themes: { slug: string; name: string }[]; latest: Row[]; labels: { about: string }; listen?: boolean };

let lenis: Lenis | null = null;
const reducedMq = () => (typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null);
const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const fold = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
const $ = <E extends Element = HTMLElement>(s: string) => document.querySelector(s) as E | null;
const scrollTop = () => (lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0));

function progressValue() {
  const reader = $('.reader'), body = reader?.querySelector('.r-body');
  const end = body ? body.getBoundingClientRect().bottom + scrollY : document.documentElement.scrollHeight;
  const max = end - innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}

export function SiteEffects({ themes, latest, labels, listen }: Props) {
  const router = useRouter();
  const path = usePathname();

  // rolagem suave e barra de progresso
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduced = reducedMq()?.matches;
    let tick: ((t: number) => void) | null = null;
    if (!reduced && !lenis) {
      lenis = new Lenis({ lerp: 0.16 });
      lenis.on('scroll', () => ScrollTrigger.update());
      tick = t => lenis!.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    const meter = $('#progress');
    const paint = () => { if (meter) meter.style.transform = `scaleX(${progressValue()})`; };
    addEventListener('scroll', paint, { passive: true });
    addEventListener('resize', paint);
    return () => {
      removeEventListener('scroll', paint); removeEventListener('resize', paint);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy(); lenis = null;
    };
  }, []);

  // a cada página: volta ao topo e fecha painéis
  useEffect(() => {
    const d = $<HTMLDialogElement>('#dialog');
    if (d?.open) d.close();
    if (!location.hash) scrollTop();
    else setTimeout(() => { const el = document.getElementById(location.hash.slice(1)); if (el) { if (lenis) lenis.scrollTo(el, { offset: -innerHeight * 0.3, immediate: true, force: true }); else el.scrollIntoView({ block: 'center' }); } }, 60);
    const meter = $('#progress'); if (meter) { meter.style.display = path === '/' || path.startsWith('/artigo/') ? '' : 'none'; meter.style.transform = `scaleX(${progressValue()})`; }
  }, [path]);

  // cabeçalho do início: branco sólido no topo, levemente translúcido ao rolar
  useEffect(() => {
    const header = $('header'); if (!header) return;
    const paint = () => { header.style.backgroundColor = path === '/' ? `rgb(var(--header-rgb) / ${(1 - 0.12 * Math.min(1, scrollY / 180)).toFixed(3)})` : ''; };
    paint(); addEventListener('scroll', paint, { passive: true });
    return () => removeEventListener('scroll', paint);
  }, [path]);

  useEffect(() => {
    const dialog = $<HTMLDialogElement>('#dialog')!, scrim = $('#scrim')!, heading = $('#dialog-title')!, body = $('#dialog-body')!;
    const reduced = reducedMq();
    const show = (title: string, html: string, accent?: string) => {
      heading.textContent = title; body.innerHTML = html;
      dialog.style.setProperty('--accent', accent || 'var(--black)'); scrim.style.setProperty('--accent', accent || 'var(--black)');
      if (!dialog.open) { document.documentElement.style.setProperty('--sbw', `${Math.max(0, window.innerWidth - document.body.clientWidth)}px`); dialog.show(); scrim.hidden = false; (dialog.querySelector('.dialog-head button') as HTMLElement)?.focus(); if (!reduced?.matches) gsap.fromTo(body, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out', clearProps: 'all' }); }
      else (dialog.querySelector('.dialog-head button') as HTMLElement).focus();
      dialog.scrollTop = 0;
    };
    // bolinha com a foto (ou a inicial) e o nome curto de quem escreveu
    const by = (a: Row) => a.by
      ? `<span class="by-mini"><span class="ava"${a.photo ? ` style="background-image:url('${esc(a.photo.replace(/['()\\\s]/g, c => '%' + c.charCodeAt(0).toString(16)))}')"` : ''}>${a.photo ? '' : esc((a.by.match(/\p{L}/u) || ['?'])[0].toUpperCase())}</span><span>${esc(a.by)}</span></span>`
      : '';
    const rows = (items: Row[]) => items.map(a => `<a class="row" href="/artigo/${esc(a.slug)}"><span>${esc(a.title)}${by(a)}</span><small>${esc(a.theme)}</small></a>`).join('');
    const onClose = () => { scrim.hidden = true; };
    scrim.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    scrim.addEventListener('click', () => dialog.close());
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape' && dialog.open) dialog.close(); };
    document.addEventListener('keydown', onEsc);
    dialog.addEventListener('close', onClose);

    const actions: Record<string, () => void> = {
      top: () => { if (lenis) lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: reduced?.matches ? 'auto' : 'smooth' }); },
      menu: () => show('Temas', '<nav class="menu-list" aria-label="Temas">' + themes.map(t => `<a class="row" href="/${esc(t.slug)}" style="--c:var(--${esc(t.slug)})"><i aria-hidden="true"></i><span>${esc(t.name)}</span></a>`).join('') + (listen ? '<a class="row" href="/ouvir"><i aria-hidden="true" style="background:currentColor;clip-path:polygon(0 0,100% 50%,0 100%)"></i><span>Ouvir</span></a>' : '') + `<a class="row" href="/sobre"><span>${esc(labels.about)}</span></a></nav>`),
      search: () => {
        show('Buscar', '<input class="field" id="query" type="search" placeholder="Título, tema ou palavra" aria-label="Buscar por título, tema ou palavra do texto" autocomplete="off"><div id="results" aria-live="polite"></div>');
        const field = $<HTMLInputElement>('#query')!, results = $('#results')!;
        let timer: any, seq = 0;
        const update = () => {
          const term = fold(field.value);
          if (!term) { results.innerHTML = rows(latest); return; }
          const my = ++seq;
          fetch(`/api/search?q=${encodeURIComponent(term)}`).then(r => r.json()).then((found: Row[]) => {
            if (my !== seq) return;
            results.innerHTML = found.length ? rows(found) : '<p class="empty">Nenhum artigo encontrado.</p>';
          }).catch(() => { results.innerHTML = '<p class="empty">Não foi possível buscar agora.</p>'; });
        };
        field.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 200); });
        update(); field.focus();
      }
    };
    const roles: Record<string, string> = { autor: 'Autoria', original: 'Autor original', tradutor: 'Tradução' };
    const initial = (n: string) => (n.match(/\p{L}/u) || ['?'])[0].toUpperCase();
    const person = (raw: string) => {
      let p: any = null; try { p = raw ? JSON.parse(raw) : null; } catch {}
      const ava = p ? `<span class="ava"${p.photo ? ` style="background-image:url(${esc(p.photo)})"` : ''}>${p.photo ? '' : esc(initial(p.name))}</span>` : '<span class="ava empty" aria-hidden="true"></span>';
      const html = p
        ? `<div class="person">${ava}<div><h3>${esc(p.name)}</h3><p class="role">${roles[p.role] || 'Autoria'}</p></div></div>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}${p.credit ? `<p class="credit">Foto: ${esc(p.credit)}</p>` : ''}`
        : `<div class="person">${ava}<div><h3>Autoria a definir</h3></div></div><p>Quando o autor for cadastrado no admin, o nome, a foto e a apresentação aparecem aqui.</p>`;
      show('Sobre quem escreve', html, ($('.reader') as HTMLElement | null)?.style.getPropertyValue('--theme') || '');
    };

    const onClick = (event: MouseEvent) => {
      const t = event.target as HTMLElement;
      if (t.closest('.rail.dragging')) { event.preventDefault(); return; }
      const skip = t.closest('.skip'); if (skip) { event.preventDefault(); $('#conteudo')?.focus(); return; }
      const mark = t.closest('[data-note], [data-back]') as HTMLElement | null;
      if (mark) {
        const goal = $(mark.dataset.note ? `#nota-${mark.dataset.note}` : `#ref-${mark.dataset.back}`);
        if (goal) { if (lenis) lenis.scrollTo(goal, { offset: -innerHeight * 0.4 }); else goal.scrollIntoView({ block: 'center', behavior: reduced?.matches ? 'auto' : 'smooth' }); goal.focus({ preventScroll: true }); }
        return;
      }
      const who = t.closest('[data-person]') as HTMLElement | null; if (who) { person(who.dataset.person || ''); return; }
      const link = t.closest('a[href]') as HTMLAnchorElement | null;
      if (link && dialog.open && dialog.contains(link)) dialog.close();
      if (link && link.getAttribute('href') === path && !link.hash && !event.metaKey && !event.ctrlKey) { event.preventDefault(); if (lenis) lenis.scrollTo(0); else scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const href = (t.closest('[data-href]') as HTMLElement | null)?.dataset.href;
      const dest = link?.getAttribute('href') || href || '';
      if (dest.startsWith('/artigo/') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !reduced?.matches) {
        event.preventDefault();
        const card = t.closest('.card, .hero') as HTMLElement | null;
        card?.classList.add('opening');
        router.push(dest);
        return;
      }
      if (href && !link) { router.push(href); return; }
      // com a narração aberta, nenhum link interno pode recarregar a página, senão o áudio para
      if (link && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !link.target && !link.hasAttribute('download')
        && document.body.classList.contains('has-audio') && /^\/(?!\/|admin|uploads|api|podcast)/.test(dest) && !dest.startsWith('/#')) {
        event.preventDefault(); router.push(dest); return;
      }
      const target = t.closest('[data-action]') as HTMLElement | null;
      if (!target) return;
      const fn = actions[target.dataset.action || '']; if (fn) { event.preventDefault(); fn(); }
    };
    const onDialogClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    };
    document.addEventListener('click', onClick);
    dialog.addEventListener('click', onDialogClick);
    return () => { document.removeEventListener('keydown', onEsc); document.removeEventListener('click', onClick); dialog.removeEventListener('click', onDialogClick); dialog.removeEventListener('close', onClose); };
  }, [themes, latest, labels, listen, path, router]);

  return null;
}

/** Entrada e movimento do destaque da página inicial. */
export function HeroFx() {
  useEffect(() => {
    const reduced = reducedMq()?.matches; if (reduced) return;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const hero = $('.hero'); if (!hero) return;
    const ctx = gsap.context(() => {
      gsap.from('.plaque', { y: 36, opacity: 0, duration: 0.55, ease: 'power3.out', delay: 0.05, clearProps: 'all' });
      gsap.from('.plaque > *', { y: 18, opacity: 0, duration: 0.45, ease: 'power3.out', delay: 0.12, stagger: 0.04, clearProps: 'all' });
      gsap.from('.hero-media', { opacity: 0, duration: 0.6, ease: 'power2.out', clearProps: 'all' });
      gsap.fromTo('.hero-media img', { scale: 1.08, yPercent: -1 }, { scale: 1.08, yPercent: 3.5, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top 15%', end: 'bottom top', scrub: true } });
      // limpa só o que a animação mexeu: 'all' apagaria também a cor do artigo (--theme) escrita no próprio cartão
      gsap.from('.shelf .card', { y: 28, opacity: 0, duration: 0.4, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.shelf', start: 'top 90%' } });
    });
    let off = () => {};
    if (fine) {
      const dx = gsap.quickTo('.drift', 'x', { duration: 0.55, ease: 'power3' }), dy = gsap.quickTo('.drift', 'y', { duration: 0.55, ease: 'power3' });
      gsap.set('.drift', { scale: 1.025 });
      const move = (e: PointerEvent) => { const r = hero.getBoundingClientRect(); dx((0.5 - (e.clientX - r.left) / r.width) * 16); dy((0.5 - (e.clientY - r.top) / r.height) * 10); };
      const leave = () => { dx(0); dy(0); };
      hero.addEventListener('pointermove', move as any); hero.addEventListener('pointerleave', leave);
      off = () => { hero.removeEventListener('pointermove', move as any); hero.removeEventListener('pointerleave', leave); };
    }
    return () => { ctx.revert(); off(); };
  }, []);
  return null;
}

/** Página de tema: setas, arraste e lista completa. */
export function RailFx({ tog0, tog1 }: { tog0: string; tog1: string }) {
  useEffect(() => {
    const rail = $('#rail'), prev = $<HTMLButtonElement>('#prev'), next = $<HTMLButtonElement>('#next'), toggle = $<HTMLButtonElement>('#toggle-all'), index = $('#index');
    if (!rail || !prev || !next || !toggle || !index) return;
    const reduced = reducedMq()?.matches;
    const update = () => { prev.disabled = rail.scrollLeft <= 4; next.disabled = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 4; };
    const step = (d: number) => { const first = rail.querySelector('.card') as HTMLElement | null; if (first) rail.scrollBy({ left: d * (first.offsetWidth + 18), behavior: reduced ? 'auto' : 'smooth' }); };
    const onPrev = () => step(-1), onNext = () => step(1);
    prev.addEventListener('click', onPrev); next.addEventListener('click', onNext);
    rail.addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update();
    let drag: { x: number; left: number } | null = null, dragged = false;
    const down = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, left: rail.scrollLeft }; dragged = false; };
    const move = (e: PointerEvent) => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 6) { dragged = true; rail.classList.add('dragging'); } if (dragged) rail.scrollLeft = drag.left - d; };
    const up = () => { drag = null; rail.classList.remove('dragging'); };
    const noDrag = (e: Event) => e.preventDefault();
    // soltar o mouse depois de arrastar não abre o artigo
    const noClick = (e: Event) => { if (!dragged) return; e.preventDefault(); e.stopPropagation(); dragged = false; };
    rail.addEventListener('click', noClick, true);
    rail.addEventListener('pointerdown', down as any); addEventListener('pointermove', move as any); addEventListener('pointerup', up); rail.addEventListener('dragstart', noDrag);
    const onToggle = () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      (toggle.querySelector('span') as HTMLElement).textContent = open ? tog0 : tog1;
      index.hidden = !open; ScrollTrigger.refresh(); lenis?.resize();
      if (!open) return;
      if (!reduced) gsap.from(index.children, { y: 30, opacity: 0, duration: 0.4, stagger: 0.04, ease: 'power3.out', clearProps: 'all' });
      const h = ($('header') as HTMLElement).offsetHeight + 16;
      if (lenis) lenis.scrollTo(toggle, { offset: -h, duration: 0.6 }); else scrollBy({ top: toggle.getBoundingClientRect().top - h, behavior: reduced ? 'auto' : 'smooth' });
    };
    toggle.addEventListener('click', onToggle);
    const ctx = reduced ? null : gsap.context(() => {
      gsap.from('.theme-head > *', { y: 10, opacity: 0, duration: 0.25, stagger: 0.02, ease: 'power3.out', clearProps: 'all' });
      gsap.from(rail.children, { opacity: 0, duration: 0.25, stagger: 0.02, ease: 'power2.out', clearProps: 'opacity', onComplete: update });
    });
    return () => {
      prev.removeEventListener('click', onPrev); next.removeEventListener('click', onNext); rail.removeEventListener('scroll', update); removeEventListener('resize', update);
      rail.removeEventListener('pointerdown', down as any); removeEventListener('pointermove', move as any); removeEventListener('pointerup', up); rail.removeEventListener('dragstart', noDrag); rail.removeEventListener('click', noClick, true);
      toggle.removeEventListener('click', onToggle); ctx?.revert();
    };
  }, [tog0, tog1]);
  return null;
}

/** Leitura: capa estática no topo; ao descer, a foto fica fixa atrás do texto. */
export function ReaderFx() {
  useEffect(() => {
    const reader = $('.reader') as HTMLElement | null; if (!reader) return;
    document.body.classList.add('reading');
    reader.classList.add('still');
    const header = reader.querySelector('header') as HTMLElement, body = reader.querySelector('.r-body') as HTMLElement;
    if (!header || !body) return;
    // o cabeçalho sai ao descer, para não disputar com o texto, e volta assim que o leitor sobe
    let lastY = scrollY;
    const onScroll = () => {
      reader.classList.toggle('reading-body', body.getBoundingClientRect().top < innerHeight * 0.55);
      if (scrollY < 160) header.classList.remove('away');
      else if (Math.abs(scrollY - lastY) > 8) header.classList.toggle('away', scrollY > lastY);
      if (Math.abs(scrollY - lastY) > 8) lastY = scrollY;
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    return () => { removeEventListener('scroll', onScroll); document.body.classList.remove('reading'); };
  }, []);
  return null;
}
