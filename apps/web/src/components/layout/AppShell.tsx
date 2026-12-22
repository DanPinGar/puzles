'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Compass,
  Grid2x2,
  History,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Settings,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import type { UserProfile } from '@/lib/repository/types';
import { cn } from '@/lib/utils';

interface AppShellProps {
  user: UserProfile;
  pendingMistakesCount?: number;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/', label: 'Inicio', shortLabel: 'Inicio', icon: LayoutDashboard },
  { href: '/simulacros', label: 'Simulacros', shortLabel: 'Simulacros', icon: Timer },
  { href: '/categorias', label: 'Categorías', shortLabel: 'Categorías', icon: Grid2x2 },
  { href: '/repaso', label: 'Fallos y Favoritas', shortLabel: 'Repaso', icon: RotateCcw },
  { href: '/competencial', label: 'Competencial Tragsa', shortLabel: 'Competencial', icon: Compass },
  { href: '/historial', label: 'Historial', shortLabel: 'Historial', icon: History },
  { href: '/ajustes', label: 'Perfil y Ajustes', shortLabel: 'Ajustes', icon: Settings },
];

export function AppShell({ user, pendingMistakesCount = 0, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const daysUntilExam = user.targetExamDate
    ? Math.ceil((new Date(user.targetExamDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 to-blue-900 text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-slate-900">PsicoTragsa Pro</div>
            <div className="truncate text-xs text-slate-500">Reposición Específica</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200/80'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className={cn('h-4 w-4', active ? 'text-teal-700' : 'text-slate-400')} />
                  {item.label}
                </span>
                {item.href === '/repaso' && pendingMistakesCount > 0 && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                    {pendingMistakesCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {daysUntilExam !== null && daysUntilExam >= 0 && (
          <div className="mx-3 mb-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">Objetivo Examen</div>
            <div className="mt-0.5 text-lg font-bold text-teal-950">
              {daysUntilExam === 0 ? '¡Hoy es el examen!' : `Faltan ${daysUntilExam} días`}
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900">
                {user.displayName}
                {user.role === 'admin' && (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-600" aria-label="Administrador" />
                )}
              </div>
              <div className="truncate text-xs text-slate-500">
                {user.email.endsWith('.local') ? `@${user.email.split('@')[0]}` : user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Cerrar sesión"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-700 to-blue-900 text-white">
            <BookOpen className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900">PsicoTragsa Pro</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/historial"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Historial"
          >
            <BarChart3 className="h-5 w-5" />
          </Link>
          <Link
            href="/ajustes"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800"
            aria-label="Perfil y ajustes"
          >
            {user.displayName.slice(0, 2).toUpperCase()}
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="pb-24 lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5 px-1 pt-1.5">
          {[NAV_ITEMS[0]!, NAV_ITEMS[1]!, NAV_ITEMS[2]!, NAV_ITEMS[3]!, NAV_ITEMS[4]!].map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors',
                  active ? 'text-teal-700' : 'text-slate-500',
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'stroke-[2.4]')} />
                <span className="truncate">{item.shortLabel}</span>
                {item.href === '/repaso' && pendingMistakesCount > 0 && (
                  <span className="absolute right-2 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {pendingMistakesCount > 99 ? '99+' : pendingMistakesCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
