import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { OverviewView } from '@/components/admin/overview-view';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'نظرة عامة' };
export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  return <OverviewView userName={user.name} canWrite={user.role === 'admin' || user.role === 'manager'} />;
}
