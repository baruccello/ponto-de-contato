import fs from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = { webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg', m4a: 'audio/mp4' };

/** Só para testes locais: serve os arquivos enviados sem o Vercel Blob. Em produção o envio usa o Blob. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{16}\.(webp|png|mp3|m4a)$/.test(name)) return new Response('Não encontrado', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(process.cwd(), '.uploads', name));
    const headers: Record<string, string> = { 'content-type': TYPES[name.split('.').pop()!], 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes' };
    // o player pede o áudio em pedaços para poder avançar
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
    if (range) {
      const from = +range[1], to = Math.min(range[2] ? +range[2] : buf.length - 1, buf.length - 1);
      if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${buf.length}` } });
      return new Response(new Uint8Array(buf.subarray(from, to + 1)), { status: 206, headers: { ...headers, 'content-range': `bytes ${from}-${to}/${buf.length}` } });
    }
    return new Response(new Uint8Array(buf), { headers });
  } catch { return new Response('Não encontrado', { status: 404 }); }
}
