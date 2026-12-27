import AdminMount from '@/components/AdminMount';
export const dynamic = 'force-dynamic';
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <AdminMount start="redefinir" token={error ? '' : token || ''} />;
}
