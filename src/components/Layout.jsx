import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import BottomNav from '@/components/layout/BottomNav';
import StatusSync from '@/components/ace/StatusSync';

export default function Layout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur md:hidden">
        <div className="flex h-14 items-center gap-2.5 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-[11px] font-bold text-primary-foreground">
            ACE
          </div>
          <div className="leading-none">
            <p className="text-[13px] font-bold tracking-tight">ACE</p>
            <p className="mt-1 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">Controle de visitas</p>
          </div>
          <div className="ml-auto"><StatusSync /></div>
        </div>
      </header>
      <main className="pb-28 md:pb-12 md:pl-[248px]">
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 md:px-10 md:pt-10">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
