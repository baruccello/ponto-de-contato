'use client';
import { useState } from 'react';

export function ShareBar({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.origin + path : path;
  const text = encodeURIComponent(`${title} — Ponto de Contato`);
  const link = encodeURIComponent(url);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch {}
  }
  return (
    <div className="share-bar" aria-label="Compartilhar este artigo">
      <span>Compartilhar</span>
      <a href={`https://wa.me/?text=${text}%20${link}`} target="_blank" rel="noreferrer">WhatsApp</a>
      <a href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`} target="_blank" rel="noreferrer">X</a>
      <button type="button" onClick={copy}>{copied ? 'Link copiado' : 'Copiar link'}</button>
    </div>
  );
}
