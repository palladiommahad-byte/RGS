'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { roleLabel } from '@riad/shared';
import { ChevronDown, KeyRound, LogOut } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { ChangePasswordDialog } from '@/components/change-password-dialog';
import { LanguageMenu } from '@/components/language-menu';
import { Link } from '@/i18n/navigation';
import { DEMO_ROLE_KEY } from '@/lib/demo';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from './nav-items';
import { NotificationCenter } from './notification-center';

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

const panel =
  'z-50 rounded-2xl border bg-popover text-popover-foreground shadow-lg outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95';
const roundButton =
  'relative flex size-9 items-center justify-center rounded-full bg-muted/70 text-foreground/80 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent';

/** Top-right of every staff page: language, the notification center and the account menu. */
export function TopBarActions() {
  const { can } = useAuth();
  return (
    <div className="flex items-center gap-1.5">
      <LanguageMenu />
      {can('stays.read', 'rooms.read', 'expenses.read_all', 'expenses.write_petty_cash') && (
        <NotificationCenter
          buttonClassName={cn(roundButton, 'bg-amber-50 text-amber-600 hover:bg-amber-100 data-[state=open]:bg-amber-100')}
          panelClassName={panel}
        />
      )}
      <UserMenu />
    </div>
  );
}

function UserMenu() {
  const t = useTranslations();
  const locale = useLocale();
  const { user, logout, can } = useAuth();
  // Settings (and any other item kept out of the sidebar) opens from here.
  const menuLinks = NAV_ITEMS.filter((i) => i.bottom && can(...i.anyOf));
  const [changingPassword, setChangingPassword] = useState(false);
  const roleName = roleLabel(user.role, locale);
  const item =
    'flex h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] outline-none select-none data-[highlighted]:bg-accent';

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          className="flex items-center gap-2 rounded-full p-0.5 pe-2 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
          aria-label={t('common.account')}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-background">
            {initials(user.name)}
          </span>
          <span className="hidden min-w-0 text-start leading-tight lg:block">
            <span className="block max-w-40 truncate text-[13px] font-medium">{user.name}</span>
            <span className="block text-[11px] text-muted-foreground">{roleName}</span>
          </span>
          <ChevronDown className="hidden size-3.5 text-muted-foreground lg:block" aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={8} collisionPadding={12} className={cn(panel, 'w-64 p-1.5')}>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground" aria-hidden>
                {initials(user.name)}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="truncate font-medium">{user.name}</div>
                <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                <div className="mt-1 inline-block rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-900">{roleName}</div>
              </div>
            </div>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            {menuLinks.map((l) => (
              <DropdownMenu.Item key={l.key} asChild className={item}>
                <Link href={l.href}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700" aria-hidden>
                    <l.icon className="size-4" />
                  </span>
                  {t(`nav.${l.key}`)}
                </Link>
              </DropdownMenu.Item>
            ))}
            {/* The shared login of a demo site keeps its password (the API refuses it too). */}
            {user.role.key !== DEMO_ROLE_KEY && (
              <DropdownMenu.Item className={item} onSelect={() => setChangingPassword(true)}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700" aria-hidden>
                  <KeyRound className="size-4" />
                </span>
                {t('account.changePassword')}
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item className={cn(item, 'text-destructive data-[highlighted]:bg-red-50')} onSelect={() => void logout()}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600" aria-hidden>
                <LogOut className="size-4 rtl:rotate-180" />
              </span>
              {t('common.logout')}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <ChangePasswordDialog open={changingPassword} onOpenChange={setChangingPassword} />
    </>
  );
}
