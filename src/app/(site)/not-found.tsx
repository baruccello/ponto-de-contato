import Link from 'next/link';
import { SitePage } from '@/components/SitePage';

export default function NotFound() {
  return (
    <SitePage>
      <div className="shell" style={{ padding: '96px 0 120px' }}>
        <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 300, fontSize: 'clamp(40px,6vw,72px)' }}>Página não encontrada</h1>
        <p style={{ margin: '20px 0 32px' }}>O endereço pode ter mudado ou o texto saiu do ar.</p>
        <Link className="back" href="/">Voltar ao início</Link>
      </div>
    </SitePage>
  );
}
