import fs from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

/** Só para testes locais: serve as imagens enviadas sem o Vercel Blob. Em produção o envio usa o Blob. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{16}\.(webp|png)$/.test(name)) return new Response('Não encontrado', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(process.cwd(), '.uploads', name));
    return new Response(new Uint8Array(buf), { headers: { 'content-type': name.endsWith('.png') ? 'image/png' : 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' } });
  } catch { return new Response('Não encontrado', { status: 404 }); }
}
