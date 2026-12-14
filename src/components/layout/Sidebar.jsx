import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { navItems } from '@/lib/nav';
import StatusSync from '@/components/ace/StatusSync';

export default function Sidebar() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-[248px] flex-col border-r border-border/80 bg-card md:flex">
      <div className="flex items-center gap-2.5 px-5 pb-6 pt-7">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-[11px] font-bold text-primary-foreground">
          ACE
        </div>
        <div className="leading-none">
          <p className="text-[14px] font-bold tracking-tight">ACE</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Endemias</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                isActive
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              }`
            }
          >
            <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border/80 px-4 py-4">
        <p className="truncate text-[13px] font-semibold">{user?.full_name || 'Agente'}</p>
        <p className="truncate text-[11px] text-muted-foreground">{user?.email || ''}</p>
        <div className="mt-3"><StatusSync /></div>
      </div>
    </aside>
  );
}
