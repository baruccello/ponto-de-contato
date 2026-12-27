import crypto from 'node:crypto';
import { q, one } from './db';

export const SUB_COOKIE = 'pdc_sub';
const secret = () => process.env.SUBSCRIBER_COOKIE_SECRET || process.env.BETTER_AUTH_SECRET || 'dev-only-secret';

/** Cookie assinado de quem já se cadastrou (vale 1 ano). */
export function makeSubToken(): string {
  const ts = Date.now().toString(36);
  const sig = crypto.createHmac('sha256', secret()).update('sub.' + ts).digest('base64url');
  return `v1.${ts}.${sig}`;
}
export function validSubToken(v?: string): boolean {
  if (!v) return false;
  const [ver, ts, sig] = v.split('.');
  if (ver !== 'v1' || !ts || !sig) return false;
  const want = crypto.createHmac('sha256', secret()).update('sub.' + ts).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Date.now() - parseInt(ts, 36) < 400 * 24 * 3600 * 1000;
}

/** Buscadores recebem o texto inteiro, com a marcação de conteúdo de acesso restrito. */
export const isCrawler = (ua: string | null) =>
  /(googlebot|google-inspectiontool|bingbot|duckduckbot|yandexbot|baiduspider|applebot|slurp)/i.test(ua || '');

export const hashIp = (ip: string) => crypto.createHmac('sha256', secret()).update('ip.' + ip).digest('hex').slice(0, 32);

/** Limite de tentativas por chave (ex.: IP). Devolve false quando passou do limite. */
export async function allow(key: string, max: number, windowSec: number): Promise<boolean> {
  const r = await one<{ count: number }>(
    `insert into app_rate (key, count, window_start) values ($1, 1, now())
     on conflict (key) do update set
       count = case when app_rate.window_start < now() - ($2 || ' seconds')::interval then 1 else app_rate.count + 1 end,
       window_start = case when app_rate.window_start < now() - ($2 || ' seconds')::interval then now() else app_rate.window_start end
     returning count`, [key, String(windowSec)]);
  return (r?.count ?? 1) <= max;
}

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const key = process.env.TURNSTILE_SECRET_KEY;
  if (!key) return true; // sem chave configurada: valem só o campo escondido e o limite de tentativas
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: key, response: token, remoteip: ip }) });
    const d = await res.json();
    return !!d.success;
  } catch { return false; }
}

/* ---------- Planilha do Google (conta de serviço, sem bibliotecas extras) ---------- */
const sheetOn = () => !!(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && process.env.GOOGLE_SHEET_ID);
let tokenCache: { v: string; exp: number } | null = null;

async function googleToken(): Promise<string> {
  if (tokenCache && tokenCache.exp > Date.now() + 60_000) return tokenCache.v;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: any) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const key = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` }) });
  const d = await res.json();
  if (!d.access_token) throw new Error('Google recusou o acesso: ' + JSON.stringify(d));
  tokenCache = { v: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return tokenCache.v;
}

const HEADER = ['Data e hora', 'E-mail', 'WhatsApp', 'Tema', 'Artigo', 'Origem', 'Consentimento'];
let headerOk = false;

async function sheetsFetch(path: string, init?: RequestInit) {
  const id = process.env.GOOGLE_SHEET_ID;
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}/${path}`, { ...init, headers: { Authorization: `Bearer ${await googleToken()}`, 'Content-Type': 'application/json' } });
  if (!res.ok) throw new Error(`Planilha: ${res.status} ${await res.text()}`);
  return res.json();
}

export type SubRow = { id: number; email: string; whatsapp: string | null; theme: string | null; article: string | null; origin: string | null; consent_text: string; consent_at: Date };

export const fmtStamp = (d: Date) => new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Bahia', dateStyle: 'short', timeStyle: 'medium' });

export async function appendToSheet(rows: SubRow[]) {
  if (!sheetOn() || !rows.length) return false;
  const tab = encodeURIComponent(process.env.GOOGLE_SHEET_TAB || 'Leitores');
  if (!headerOk) {
    const cur = await sheetsFetch(`values/${tab}!A1:G1`);
    if (!cur.values?.length) await sheetsFetch(`values/${tab}!A1:G1?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values: [HEADER] }) });
    headerOk = true;
  }
  const values = rows.map(r => [fmtStamp(r.consent_at), r.email, r.whatsapp || '', r.theme || '', r.article || '', r.origin || '', `Aceito em ${new Date(r.consent_at).toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' })}: ${r.consent_text}`]);
  await sheetsFetch(`values/${tab}!A:G:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values }) });
  return true;
}

/** Envia para a planilha os cadastros que ainda não foram. Devolve quantos foram. */
export async function syncPending(limit = 200): Promise<{ sent: number; configured: boolean }> {
  if (!sheetOn()) return { sent: 0, configured: false };
  const rows = await q<SubRow>('select id,email,whatsapp,theme,article,origin,consent_text,consent_at from app_subscriber where sheet_synced = false order by id limit $1', [limit]);
  if (!rows.length) return { sent: 0, configured: true };
  await appendToSheet(rows);
  await q('update app_subscriber set sheet_synced = true where id = any($1::bigint[])', [rows.map(r => r.id)]);
  return { sent: rows.length, configured: true };
}
export const sheetConfigured = sheetOn;
