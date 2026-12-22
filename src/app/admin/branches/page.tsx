import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { BranchesView } from '@/components/admin/branches-view';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'إدارة الفروع' };
export const dynamic = 'force-dynamic';

export default async function AdminBranchesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/branches');
  return (
    <BranchesView
      canWrite={user.role === 'admin' || user.role === 'manager'}
      isAdmin={user.role === 'admin'}
    />
  );
}
