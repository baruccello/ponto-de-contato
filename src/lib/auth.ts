import { betterAuth } from 'better-auth';
import { pool } from './db';
import { sendMail } from './mail';
import { buildAuthOptions } from './auth-options.mjs';

const g = globalThis as unknown as { __auth?: ReturnType<typeof betterAuth> };

function make() {
  return betterAuth(buildAuthOptions({ database: pool(), sendMail }) as any);
}
export function getAuth() { return (g.__auth ??= make()); }
// Acesso preguiçoso: o login só é criado na primeira chamada (o build não precisa do banco).
export const auth: ReturnType<typeof betterAuth> = new Proxy({} as any, {
  get: (_t, k) => (getAuth() as any)[k],
  has: (_t, k) => k in (getAuth() as any),
});
