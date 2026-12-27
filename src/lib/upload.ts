import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import { HttpError } from './session';

const OK = /^image\/(png|jpe?g|webp|gif|avif)$/;

/** Reduz a imagem, converte e guarda. Devolve o endereço público. */
export async function saveImage(file: File, opts: { maxW?: number } = {}): Promise<string> {
  if (!OK.test(file.type)) throw new HttpError(400, 'Envie uma imagem PNG, JPG, WebP ou AVIF.');
  if (file.size > 8 * 1024 * 1024) throw new HttpError(400, 'A imagem passa de 8 MB. Reduza e tente de novo.');
  const input = Buffer.from(await file.arrayBuffer());
  const meta = await sharp(input).metadata();
  const keepPng = file.type === 'image/png' && meta.hasAlpha;
  const img = sharp(input, { failOn: 'none' }).rotate().resize({ width: opts.maxW || 2400, withoutEnlargement: true });
  const buf = keepPng ? await img.png({ compressionLevel: 9 }).toBuffer() : await img.webp({ quality: 84 }).toBuffer();
  const name = `${crypto.randomBytes(8).toString('hex')}.${keepPng ? 'png' : 'webp'}`;
  // A Vercel conecta o Blob por BLOB_STORE_ID (padrão atual) ou pelo token de leitura e escrita
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    const b = await put(`pdc/${name}`, buf, { access: 'public', contentType: keepPng ? 'image/png' : 'image/webp', addRandomSuffix: false });
    return b.url;
  }
  if (process.env.NODE_ENV === 'production' && process.env.UPLOAD_LOCAL !== '1') throw new HttpError(500, 'Envio de imagens não configurado: conecte o Blob ao projeto na Vercel.');
  const dir = path.join(process.cwd(), '.uploads');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}
