import type { Metadata } from 'next';
import { KioskExperience } from '@/components/kiosk/kiosk-experience';
import { BranchDirectory } from '@/components/kiosk/branch-directory';

export const metadata: Metadata = {
  title: 'كشك التقييم',
  description: 'شاركنا تجربتك في ثوانٍ — صيدليات HMR.',
};

export const dynamic = 'force-dynamic';

export default function KioskPage({ searchParams }: { searchParams: { branch?: string | string[] } }) {
  const raw = searchParams.branch;
  const initialBranchCode = typeof raw === 'string' && raw.trim() ? raw.trim() : null;

  if (!initialBranchCode) return <BranchDirectory />;
  return <KioskExperience initialBranchCode={initialBranchCode} />;
}
