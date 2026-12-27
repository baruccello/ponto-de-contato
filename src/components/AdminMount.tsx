'use client';
import { useEffect } from 'react';

/** Monta o painel do admin (código do protótipo aprovado) na página. */
export default function AdminMount({ start = 'login', token = '' }: { start?: string; token?: string }) {
  useEffect(() => {
    let off: (() => void) | undefined, dead = false;
    import('@/admin-legacy/admin.js').then(m => { if (!dead) off = m.mountAdmin({ start, token }); });
    return () => { dead = true; off?.(); };
  }, [start, token]);
  return <noscript><p style={{ padding: 24 }}>O painel precisa de JavaScript ligado no navegador.</p></noscript>;
}
