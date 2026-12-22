'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpLeft,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  MonitorPlay,
  Settings,
  Store,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { ThemeSync } from '@/components/providers/theme-sync';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { useToast } from '@/components/ui/toast';
import { Avatar, RatingBadge } from '@/components/ui/feedback-ui';
import { Logo, LogoMark } from '@/components/brand/logo';
import { RoleIcon } from '@/components/admin/ui';
import { apiRequest } from '@/lib/client-api';
import { useApi } from '@/lib/use-api';
import { cn, timeAgo } from '@/lib/utils';
import { dropdownVariants, springSnappy } from '@/lib/motion';
import type { FeedbackItem, Role, SessionUser } from '@/lib/types';

interface NavItem {
  href: string;
  key: 'overview' | 'feedback' | 'analytics' | 'branches' | 'reports' | 'settings' | 'team';
  icon: ReactNode;
  roles?: Role[];
}

const NAV_MAIN: NavItem[] = [
  { href: '/admin', key: 'overview', icon: <LayoutDashboard size={18} /> },
  { href: '/admin/feedback', key: 'feedback', icon: <MessageSquareText size={18} /> },
  { href: '/admin/analytics', key: 'analytics', icon: <BarChart3 size={18} /> },
  { href: '/admin/branches', key: 'branches', icon: <Store size={18} /> },
];

const NAV_MGMT: NavItem[] = [
  { href: '/admin/reports', key: 'reports', icon: <FileSpreadsheet size={18} /> },
  { href: '/admin/team', key: 'team', icon: <Users size={18} />, roles: ['admin'] },
  { href: '/admin/settings', key: 'settings', icon: <Settings size={18} /> },
];

const COLLAPSE_KEY = 'sana_sidebar_collapsed';

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* ------------------------------------------------------------------ */
/* Sidebar body (shared desktop / mobile)                              */
/* ------------------------------------------------------------------ */

function SidebarBody({
  user,
  collapsed,
  mobile,
  pathname,
  attention,
  onNavigate,
  onToggleCollapse,
}: {
  user: SessionUser;
  collapsed: boolean;
  mobile: boolean;
  pathname: string;
  attention: number;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
}) {
  const { t, locale } = useI18n();
  const slim = collapsed && !mobile;
  const idPrefix = mobile ? 'mobile' : 'desktop';
  const canWrite = user.role === 'admin' || user.role === 'manager';

  const renderItems = (items: NavItem[]) =>
    items
      .filter((item) => !item.roles || item.roles.includes(user.role))
      .map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={slim ? t.nav[item.key] : undefined}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13.5px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gold-300/60',
              slim && 'justify-center px-0',
              active ? 'text-white' : 'text-white/60 hover:bg-white/[0.055] hover:text-white',
            )}
          >
            {active ? (
              <motion.span
                layoutId={`${idPrefix}-active-nav`}
                transition={springSnappy}
                className="absolute inset-0 rounded-2xl bg-white/[0.10] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] ring-1 ring-white/[0.08]"
              >
                <span className="absolute inset-y-2.5 start-0 w-[3px] rounded-full bg-gradient-to-b from-gold-200 to-gold-500" />
              </motion.span>
            ) : null}
            <span
              className={cn(
                'relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-colors duration-200',
                active
                  ? 'bg-gradient-to-br from-gold-300/25 to-gold-500/10 text-gold-200'
                  : 'text-white/55 group-hover:text-white group-hover:bg-white/[0.06]',
              )}
            >
              {item.icon}
            </span>
            {!slim ? (
              <span className="relative z-10 flex-1 truncate">{t.nav[item.key]}</span>
            ) : null}
            {item.key === 'feedback' && attention > 0 ? (
              slim ? (
                <span className="absolute end-2 top-1.5 h-2 w-2 rounded-full bg-gold-300 ring-2 ring-brand-950" />
              ) : (
                <span className="relative z-10 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold-300 px-1.5 text-[10.5px] font-bold tabular text-brand-950">
                  {attention > 9 ? '9+' : attention}
                </span>
              )
            ) : null}
            {slim ? (
              <span className="pointer-events-none absolute start-full z-50 ms-3 hidden whitespace-nowrap rounded-xl bg-brand-950 px-3 py-1.5 text-[12px] font-semibold text-white opacity-0 shadow-float transition-opacity duration-150 group-hover:opacity-100 lg:block">
                {t.nav[item.key]}
              </span>
            ) : null}
          </Link>
        );
      });

  return (
    <div className="relative flex h-full flex-col">
      {/* decorative glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -start-20 -top-24 h-64 w-64 rounded-full bg-brand-400/20 blur-[80px]" />
        <div className="absolute -bottom-24 -end-16 h-72 w-72 rounded-full bg-gold-400/[0.12] blur-[90px]" />
        <div className="kiosk-noise absolute inset-0 opacity-[0.04] mix-blend-overlay" />
      </div>

      {/* Brand header */}
      <div className={cn('relative flex h-[76px] shrink-0 items-center border-b border-white/[0.07]', slim ? 'justify-center px-3' : 'justify-between px-5')}>
        <Link href="/admin" onClick={onNavigate} className="flex items-center outline-none focus-visible:ring-2 focus-visible:ring-gold-300/60 rounded-xl">
          {slim ? <LogoMark size={40} variant="light" /> : <Logo variant="light" locale={locale} size="md" />}
        </Link>
        {!mobile && onToggleCollapse && !slim ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t.nav.collapse}
            title={t.nav.collapse}
            className="grid h-8 w-8 place-items-center rounded-xl text-white/50 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ChevronsLeft size={17} className="rtl:rotate-180" />
          </button>
        ) : null}
      </div>

      {!mobile && onToggleCollapse && slim ? (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={t.nav.expand}
          title={t.nav.expand}
          className="relative mx-auto mt-3 grid h-8 w-11 place-items-center rounded-xl text-white/55 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronsRight size={17} className="rtl:rotate-180" />
        </button>
      ) : null}

      {/* Nav */}
      <nav aria-label={t.nav.main} className={cn('scrollbar-thin relative flex-1 overflow-y-auto py-5', slim ? 'px-3' : 'px-4')}>
        <p className={cn('mb-2 px-3 text-[10.5px] font-bold uppercase tracking-[0.2em] text-white/35', slim && 'sr-only')}>{t.nav.main}</p>
        <div className="space-y-1">{renderItems(NAV_MAIN)}</div>

        <p className={cn('mb-2 mt-6 px-3 text-[10.5px] font-bold uppercase tracking-[0.2em] text-white/35', slim && 'sr-only')}>{t.nav.management}</p>
        <div className="space-y-1">{renderItems(NAV_MGMT)}</div>
      </nav>

      {/* Bottom */}
      <div className={cn('relative shrink-0 space-y-3 border-t border-white/[0.07] p-4', slim && 'px-3')}>
        <Link
          href="/kiosk"
          target="_blank"
          rel="noopener noreferrer"
          title={slim ? t.nav.kiosk : undefined}
          className={cn(
            'group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-gold-300/25 bg-gradient-to-br from-gold-300/[0.14] to-gold-500/[0.05] text-white outline-none transition-all duration-300 hover:border-gold-300/50 hover:from-gold-300/[0.22] hover:to-gold-500/[0.08] focus-visible:ring-2 focus-visible:ring-gold-300/60',
            slim ? 'justify-center px-0 py-3' : 'px-3.5 py-3',
          )}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold-200 to-gold-500 text-brand-950 shadow-[0_8px_18px_-8px_rgba(217,180,90,0.55)]">
            <MonitorPlay size={17} />
          </span>
          {!slim ? (
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-bold leading-5">{t.nav.kiosk}</span>
              <span className="block truncate text-[11px] font-medium text-gold-200/75">{t.dash.quickKiosk}</span>
            </span>
          ) : null}
          {!slim ? (
            <ArrowUpLeft size={15} className="shrink-0 text-gold-200/70 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:-translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:translate-x-0.5" />
          ) : null}
        </Link>

        <div className={cn('flex items-center gap-3 rounded-2xl bg-white/[0.045] p-2 ring-1 ring-white/[0.06]', slim && 'justify-center bg-transparent p-0 ring-0')}>
          <Avatar name={user.name} size="sm" className="!rounded-xl ring-2 ring-white/10" />
          {!slim ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-bold leading-5 text-white">{user.name}</p>
                <p className="flex items-center gap-1.5 truncate text-[11px] font-medium text-gold-200/80">
                  <RoleIcon role={user.role} size={11} />
                  {t.roles[user.role]}
                </p>
              </div>
              {!canWrite ? (
                <span className="shrink-0 rounded-md bg-info-500/15 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-info-600">
                  {t.roles.viewer}
                </span>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Admin shell                                                        */
/* ------------------------------------------------------------------ */

export function AdminShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const attentionApi = useApi<{ items: FeedbackItem[] }>('/api/feedback?attention=1&mode=feed&limit=6');

  // Persisted collapse preference
  useEffect(() => {
    try {
      if (window.localStorage.getItem(COLLAPSE_KEY) === '1') setCollapsed(true);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // Close mobile drawer + popovers on route change
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setBellOpen(false);
  }, [pathname]);

  // Close popovers on outside click / Escape
  useEffect(() => {
    if (!menuOpen && !bellOpen) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setBellOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, bellOpen]);

  // Escape closes mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Poll the attention feed while the shell is open (60s)
  useEffect(() => {
    const id = window.setInterval(() => attentionApi.reload(), 60_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const attentionItems = attentionApi.data?.items ?? [];
  const attentionCount = attentionItems.length;

  const currentNav = [...NAV_MAIN, ...NAV_MGMT].find((n) => isActivePath(pathname, n.href));

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
      setMenuOpen(false);
      toast.success(t.toasts.loggedOut, t.toasts.loggedOutDesc);
      router.replace('/login');
      router.refresh();
    } catch {
      setLoggingOut(false);
      toast.error(t.toasts.errorTitle, t.toasts.networkError);
    }
  };

  return (
    <div className="theme-light relative min-h-screen bg-canvas text-ink" data-admin-shell>
      <ThemeSync />
      {/* ambient page background */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden>
        <div className="absolute -top-40 start-1/4 h-[420px] w-[640px] rounded-full bg-brand-200/25 blur-[120px]" />
        <div className="absolute bottom-0 end-0 h-[360px] w-[460px] rounded-full bg-gold-200/20 blur-[120px]" />
      </div>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'theme-dark fixed inset-y-0 start-0 z-40 hidden flex-col overflow-hidden border-e border-line/60 bg-deep-gradient text-white shadow-[0_20px_60px_-30px_rgba(0,0,0,0.7)] transition-[width] duration-300 ease-out lg:flex',
          collapsed ? 'w-[88px]' : 'w-[272px]',
        )}
      >
        <SidebarBody
          user={user}
          collapsed={collapsed}
          mobile={false}
          pathname={pathname}
          attention={attentionCount}
          onToggleCollapse={toggleCollapse}
        />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-[300] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm"
              aria-hidden
            />
            <motion.aside
              initial={{ x: locale === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: locale === 'ar' ? '100%' : '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="theme-dark absolute inset-y-0 start-0 w-[286px] overflow-hidden border-e border-line/60 bg-deep-gradient text-white shadow-float"
              aria-label={t.nav.main}
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t.common.close}
                className="absolute end-3 top-5 z-20 grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X size={18} />
              </button>
              <SidebarBody
                user={user}
                collapsed={false}
                mobile
                pathname={pathname}
                attention={attentionCount}
                onNavigate={() => setMobileOpen(false)}
              />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Content column */}
      <div className={cn('relative flex min-h-screen flex-col transition-[padding] duration-300 ease-out', collapsed ? 'lg:ps-[88px]' : 'lg:ps-[272px]')}>
        {/* Topbar */}
        <header className="glass sticky top-0 z-30 border-b border-line/70">
          <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t.topbar.menu}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-soft transition-colors hover:border-brand-300 hover:text-brand-700 lg:hidden"
            >
              <Menu size={19} />
            </button>

            {/* Breadcrumb */}
            <div className="min-w-0 flex-1">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px]">
                <Link href="/admin" className="hidden items-center gap-1.5 font-medium text-ink-faint transition-colors hover:text-brand-700 sm:inline-flex">
                  <LayoutDashboard size={14} />
                  {t.nav.overview}
                </Link>
                <span className="hidden text-ink-faint/60 sm:inline">/</span>
                <motion.span
                  key={currentNav?.key ?? pathname}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className="truncate text-[13.5px] font-bold text-ink"
                >
                  {currentNav ? t.nav[currentNav.key] : t.common.appName}
                </motion.span>
              </nav>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Link
                href="/kiosk"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-9 items-center gap-2 rounded-xl border border-brand-100 bg-brand-50 px-3.5 text-[12.5px] font-semibold text-brand-700 transition-colors hover:border-brand-200 hover:bg-brand-100 xl:inline-flex"
              >
                <MonitorPlay size={15} />
                {t.topbar.openKiosk}
              </Link>

              <LanguageToggle tone="light" />

              {/* Notifications */}
              <div className="relative" ref={bellRef}>
                <button
                  type="button"
                  onClick={() => setBellOpen((v) => !v)}
                  aria-label={t.topbar.notifications}
                  aria-haspopup="true"
                  aria-expanded={bellOpen}
                  className={cn(
                    'relative grid h-9 w-9 place-items-center rounded-xl border bg-surface text-ink-soft transition-colors',
                    bellOpen ? 'border-brand-300 text-brand-700 ring-4 ring-brand-500/10' : 'border-line hover:border-brand-300 hover:text-brand-700',
                  )}
                >
                  <motion.span animate={attentionCount > 0 ? { rotate: [0, -10, 10, -6, 6, 0] } : undefined} transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 5 }}>
                    <Bell size={17} />
                  </motion.span>
                  {attentionCount > 0 ? (
                    <span className="absolute -end-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gradient-to-br from-danger-500 to-danger-700 px-1 text-[10px] font-bold tabular text-white ring-2 ring-canvas">
                      {attentionCount > 9 ? '9+' : attentionCount}
                    </span>
                  ) : null}
                </button>

                <AnimatePresence>
                  {bellOpen ? (
                    <motion.div
                      variants={dropdownVariants}
                      initial="hidden"
                      animate="show"
                      exit="exit"
                      style={{ transformOrigin: locale === 'ar' ? 'top left' : 'top right' }}
                      className="absolute end-0 top-[calc(100%+10px)] z-50 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
                        <div>
                          <p className="text-[13.5px] font-bold text-ink">{t.topbar.notifications}</p>
                          <p className="text-[11.5px] text-ink-muted">{t.topbar.notificationsHint}</p>
                        </div>
                        {attentionCount > 0 ? (
                          <span className="rounded-full bg-danger-50 px-2 py-0.5 text-[11px] font-bold tabular text-danger-600">{attentionCount}</span>
                        ) : null}
                      </div>

                      {attentionApi.loading && !attentionApi.data ? (
                        <div className="space-y-3 p-4">
                          {[0, 1, 2].map((i) => (
                            <div key={i} className="flex items-center gap-3">
                              <div className="skeleton-shimmer h-9 w-9 rounded-xl" />
                              <div className="flex-1 space-y-1.5">
                                <div className="skeleton-shimmer h-3 w-2/3 rounded-full" />
                                <div className="skeleton-shimmer h-2.5 w-1/2 rounded-full" />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : attentionItems.length === 0 ? (
                        <div className="px-5 py-8 text-center">
                          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                            <Bell size={20} />
                          </span>
                          <p className="text-[13.5px] font-bold text-ink">{t.topbar.notificationsEmpty}</p>
                          <p className="mt-1 text-[12px] text-ink-muted">{t.topbar.notificationsEmptyDesc}</p>
                        </div>
                      ) : (
                        <ul className="max-h-[320px] overflow-y-auto scrollbar-thin p-1.5">
                          {attentionItems.map((item, i) => (
                            <motion.li
                              key={item.id}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.03 * i, duration: 0.25 }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setBellOpen(false);
                                  router.push(`/admin/feedback?focus=${item.id}`);
                                }}
                                className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors hover:bg-brand-50/70"
                              >
                                <RatingBadge value={item.overall} className="mt-0.5 shrink-0" />
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center justify-between gap-2">
                                    <span className="truncate text-[12.5px] font-bold text-ink">
                                      {locale === 'ar' ? item.branchNameAr : item.branchNameEn}
                                    </span>
                                    <span className="shrink-0 text-[10.5px] font-medium text-ink-faint">{timeAgo(item.createdAt, locale)}</span>
                                  </span>
                                  <span className="mt-0.5 line-clamp-2 block text-[12px] leading-relaxed text-ink-muted">
                                    {item.comment || (item.status === 'flagged' ? t.topbar.flagged : t.topbar.lowRating)}
                                  </span>
                                </span>
                              </button>
                            </motion.li>
                          ))}
                        </ul>
                      )}

                      <Link
                        href="/admin/feedback?attention=1"
                        onClick={() => setBellOpen(false)}
                        className="flex items-center justify-center gap-1.5 border-t border-line/70 bg-canvas/60 px-4 py-3 text-[12.5px] font-bold text-brand-700 transition-colors hover:bg-brand-50"
                      >
                        {t.topbar.viewAllFeedback}
                      </Link>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* User menu */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label={t.nav.loggedInAs}
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  className={cn(
                    'flex h-10 items-center gap-2 rounded-xl border bg-surface p-1 pe-1.5 transition-colors sm:pe-2.5',
                    menuOpen ? 'border-brand-300 ring-4 ring-brand-500/10' : 'border-line hover:border-brand-300',
                  )}
                >
                  <Avatar name={user.name} size="sm" className="!h-8 !w-8 !rounded-lg !text-[11px]" />
                  <span className="hidden text-start sm:block">
                    <span className="block max-w-[120px] truncate text-[12.5px] font-bold leading-4 text-ink">{user.name}</span>
                    <span className="flex items-center gap-1 text-[10.5px] font-medium text-ink-muted">
                      <RoleIcon role={user.role} size={10} />
                      {t.roles[user.role]}
                    </span>
                  </span>
                  <motion.span animate={{ rotate: menuOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-ink-faint">
                    <ChevronDown size={15} />
                  </motion.span>
                </button>

                <AnimatePresence>
                  {menuOpen ? (
                    <motion.div
                      variants={dropdownVariants}
                      initial="hidden"
                      animate="show"
                      exit="exit"
                      style={{ transformOrigin: locale === 'ar' ? 'top left' : 'top right' }}
                      className="absolute end-0 top-[calc(100%+10px)] z-50 w-[252px] overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
                    >
                      <div className="flex items-center gap-3 border-b border-line/70 bg-gradient-to-br from-brand-50/80 to-surface px-4 py-3.5">
                        <Avatar name={user.name} />
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-ink">{user.name}</p>
                          <p className="truncate text-[11.5px] text-ink-muted" dir="ltr">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <div className="p-1.5">
                        <Link
                          href="/admin/settings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                        >
                          <Settings size={16} className="text-ink-faint" />
                          {t.nav.settings}
                        </Link>
                        <Link
                          href="/kiosk"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                        >
                          <MonitorPlay size={16} className="text-ink-faint" />
                          {t.nav.kiosk}
                        </Link>
                        {user.role !== 'viewer' ? (
                          <Link
                            href="/admin/reports"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                          >
                            <FileSpreadsheet size={16} className="text-ink-faint" />
                            {t.nav.reports}
                          </Link>
                        ) : (
                          <Link
                            href="/admin/feedback"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                          >
                            <UserRound size={16} className="text-ink-faint" />
                            {t.nav.feedback}
                          </Link>
                        )}
                      </div>
                      <div className="border-t border-line/70 p-1.5">
                        <button
                          type="button"
                          onClick={handleLogout}
                          disabled={loggingOut}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-danger-600 transition-colors hover:bg-danger-50 disabled:opacity-60"
                        >
                          <LogOut size={16} className="rtl:-scale-x-100" />
                          {t.nav.logout}
                        </button>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </div>
          {/* thin gold progress accent */}
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-gold-300/45 to-transparent" aria-hidden />
        </header>

        {/* Page content */}
        <main className="relative mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          {children}
        </main>
      </div>
    </div>
  );
}
