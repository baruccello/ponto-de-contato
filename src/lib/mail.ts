// Envio de e-mail pela Resend (https://resend.com). Sem chave, só registra no console em desenvolvimento.
export async function sendMail({ to, subject, text }: { to: string; subject: string; text: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== 'production' || process.env.MAIL_CONSOLE === '1') {
      console.log(`\n[e-mail de desenvolvimento] para: ${to}\nassunto: ${subject}\n${text}\n`);
      return;
    }
    throw new Error('RESEND_API_KEY não configurada: não é possível enviar e-mails em produção.');
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM || 'Ponto de Contato <onboarding@resend.dev>', to: [to], subject, text })
  });
  if (!res.ok) throw new Error(`Falha ao enviar e-mail (${res.status}): ${await res.text()}`);
}
