import type { ReactNode } from 'react';
import { ThemeToggle } from '../../components/common';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-bg px-4 py-12 text-text">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <img
            src="/pwa-192x192.png"
            alt="Tovam logo"
            className="mx-auto mb-4 h-12 w-12 rounded-2xl object-cover shadow-md"
          />
          <p className="text-xs font-semibold tracking-wider text-primary-soft">
            PERSONAL OS
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-text-muted">{subtitle}</p>
        </div>

        <section className="rounded-2xl border border-border bg-surface-card p-6 shadow-xl shadow-black/10">
          {children}
        </section>
      </div>
    </main>
  );
}

