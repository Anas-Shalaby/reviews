import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LoginView } from '@/components/auth/login-view';
import { getCurrentUser } from '@/lib/auth';
import { getPublicStats } from '@/lib/analytics';

export const metadata: Metadata = { title: 'تسجيل الدخول' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  const user = await getCurrentUser();
  if (user) {
    const next = searchParams.next && searchParams.next.startsWith('/') && !searchParams.next.startsWith('//') ? searchParams.next : '/admin';
    redirect(next);
  }
  const stats = getPublicStats();

  return (
    <Suspense fallback={null}>
      <LoginView stats={stats} />
    </Suspense>
  );
}
