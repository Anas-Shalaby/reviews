import type { Metadata } from 'next';
import { ReportsView } from '@/components/admin/reports-view';

export const metadata: Metadata = { title: 'التقارير' };
export const dynamic = 'force-dynamic';

export default function AdminReportsPage() {
  return <ReportsView />;
}
