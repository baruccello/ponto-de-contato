import AdminMount from '@/components/AdminMount';
export const dynamic = 'force-dynamic';
export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  return <AdminMount start="convite" token={(await params).token} />;
}
