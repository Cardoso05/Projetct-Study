'use client';

import { Sidebar } from '@/components/layout/sidebar';
import { MobileNav } from '@/components/layout/mobile-nav';
import { PWAProvider } from '@/components/pwa/pwa-provider';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <PWAProvider>
      <div className="min-h-screen bg-background">
        <Sidebar />
        <div className="md:pl-64">
          <main className="min-h-screen pb-20 md:pb-0">{children}</main>
        </div>
        <MobileNav />
      </div>
    </PWAProvider>
  );
}
