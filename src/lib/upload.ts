import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { put, issueSignedToken } from '@vercel/blob';
import { handleUploadPresigned, type HandleUploadPresignedBody } from '@vercel/blob/client';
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

/* ---------- Áudio ---------- */
export const hasBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
/**
 * AVISO PARA SOL (autorizado por Baruc em 29/dez/2026, sem precisar pedir aprovação de novo):
 * o áudio mora no Vercel Blob gratuito (1 GB total, dividido com as fotos do site;
 * estourar bloqueia o Blob e derruba as imagens junto). Quando a soma dos áudios
 * publicados (audioSize, também no /podcast.xml) chegar a 600-700 MB, mover só os MP3
 * para o Cloudflare R2 gratuito e atualizar as URLs, mantendo as fotos no Blob.
 * Uma vigia semanal confere o total; este comentário é o lembrete no código.
 */
const AUDIO_MAX = 100 * 1024 * 1024;
const AUDIO_TYPES = ['audio/mpeg', 'audio/mp4'];

/**
 * A Vercel limita a 4,5 MB o que passa pelo site, e uma narração costuma ser maior.
 * Por isso o navegador envia o arquivo direto para o Blob, com uma autorização de uso único criada aqui.
 */
export async function signAudioUpload(req: Request, body: HandleUploadPresignedBody) {
  return handleUploadPresigned({
    request: req, body,
    // não há aviso de volta do Blob (o admin recebe o endereço direto), então nenhuma chave é conferida
    webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY || 'sem-aviso',
    getSignedToken: async pathname => {
      if (!/^pdc\/audio\/[a-f0-9]{16}\.(mp3|m4a)$/.test(pathname)) throw new HttpError(400, 'Nome de arquivo inválido.');
      const limits = { allowedContentTypes: AUDIO_TYPES, maximumSizeInBytes: AUDIO_MAX, validUntil: Date.now() + 60 * 60 * 1000 };
      return { token: await issueSignedToken({ pathname, operations: ['put'], ...limits }), urlOptions: { ...limits, addRandomSuffix: false } };
    }
  });
}

/** Só para testes no computador, sem o Vercel Blob. */
export async function saveAudioLocal(file: File): Promise<string> {
  if (process.env.NODE_ENV === 'production' && process.env.UPLOAD_LOCAL !== '1') throw new HttpError(500, 'Envio de áudio não configurado: conecte o Blob ao projeto na Vercel.');
  const ext = /\.m4a$/i.test(file.name) ? 'm4a' : 'mp3';
  if (file.size > AUDIO_MAX) throw new HttpError(400, 'O áudio passa de 100 MB.');
  const name = `${crypto.randomBytes(8).toString('hex')}.${ext}`, dir = path.join(process.cwd(), '.uploads');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}
