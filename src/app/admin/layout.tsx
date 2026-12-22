import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const user = getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  return <AdminShell user={user}>{children}</AdminShell>;
}
