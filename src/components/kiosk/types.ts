import type { KioskSettings } from '@/lib/types';

export interface PublicBranch {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
}

export interface KioskConfig {
  branches: PublicBranch[];
  settings: KioskSettings;
}
