'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Package,
  Route,
  History,
  BarChart3,
  ShieldAlert,
  Settings,
  LogOut,
  QrCode,
  ChevronLeft,
  ChevronRight,
  ScanLine,
} from 'lucide-react';
import { useState } from 'react';
import { signOut } from '@/lib/auth';
import { useRouter } from 'next/navigation';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'Products', href: '/products', icon: Package, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'Supply Chain', href: '/supply-chain', icon: Route, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'Transactions', href: '/transactions', icon: History, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'Analytics', href: '/analytics', icon: BarChart3, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'AI Alerts', href: '/ai-alerts', icon: ShieldAlert, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'QR Codes', href: '/qr-codes', icon: QrCode, roles: ['admin', 'manufacturer', 'distributor', 'retailer'] },
  { name: 'Verify Product', href: '/verify', icon: ScanLine, roles: ['admin', 'manufacturer', 'distributor', 'retailer', 'customer'] },
  { name: 'Settings', href: '/settings', icon: Settings, roles: ['admin', 'manufacturer', 'distributor', 'retailer', 'customer'] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();

  const role = profile?.role || 'customer';

  const filteredNav = navItems.filter((item) => item.roles.includes(role));

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-card border-r border-border transition-all duration-300 flex flex-col',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-border">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Route className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-foreground">TraceChain</span>
          </Link>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mx-auto">
            <Route className="w-5 h-5 text-primary-foreground" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-md hover:bg-muted text-muted-foreground"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {filteredNav.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
              title={collapsed ? item.name : undefined}
            >
              <item.icon className={cn('w-5 h-5 shrink-0', isActive && 'text-primary')} />
              {!collapsed && <span>{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <button
          onClick={handleSignOut}
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors w-full',
            collapsed && 'justify-center'
          )}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
