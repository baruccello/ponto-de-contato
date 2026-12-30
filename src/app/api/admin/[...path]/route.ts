import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { q, one } from '@/lib/db';
import { auth } from '@/lib/auth';
import { sendMail } from '@/lib/mail';
import { currentUser, requireUser, HttpError, type SessionUser, type Role } from '@/lib/session';
import { listForAdmin, getFull, saveArticle, sha } from '@/lib/admin';
import { TEXT_DEFS, TEXT_DEFAULTS, ARTICLE_GROUP, getTextOverrides } from '@/lib/texts';
import { getThemes, getTypes, getSetting, getSubscribeCfg } from '@/lib/content';
import { sanitizeInline } from '@/lib/html';
import { saveImage, saveAudioLocal, signAudioUpload, hasBlob } from '@/lib/upload';
import { syncPending, sheetConfigured, fmtStamp } from '@/lib/subscribe';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_NAME: Record<string, string> = { dono: 'Dono', desenvolvedor: 'Desenvolvedor', editor: 'Editor' };
const OWNER: Role[] = ['dono'], CONFIG: Role[] = ['dono', 'desenvolvedor'], ANY: Role[] = ['dono', 'desenvolvedor', 'editor'];
const ok = (data: any = {}) => NextResponse.json({ ok: true, ...data });
const siteBase = () => (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
const setSetting = (key: string, value: any) => q(`insert into app_setting (key, value) values ($1,$2::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()`, [key, JSON.stringify(value)]);

async function bootstrap(u: SessionUser) {
  const [themes, types, overrides, sub, contact, about] = await Promise.all([getThemes(), getTypes(), getTextOverrides(), getSubscribeCfg(), getSetting<{ href: string }>('contact', { href: '' }), getSetting<{ team: string }>('about', { team: '' })]);
  const defs = TEXT_DEFS.filter(d => u.role === 'dono' || d.g === ARTICLE_GROUP);
  const values: Record<string, string> = {};
  for (const d of defs) values[d.id] = overrides[d.id] != null ? overrides[d.id] : d.def;
  return {
    user: { id: u.id, name: u.name, email: u.email, role: ROLE_NAME[u.role], bio: u.bio, photo: u.photo, photoCredit: u.photoCredit },
    themes, types, defs, values, sub, contact: contact.href || '', about: { team: about.team || '' }, sheet: sheetConfigured(), audioDirect: hasBlob(),
    privacy: { ptitle: values.ptitle }
  };
}

async function handle(req: Request, seg: string[]) {
  const method = req.method;
  const route = seg.join('/');
  const body = async () => { try { return await req.json(); } catch { throw new HttpError(400, 'Requisição inválida.'); } };

  // origem: só aceita escrita vinda do próprio site
  if (method !== 'GET') {
    const origin = req.headers.get('origin'), host = req.headers.get('host');
    if (origin && host && new URL(origin).host !== host && new URL(origin).origin !== siteBase()) throw new HttpError(403, 'Origem não permitida.');
  }

  /* ---------- convite (sem sessão) ---------- */
  if (seg[0] === 'invite' && seg[1]) {
    const hash = sha(seg[1]);
    const inv = await one('select * from app_invite where token_hash=$1 and accepted_at is null and expires_at > now()', [hash]);
    if (method === 'GET') return inv ? ok({ email: inv.email, role: ROLE_NAME[inv.role] }) : NextResponse.json({ ok: false, error: 'expired' }, { status: 410 });
    if (method === 'POST' && seg[2] === 'accept') {
      if (!inv) throw new HttpError(410, 'Este convite venceu.');
      const b = await body();
      const name = String(b.name || '').trim().slice(0, 120), bio = String(b.bio || '').trim().slice(0, 400), pw = String(b.password || '');
      if (!name) throw new HttpError(400, 'Informe seu nome.');
      if (!bio) throw new HttpError(400, 'Escreva sua biografia.');
      if (pw.length < 10 || pw.length > 128) throw new HttpError(400, 'Use pelo menos 10 caracteres na senha.');
      if (await one('select 1 from "user" where lower(email)=lower($1)', [inv.email])) throw new HttpError(409, 'Este e-mail já tem acesso.');
      if (inv.role === 'dono' && await one(`select 1 from "user" where role='dono'`)) throw new HttpError(409, 'Já existe um dono.');
      const ctx: any = await (auth as any).$context;
      const hashed = await ctx.password.hash(pw);
      const photo = /^(https:\/\/|\/)/.test(String(b.photo || '')) ? String(b.photo).slice(0, 1000) : '';
      const user = await ctx.internalAdapter.createUser({ email: inv.email.toLowerCase(), name, emailVerified: true, role: inv.role, bio, photo, photoCredit: '', twoFactorEnabled: true });
      await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: 'credential', accountId: user.id, password: hashed });
      await q('update app_invite set accepted_at = now() where id=$1', [inv.id]);
      return ok({ email: inv.email });
    }
    throw new HttpError(404, 'Não encontrado.');
  }

  if (route === 'me' && method === 'GET') {
    const u = await currentUser();
    return NextResponse.json(u ? { ok: true, ...(await bootstrap(u)) } : { ok: false }, { status: u ? 200 : 401 });
  }

  /* ---------- tudo abaixo exige sessão ---------- */
  const user = await requireUser(ANY);

  if (route === 'members' && method === 'GET') {
    const us = await q(`select id, name, role, bio, photo, "photoCredit" as credit from "user" order by "createdAt"`);
    return ok({ members: us.map(m => ({ id: m.id, name: m.name, role: ROLE_NAME[m.role], bio: m.bio || '', photo: m.photo || '', photoCredit: m.credit || '' })) });
  }
  if (route === 'articles' && method === 'GET') return ok({ items: await listForAdmin(user) });
  if (route === 'articles' && method === 'POST') return ok(await saveArticle(user, null, await body()));
  if (seg[0] === 'articles' && seg[1]) {
    const id = seg[1];
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new HttpError(404, 'Não encontrado.');
    if (!seg[2] && method === 'GET') {
      const a = await getFull(id);
      if (a.status === 'removido' && user.role !== 'dono') throw new HttpError(404, 'Artigo não encontrado.');
      return ok({ article: a });
    }
    if (!seg[2] && method === 'PUT') return ok(await saveArticle(user, id, await body()));
    if (seg[2] === 'status' && method === 'POST') {
      await requireUser(OWNER);
      const { action } = await body();
      if (action === 'remove') await q(`update app_article set prev_status = status, status='removido', deleted_at = now() where id=$1 and status <> 'removido'`, [id]);
      else if (action === 'restore') await q(`update app_article set status = coalesce(prev_status,'rascunho'), prev_status = null, deleted_at = null where id=$1 and status = 'removido'`, [id]);
      else throw new HttpError(400, 'Ação inválida.');
      return ok();
    }
  }

  if (route === 'upload' && method === 'POST') {
    const form = await req.formData(); const f = form.get('file');
    if (!(f instanceof File)) throw new HttpError(400, 'Nenhum arquivo enviado.');
    return ok({ url: await saveImage(f, { maxW: String(form.get('kind')) === 'photo' ? 800 : 2400 }) });
  }

  if (route === 'audio' && method === 'POST') {
    if (hasBlob()) return NextResponse.json(await signAudioUpload(req, await body()));
    const f = (await req.formData()).get('file');
    if (!(f instanceof File)) throw new HttpError(400, 'Nenhum arquivo enviado.');
    return ok({ url: await saveAudioLocal(f) });
  }

  if (route === 'preview' && method === 'POST') {
    const b = await body(); await setSetting('preview:' + user.id, b); return ok();
  }

  if (route === 'texts' && method === 'PUT') {
    const { values } = await body();
    const cur = await getTextOverrides(); const next = { ...cur };
    for (const d of TEXT_DEFS) {
      if (!(d.id in (values || {}))) continue;
      if (user.role !== 'dono' && d.g !== ARTICLE_GROUP) continue;
      const v = String(values[d.id] ?? '').trim().slice(0, 2000);
      if (v === TEXT_DEFAULTS[d.id]) delete next[d.id]; else next[d.id] = v;
    }
    await setSetting('texts', next);
    return ok();
  }

  if (route === 'settings/subscribe' && method === 'PUT') {
    await requireUser(OWNER);
    const b = await body(); const s = +b.short, l = +b.long, c = +b.cut;
    if (!(s >= 50 && s <= 2000)) throw new HttpError(400, 'Texto curto: use um valor entre 50 e 2000.');
    if (!(l > s && l <= 10000)) throw new HttpError(400, 'O limite de texto longo precisa ser maior que o de texto curto.');
    if (!(c >= 10 && c <= 80)) throw new HttpError(400, 'O corte deve ficar entre 10 e 80%.');
    await setSetting('subscribe', { short: s, long: l, cut: c, waReq: !!b.waReq });
    return ok();
  }
  if (route === 'settings/contact' && method === 'PUT') {
    await requireUser(CONFIG);
    const m = String((await body()).mail || '').trim();
    if (m && !MAIL.test(m)) throw new HttpError(400, 'Informe um e-mail válido.');
    await setSetting('contact', { href: m ? 'mailto:' + m : '' });
    return ok();
  }
  if (route === 'settings/about' && method === 'PUT') {
    await requireUser(CONFIG);
    const t = String((await body()).team || '');
    await setSetting('about', { team: /^(https:\/\/|\/)/.test(t) ? t : '' });
    return ok();
  }

  /* tipos de artigo */
  if (route === 'themes' && method === 'POST') {
    await requireUser(CONFIG);
    const b = await body();
    const name = String(b.name || '').trim().slice(0, 40);
    if (!name) throw new HttpError(400, 'Escreva o nome do novo tema.');
    const slug = name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) throw new HttpError(400, 'Nome de tema inválido.');
    if (await one('select 1 from app_theme where slug=$1', [slug])) throw new HttpError(400, 'Já existe um tema com esse nome.');
    const color = /^#[0-9a-f]{6}$/i.test(String(b.color || '')) ? String(b.color) : '#285d5c';
    const pos = (await one<{ m: number }>('select coalesce(max(position),0)+1 as m from app_theme'))?.m || 99;
    await q('insert into app_theme (slug,name,color,position) values ($1,$2,$3,$4)', [slug, name, color, pos]);
    return ok({ theme: { slug, name, color, position: pos } });
  }
  if (seg[0] === 'types') {
    await requireUser(CONFIG);
    const name = (n: any) => String(n || '').trim().slice(0, 24);
    const fold = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const all = (await q<{ name: string }>('select name from app_type order by position, name')).map(r => r.name);
    if (method === 'POST') {
      const n = name((await body()).name); if (!n) throw new HttpError(400, 'Escreva o nome do novo tipo.');
      if (all.some(t => fold(t) === fold(n))) throw new HttpError(400, 'Já existe um tipo com esse nome.');
      await q('insert into app_type (name, position) values ($1,$2)', [n, all.length]); return ok();
    }
    const i = parseInt(seg[1]); const cur = all[i]; if (cur === undefined) throw new HttpError(404, 'Tipo não encontrado.');
    if (i === 0) throw new HttpError(400, 'O tipo padrão não pode ser alterado.');
    if (method === 'PUT') {
      const n = name((await body()).name); if (!n) throw new HttpError(400, 'O nome do tipo não pode ficar vazio.');
      if (all.some((t, j) => j !== i && fold(t) === fold(n))) throw new HttpError(400, 'Já existe um tipo com esse nome.');
      await q('update app_article set type=$1 where type=$2', [n, cur]); await q('update app_type set name=$1 where name=$2', [n, cur]); return ok();
    }
    if (method === 'DELETE') {
      const n = (await one<{ n: number }>('select count(*)::int n from app_article where type=$1', [cur]))!.n;
      if (n) throw new HttpError(400, `Há ${n} ${n === 1 ? 'artigo' : 'artigos'} neste tipo. Mude o tipo deles antes de remover.`);
      await q('delete from app_type where name=$1', [cur]); return ok();
    }
  }

  /* equipe */
  if (seg[0] === 'team') {
    await requireUser(OWNER);
    if (method === 'GET') {
      const users = await q(`select id, name, email, role from "user" order by "createdAt"`);
      const invs = await q(`select id, email, role, expires_at from app_invite where accepted_at is null and expires_at > now() and role <> 'dono' order by created_at`);
      return ok({ users: users.map(x => ({ id: x.id, name: x.name, email: x.email, role: ROLE_NAME[x.role] || x.role, state: 'ativo' })), invites: invs.map(x => ({ id: x.id, name: x.email, email: x.email, role: ROLE_NAME[x.role], state: 'convite' })) });
    }
    const sendInvite = async (email: string, role: string, token: string) => sendMail({ to: email, subject: 'Convite para a redação do Ponto de Contato', text: `${user.name} convidou você para a redação do Ponto de Contato (${ROLE_NAME[role]}).\n\nCrie sua senha e sua biografia neste link (vale por 7 dias):\n\n${siteBase()}/admin/convite/${token}\n\nSe você não esperava este convite, ignore este e-mail.` });
    if (seg[1] === 'invite' && method === 'POST' && !seg[2]) {
      const b = await body(); const email = String(b.mail || '').trim().toLowerCase(); const role = b.role === 'Desenvolvedor' ? 'desenvolvedor' : 'editor';
      if (!MAIL.test(email)) throw new HttpError(400, 'Informe um e-mail válido.');
      if (await one('select 1 from "user" where lower(email)=$1', [email]) || await one('select 1 from app_invite where lower(email)=$1 and accepted_at is null and expires_at > now()', [email])) throw new HttpError(400, 'Esse e-mail já tem acesso ou convite.');
      const token = crypto.randomBytes(32).toString('base64url');
      await q(`insert into app_invite (email, role, token_hash, invited_by, expires_at) values ($1,$2,$3,$4, now() + interval '7 days')`, [email, role, sha(token), user.id]);
      await sendInvite(email, role, token); return ok();
    }
    if (seg[1] === 'invite' && seg[2]) {
      const inv = await one('select * from app_invite where id=$1 and accepted_at is null', [seg[2]]); if (!inv) throw new HttpError(404, 'Convite não encontrado.');
      if (method === 'DELETE') { await q('delete from app_invite where id=$1', [inv.id]); return ok(); }
      if (method === 'POST' && seg[3] === 'resend') {
        const token = crypto.randomBytes(32).toString('base64url');
        await q(`update app_invite set token_hash=$1, expires_at = now() + interval '7 days' where id=$2`, [sha(token), inv.id]);
        await sendInvite(inv.email, inv.role, token); return ok();
      }
    }
    if (seg[1] === 'user' && seg[2] && method === 'DELETE') {
      const t = await one('select id, role from "user" where id=$1', [seg[2]]);
      if (!t) throw new HttpError(404, 'Pessoa não encontrada.');
      if (t.role === 'dono' || t.id === user.id) throw new HttpError(400, 'O acesso do dono não pode ser removido.');
      await q('delete from "session" where "userId"=$1', [t.id]); await q('delete from "account" where "userId"=$1', [t.id]);
      await q('delete from "twoFactor" where "userId"=$1', [t.id]).catch(() => {}); await q('delete from "user" where id=$1', [t.id]);
      return ok();
    }
  }

  /* perfil */
  if (route === 'profile' && method === 'PUT') {
    const b = await body();
    const name = String(b.name || '').trim().slice(0, 120), bio = String(b.bio || '').trim().slice(0, 400);
    if (!name) throw new HttpError(400, 'Informe seu nome.'); if (!bio) throw new HttpError(400, 'Escreva sua biografia.');
    const photo = /^(https:\/\/|\/)/.test(String(b.photo || '')) ? String(b.photo).slice(0, 1000) : '';
    await q(`update "user" set name=$1, bio=$2, photo=$3, "photoCredit"=$4, "updatedAt"=now() where id=$5`, [name, bio, photo, String(b.photoCredit || '').trim().slice(0, 160), user.id]);
    return ok();
  }

  /* leitores */
  if (seg[0] === 'subscribers') {
    await requireUser(OWNER);
    if (method === 'GET') {
      const rows = await q('select id, email, whatsapp, theme, article, origin, consent_text, consent_at, sheet_synced from app_subscriber order by id desc limit 500');
      const total = (await one<{ n: number }>('select count(*)::int n from app_subscriber'))!.n;
      return ok({ total, pending: rows.filter(r => !r.sheet_synced).length, sheet: sheetConfigured(), rows: rows.map(r => ({ t: fmtStamp(r.consent_at), email: r.email, wa: r.whatsapp || '', tema: r.theme || '', artigo: r.article || '', origem: r.origin || '', consent: r.consent_text, synced: r.sheet_synced })) });
    }
    if (seg[1] === 'sync' && method === 'POST') { const r = await syncPending(500); return ok(r); }
  }

  throw new HttpError(404, 'Não encontrado.');
}

async function run(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await ctx.params;
    const response = await handle(req, path);
    if (response.ok && req.method !== 'GET' && ['texts', 'themes'].includes(path[0])) {
      revalidateTag('public-' + path[0], { expire: 0 });
    }
    return response;
  }
  catch (e: any) {
    if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    console.error('[admin api]', e);
    return NextResponse.json({ ok: false, error: 'Algo deu errado do nosso lado. Tente de novo.' }, { status: 500 });
  }
}
export const GET = run, POST = run, PUT = run, DELETE = run;
