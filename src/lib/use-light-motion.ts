'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * يرجّع true على الموبايل أو لما المستخدم يفضّل تقليل الحركة،
 * علشان نلغي الأنيميشنز المستمرة والتحويلات التقيلة اللي بتعمل اهتزاز على الأجهزة الضعيفة.
 */
export function useLightMotion(): boolean {
  const prefersReducedMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isMobile || !!prefersReducedMotion;
}
