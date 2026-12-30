'use client';
import { useEffect, useRef } from 'react';

export function FioNota({ nota, autor }: { nota: string; autor: string }) {
  const ref = useRef<HTMLElement>(null);
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const note = ref.current;
    const hero = note?.closest<HTMLElement>('.r-hero');
    const heading = hero?.querySelector('h1');
    if (!heading || !hero || !note) return;
    function draw() {
      note.style.marginTop = '';
      const last = heading.lastChild;
      if (last?.nodeType !== Node.TEXT_NODE || !last.textContent || !matchMedia('(min-width:900px)').matches) return;
      const range = document.createRange();
      range.setStart(last, last.textContent.length - 1);
      range.setEndAfter(last);
      const end = range.getBoundingClientRect();
      const base = hero.getBoundingClientRect();
      const y = end.top + end.height / 2;
      note.style.marginTop = Math.max(0, y - note.getBoundingClientRect().top) + 'px';
      const x = end.right - base.left + 4;
      line.current?.setAttribute('d', `M${x} ${y - base.top} H${note.getBoundingClientRect().right - base.left}`);
      dot.current?.setAttribute('cx', String(x));
      dot.current?.setAttribute('cy', String(y - base.top));
    }
    const observer = new ResizeObserver(draw);
    observer.observe(heading);
    observer.observe(hero);
    document.fonts.addEventListener('loadingdone', draw);
    return () => { observer.disconnect(); document.fonts.removeEventListener('loadingdone', draw); };
  }, [nota, autor]);
  return <>
    <aside ref={ref} className="nota-abertura"><p>{nota}</p>{autor && <small>{autor}</small>}</aside>
    <svg className="fio" aria-hidden="true"><path ref={line} /><circle ref={dot} r="4" /></svg>
  </>;
}
