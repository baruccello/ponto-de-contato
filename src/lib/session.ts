import { headers } from 'next/headers';
import { auth } from './auth';

export type Role = 'dono' | 'desenvolvedor' | 'editor';
export type SessionUser = { id: string; name: string; email: string; role: Role; bio: string; photo: string; photoCredit: string };

export async function currentUser(): Promise<SessionUser | null> {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s?.user) return null;
  const u: any = s.user;
  return { id: u.id, name: u.name, email: u.email, role: (u.role as Role) || 'editor', bio: u.bio || '', photo: u.photo || '', photoCredit: u.photoCredit || '' };
}

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Sessão expirada. Entre de novo.');
  if (roles && !roles.includes(u.role)) throw new HttpError(403, 'Seu acesso não permite esta ação.');
  return u;
}
