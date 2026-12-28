import { NextResponse, after } from 'next/server';
import { cookies } from 'next/headers';
import { one } from '@/lib/db';
import { getSubscribeCfg } from '@/lib/content';
import { SUB_COOKIE, makeSubToken, hashIp, allow, verifyTurnstile, syncPending } from '@/lib/subscribe';
import { sendMail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return fail('Requisição inválida.'); }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';

  // campo escondido: robôs preenchem, pessoas não. Responde como se tivesse dado certo.
  if (typeof b.site === 'string' && b.site.trim()) return NextResponse.json({ ok: true });

  if (!(await allow('sub:' + hashIp(ip), 8, 3600))) return fail('Muitas tentativas. Tente de novo mais tarde.', 429);
  if (!(await verifyTurnstile(b.token, ip))) return fail('Não conseguimos confirmar que você é uma pessoa. Recarregue a página e tente de novo.', 403);

  const email = String(b.email || '').trim();
  if (!MAIL.test(email) || email.length > 254) return fail('Informe um e-mail válido.');
  const cfg = await getSubscribeCfg();
  const digits = String(b.whatsapp || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (cfg.waReq && !digits) return fail('Informe seu WhatsApp com DDD.');
  if (digits && digits.length !== 10 && digits.length !== 11) return fail('Informe o WhatsApp com DDD, por exemplo (71) 99999-9999.');
  if (b.consent !== true) return fail('Marque a caixa de consentimento para continuar.');

  const consentText = String(b.consentText || '').trim().slice(0, 500) || 'Aceito receber atualizações.';
  const themeSlug = String(b.theme || '').slice(0, 40);
  const theme = themeSlug ? (await one<{ name: string }>('select name from app_theme where slug=$1', [themeSlug]))?.name || '' : '';
  const article = String(b.article || '').slice(0, 200);
  const origin = ['Muro', 'Página principal', 'Caixa pequena'].includes(b.origin) ? b.origin : 'Caixa pequena';

  const row = await one<{ inserted: boolean }>(
    `insert into app_subscriber (email, email_key, whatsapp, theme, article, origin, consent_text, ip_hash)
     values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (email_key) do update set whatsapp = coalesce(nullif(excluded.whatsapp,''), app_subscriber.whatsapp)
     returning (xmax = 0) as inserted`,
    [email, email.toLowerCase(), digits ? '+55' + digits : null, theme, article, origin, consentText, hashIp(ip)]);

  if (row?.inserted) after(async () => {
    try { await syncPending(); } catch (e) { console.error('Planilha:', e); }
    try {
      const base = (process.env.BETTER_AUTH_URL || '').replace(/\/$/, '');
      const latest = await one<{ title: string; slug: string }>(
        `select title, slug from app_article where status='publicado' and (published_at is null or published_at <= now()) order by published_at desc nulls last limit 1`);
      const start = latest && base
        ? `vale começar por "${latest.title}": ${base}/artigo/${latest.slug}`
        : 'vale começar pela nossa página principal' + (base ? `: ${base}` : '');
      await sendMail({
        to: email,
        subject: 'Bem-vindo ao Ponto de Contato',
        text: `Olá.\n\nVocê entrou para o Ponto de Contato.\n\nEstudamos temas como teologia, filosofia, música, cinema e cultura para discutir assuntos profundos sem medo do questionamento. Os novos artigos chegam no seu e-mail às segundas, quartas e sexta-feiras, com leituras pensadas para render reflexão e conversa.\n\nEnquanto o próximo texto não sai, ${start}. Se você quiser garantir que os próximos envios não caiam em promoções ou spam, basta adicionar este endereço aos seus contatos.\n\nA troca com quem lê faz parte do projeto. Se quiser responder a este e-mail contando o que trouxe você até aqui, lemos e respondemos cada mensagem.\n\nSe você não fez este cadastro, ignore este e-mail.\n\nBaruc Silva\nFundador do Ponto de Contato`
      });
    } catch (e) { console.error('Boas-vindas:', e); }
  });

  (await cookies()).set(SUB_COOKIE, makeSubToken(), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 365 });
  return NextResponse.json({ ok: true, duplicate: !row?.inserted });
}
