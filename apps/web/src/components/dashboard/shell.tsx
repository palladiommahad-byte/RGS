'use client';

import { ChevronsLeft, Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { BrandMark } from '@/components/brand-mark';
import { DemoBadge } from '@/components/demo-badge';
import { Button } from '@/components/ui/button';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, NAV_SECTIONS, type NavItem } from './nav-items';
import { TopBarActions } from './top-bar';

const COLLAPSED_KEY = 'riad.sidebarCollapsed';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { user, can } = useAuth();
  const [open, setOpen] = useState(false);
  // Computers: the sidebar can fold to icons only; the choice is remembered on this device.
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === '1');
    } catch {
      // storage unavailable: keep it open
    }
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? '0' : '1');
      } catch {
        // not remembered, still toggled
      }
      return !c;
    });
  };
  const c = collapsed;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const visible = NAV_ITEMS.filter((i) => can(...i.anyOf));
  // Settings lives in the account menu (top right), not in the sidebar.
  const main = visible.filter((i) => !i.bottom);
  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const navLink = (item: NavItem) => {
    const active = isActive(item.href);
    const label = t(`nav.${item.key}`);
    return (
      <li key={item.key}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          title={c ? label : undefined}
          className={cn(
            // Filled pill for the page you are on; the others plain grey with thin icons.
            'flex h-12 items-center gap-3.5 rounded-2xl px-4 text-[15px] font-medium transition-colors',
            c && 'lg:justify-center lg:px-0',
            active
              ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
              : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground',
          )}
        >
          <item.icon className="size-[22px] shrink-0" strokeWidth={active ? 2 : 1.6} aria-hidden />
          <span className={cn('truncate', c && 'lg:sr-only')}>{label}</span>
        </Link>
      </li>
    );
  };

  return (
    <div className="min-h-dvh bg-background print:bg-white">
      {open && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} aria-hidden />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-40 flex w-64 flex-col border-e bg-card transition-[transform,width] print:hidden',
          c && 'lg:w-[76px]',
          !open && 'max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full',
        )}
      >
        <Button
          variant="outline"
          size="icon"
          onClick={toggleCollapsed}
          aria-label={c ? t('common.expandMenu') : t('common.collapseMenu')}
          title={c ? t('common.expandMenu') : t('common.collapseMenu')}
          aria-expanded={!c}
          className="absolute -end-3.5 top-[18px] z-10 hidden size-7 rounded-full bg-card shadow-sm max-lg:hidden lg:flex"
        >
          <ChevronsLeft className={cn('size-4 text-primary transition-transform', c ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180')} />
        </Button>
        <div className={cn('flex h-14 items-center justify-between gap-2 px-5 lg:h-16', c && 'lg:justify-center lg:px-0 lg:[&>span>span:last-child]:hidden')}>
          <BrandMark name={user.riad.name} logoVersion={user.riad.logoVersion} />
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen(false)}
            aria-label={t('common.closeMenu')}
          >
            <X />
          </Button>
        </div>

        <nav className={cn('flex flex-1 flex-col overflow-y-auto px-4 pb-4', c && 'lg:px-3')} aria-label={t('common.mainMenu')}>
          {NAV_SECTIONS.map((section) => {
            const items = main.filter((i) => i.section === section);
            if (!items.length) return null;
            return (
              <div key={section} className="flex flex-col gap-1 pt-6 first:pt-1">
                <span className={cn('px-4 pb-1.5 text-[11px] font-medium tracking-[0.12em] text-muted-foreground/80 uppercase', c && 'lg:sr-only')}>
                  {t(`navSection.${section}`)}
                </span>
                {c && <span className="mx-3 mb-1 hidden border-t lg:block" aria-hidden />}
                <ul className="flex flex-col gap-1">{items.map(navLink)}</ul>
              </div>
            );
          })}
        </nav>

      </aside>

      <div className={cn('transition-[padding] lg:ps-64 print:ps-0', c && 'lg:ps-[76px]')}>
        {/* A bar of its own: white, with a line and a soft shadow, above the grey page. */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card/95 px-4 shadow-[0_1px_3px_0_rgb(0_0_0/0.04)] backdrop-blur lg:h-16 lg:px-8 print:hidden">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label={t('common.openMenu')}>
            <Menu />
          </Button>
          {/* Narrow phones: the logo only, so the top-bar buttons keep their room. */}
          <div className="min-w-0 lg:hidden max-[419px]:[&_[data-brand-name]]:sr-only">
            <BrandMark name={user.riad.name} logoVersion={user.riad.logoVersion} />
          </div>
          {can('stays.read') && <TopSearch />}
          <div className="ms-auto flex items-center gap-2 sm:gap-3">
            <DemoBadge compact />
            <TopBarActions />
          </div>
        </header>
        {/* Full width: pages use the whole screen beside the sidebar. */}
        <main className="w-full p-4 md:px-8 md:pt-2 md:pb-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}

/** Top-bar search (tablets and computers): finds stays by guest name or booking reference. */
function TopSearch() {
  const t = useTranslations();
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      className="relative hidden w-full max-w-sm md:block"
      onSubmit={(e) => {
        e.preventDefault();
        const term = q.trim();
        router.push(term ? `/dashboard/stays?q=${encodeURIComponent(term)}` : '/dashboard/stays');
      }}
    >
      <Search className="pointer-events-none absolute start-3 top-1/2 size-[15px] -translate-y-1/2 text-primary" aria-hidden />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('common.searchStays')}
        aria-label={t('common.searchStays')}
        className="h-9 w-full rounded-lg border border-transparent bg-muted/60 ps-9 pe-3 text-[13px] outline-none transition-colors placeholder:text-muted-foreground hover:bg-muted focus-visible:border-ring focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/40"
      />
    </form>
  );
}
