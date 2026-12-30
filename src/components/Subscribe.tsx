'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type SubLabels = {
  femail: string; fwa: string; fopt: string; gconsent: string; gbtn: string; sbtn2: string; sok: string; sdup: string; gdone: string;
  stitle: string; ssub: string; gtitle: string; gtext: string; waReq: boolean; privacy: string;
};
type Ctx = { theme: string; article: string };

const MailIcon = () => (
  <svg className="sub-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></svg>
);

const mailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const maskWa = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
};

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
declare global { interface Window { turnstile?: any } }

function useTurnstile(ref: React.RefObject<HTMLDivElement | null>, onToken: (t: string) => void) {
  const widget = useRef<string | null>(null);
  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    let script: HTMLScriptElement | null = null;
    let cancelled = false;
    const mount = () => { if (cancelled || !window.turnstile || !ref.current) return; widget.current = window.turnstile.render(ref.current, { sitekey: SITE_KEY, callback: onToken, 'expired-callback': () => onToken(''), appearance: 'interaction-only' }); };
    if (window.turnstile) mount();
    else {
      let s = document.getElementById('cf-turnstile') as HTMLScriptElement | null;
      if (!s) { s = document.createElement('script'); s.id = 'cf-turnstile'; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; document.head.appendChild(s); }
      script = s;
      s.addEventListener('load', mount, { once: true });
    }
    return () => {
      cancelled = true;
      script?.removeEventListener('load', mount);
      if (widget.current != null) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [ref, onToken]);
  return () => {
    onToken('');
    if (widget.current != null) window.turnstile?.reset(widget.current);
  };
}

function SubForm({ kind, btn, L, ctx, onDone }: { kind: 'box' | 'gate' | 'home'; btn: string; L: SubLabels; ctx: Ctx; onDone: (dup: boolean) => void }) {
  const [open, setOpen] = useState(kind === 'gate');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [wa, setWa] = useState('');
  const token = useRef('');
  const ts = useRef<HTMLDivElement>(null);
  const onToken = useCallback((value: string) => { token.current = value; }, []);
  const resetChallenge = useTurnstile(ts, onToken);
  const hp = useRef<HTMLInputElement>(null), email = useRef<HTMLInputElement>(null), ok = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setOpen(true);
    const em = email.current!.value.trim(), digits = wa.replace(/\D/g, '');
    if (!mailOk(em)) { setErr('Informe um e-mail válido.'); email.current!.focus(); return; }
    if (L.waReq && !digits) { setErr('Informe seu WhatsApp com DDD.'); return; }
    if (digits && digits.length !== 10 && digits.length !== 11) { setErr('Informe o WhatsApp com DDD, por exemplo (71) 99999-9999.'); return; }
    if (!ok.current!.checked) { setErr('Marque a caixa de consentimento para continuar.'); return; }
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: em, whatsapp: digits, consent: true, consentText: L.gconsent, origin: kind === 'gate' ? 'Muro' : kind === 'home' ? 'Página principal' : 'Caixa pequena', theme: ctx.theme, article: ctx.article, site: hp.current!.value, token: token.current })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { resetChallenge(); setErr(data.error || 'Não foi possível concluir agora. Tente de novo em instantes.'); setBusy(false); return; }
      onDone(!!data.duplicate);
    } catch { resetChallenge(); setErr('Sem conexão. Tente de novo.'); setBusy(false); }
  }

  const waLabel = <>{L.fwa}{L.waReq ? '' : <> <i>({L.fopt})</i></>}</>;
  return (
    <form className={`sub-form${open ? ' is-open' : ''}`} data-sub={kind} noValidate onSubmit={submit} onFocus={() => setOpen(true)}>
      <label className="sub-f"><span>{L.femail}</span><input ref={email} type="email" name="email" autoComplete="email" inputMode="email" spellCheck={false} placeholder="seu@email.com" onChange={() => setErr('')} /></label>
      <label className="sub-hp" aria-hidden="true">Não preencha este campo <input ref={hp} type="text" name="site" tabIndex={-1} autoComplete="off" /></label>
      <label className="sub-f sub-more"><span>{waLabel}</span><input type="tel" autoComplete="tel-national" value={wa} onChange={e => setWa(maskWa(e.target.value))} /></label>
      <label className="sub-c sub-more"><input ref={ok} type="checkbox" name="ok" onChange={() => setErr('')} /><span>{L.gconsent} <a href="/privacidade" className="sub-pl" target="_blank">{L.privacy}</a></span></label>
      {SITE_KEY ? <div ref={ts} className="sub-more" /> : null}
      <p className="sub-err" role="alert">{err}</p>
      <button className="solid sub-btn" type="submit" disabled={busy}><span>{btn}</span></button>
    </form>
  );
}

export function SubBox({ L, ctx }: { L: SubLabels; ctx: Ctx }) {
  const [done, setDone] = useState<null | boolean>(null);
  return (
    <aside className="sub-box" data-subbox>
      <span className="sub-ic"><MailIcon /></span>
      {done === null ? (
        <>
          <p className="sub-line"><strong>{L.stitle}</strong><span>{L.ssub}</span></p>
          <SubForm kind="box" btn={L.sbtn2} L={L} ctx={ctx} onDone={d => setDone(d)} />
        </>
      ) : <p className="sub-ok" role="status">{done ? L.sdup : L.sok}</p>}
    </aside>
  );
}

export function SubGate({ L, ctx }: { L: SubLabels; ctx: Ctx }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  if (done) return <p className="sub-ok sub-ok-inline" role="status">{L.gdone}</p>;
  return (
    <section className="sub-gate" data-gate aria-labelledby="gate-t">
      <div className="sub-gate-in">
        <MailIcon />
        <h2 id="gate-t">{L.gtitle}</h2>
        <p>{L.gtext}</p>
        <SubForm kind="gate" btn={L.gbtn} L={L} ctx={ctx} onDone={() => { setDone(true); router.refresh(); }} />
      </div>
    </section>
  );
}

export function HomeJoin({ L }: { L: SubLabels }) {
  const [done, setDone] = useState<null | boolean>(null);
  return (
    <section className="home-join" aria-labelledby="join-title">
      <div className="home-join-in">
        <h2 id="join-title">Entre para a nossa comunidade.</h2>
        <p className="home-join-text">Receba os novos artigos no seu e-mail às segundas, quartas e sextas, participe da conversa. Informação confiável para quem quer compreender melhor o mundo, sem medo de questionar.</p>
        {done === null
          ? <SubForm kind="home" btn={L.sbtn2} L={L} ctx={{ theme: '', article: 'Página principal' }} onDone={d => setDone(d)} />
          : <p className="sub-ok home-join-ok" role="status">{done ? L.sdup : L.sok}</p>}
        <ul className="home-join-checks"><li>Gratuito</li><li>Sem spam</li><li>Saia quando quiser</li></ul>
      </div>
      <div className="home-join-photo" aria-hidden="true"><img src="/brand/simbolo-branco.svg" alt="" width={200} height={200} /></div>
    </section>
  );
}
