'use client';
import { useEffect, useRef } from 'react';
// Fio que sai do último caractere do título e chega à nota (fio-exemplo.html).
export function FioNota({ nota, autor }: { nota: string; autor: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const abertura = ref.current?.closest('.r-hero') as HTMLElement | null;
    const titulo = abertura?.querySelector('h1');
    const notaEl = ref.current;
    if (!abertura || !titulo || !notaEl) return;
    const texto = titulo.textContent?.trim() || '';
    const corte = texto.lastIndexOf(' ') + 1;
    const ultima = document.createElement('span');
    ultima.className = 'ultima';
    ultima.textContent = texto.slice(corte);
    const ancora = document.createElement('span');
    ancora.className = 'ancora';
    ancora.setAttribute('aria-hidden', 'true');
    ultima.append(ancora);
    titulo.replaceChildren(texto.slice(0, corte), ultima);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'fio');
    svg.setAttribute('aria-hidden', 'true');
    const linha = document.createElementNS(NS, 'path');
    const ponto = document.createElementNS(NS, 'circle');
    ponto.setAttribute('r', '4');
    svg.append(linha, ponto);
    abertura.append(svg);
    const celular = matchMedia('(max-width: 899px)');
    let quadro = 0;
    function desenhar() {
      notaEl!.style.marginTop = '';
      const base = abertura!.getBoundingClientRect();
      const a = ancora.getBoundingClientRect();
      const x = a.left - base.left + 4;
      const y = Math.round(a.top - base.top) + 0.5;
      if (!celular.matches) {
        const n = notaEl!.getBoundingClientRect();
        notaEl!.style.marginTop = Math.max(0, y - (n.top - base.top)) + 'px';
      }
      const n = notaEl!.getBoundingClientRect();
      const esquerda = n.left - base.left;
      const direita = n.right - base.left;
      const topo = Math.round(n.top - base.top) + 0.5;
      linha.setAttribute('d', celular.matches ? `M${x} ${y} H${x + 10} V${topo} H${esquerda}` : `M${x} ${y} H${direita}`);
      ponto.setAttribute('cx', String(x));
      ponto.setAttribute('cy', String(y));
    }
    const redesenhar = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(desenhar); };
    const ro = new ResizeObserver(redesenhar);
    ro.observe(abertura);
    document.fonts.ready.then(redesenhar);
    return () => { ro.disconnect(); svg.remove(); };
  }, []);
  return <aside ref={ref} className="nota-abertura"><p>{nota}</p><small>{autor}</small></aside>;
}
