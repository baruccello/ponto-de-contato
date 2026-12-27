// Configuração do login, compartilhada entre o site e o script de migração.
import { twoFactor } from 'better-auth/plugins';

export function buildAuthOptions({ database, sendMail }) {
  const prod = process.env.NODE_ENV === 'production';
  const base = process.env.BETTER_AUTH_URL || 'http://localhost:3000';
  return {
    appName: 'Ponto de Contato',
    baseURL: base,
    secret: process.env.BETTER_AUTH_SECRET,
    database,
    trustedOrigins: [base, process.env.ADMIN_ORIGIN].filter(Boolean),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true, // não existe cadastro aberto: só convite
      minPasswordLength: 10,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendMail?.({ to: user.email, subject: 'Criar uma nova senha', text: `Para criar uma nova senha no Ponto de Contato, abra este link (vale por 1 hora):\n\n${url}\n\nSe você não pediu isso, ignore este e-mail.` });
      }
    },
    user: {
      additionalFields: {
        role: { type: 'string', required: true, defaultValue: 'editor', input: false },
        bio: { type: 'string', required: false, input: false },
        photo: { type: 'string', required: false, input: false },
        photoCredit: { type: 'string', required: false, input: false }
      }
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 120,
      customRules: {
        '/sign-in/email': { window: 15 * 60, max: 5 },
        '/two-factor/verify-otp': { window: 15 * 60, max: 10 },
        '/two-factor/send-otp': { window: 60, max: 3 },
        '/request-password-reset': { window: 15 * 60, max: 5 },
        '/reset-password': { window: 15 * 60, max: 10 }
      }
    },
    advanced: { useSecureCookies: prod, defaultCookieAttributes: { sameSite: 'lax', httpOnly: true } },
    plugins: [
      twoFactor({
        issuer: 'Ponto de Contato',
        trustDeviceMaxAge: 60 * 60 * 24 * 30,
        otpOptions: {
          period: 5,
          digits: 6,
          storeOTP: 'hashed',
          sendOTP: async ({ user, otp }) => {
            await sendMail?.({ to: user.email, subject: `Seu código de acesso: ${otp}`, text: `Seu código para entrar no admin do Ponto de Contato é ${otp}.\n\nEle vale por 5 minutos. Se não foi você, ignore este e-mail e troque sua senha.` });
          }
        }
      })
    ]
  };
}
