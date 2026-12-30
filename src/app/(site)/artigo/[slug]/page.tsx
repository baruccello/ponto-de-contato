import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArticleView } from '@/components/ArticleView';
import { getPublishedBySlug } from '@/lib/content';
import { articleHref } from '@/components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getPublishedBySlug((await params).slug);
  if (!a) notFound(); // no metadata, antes do streaming, para responder 404 de verdade
  const authors = (a.authors || []).filter(p => p.role !== 'tradutor').map(p => p.name);
  return {
    title: { absolute: a.title }, description: a.synopsis, alternates: { canonical: articleHref(a) },
    authors: authors.map(name => ({ name })),
    openGraph: { type: 'article', title: { absolute: a.title }, description: a.synopsis, images: a.coverUrl ? [a.coverUrl] : [], publishedTime: a.publishedAt?.toISOString(), locale: 'pt_BR' },
    twitter: { card: 'summary_large_image', title: { absolute: a.title }, description: a.synopsis, images: a.coverUrl ? [a.coverUrl] : [] }
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getPublishedBySlug((await params).slug);
  if (!a) notFound();
  return <ArticleView a={a} />;
}
