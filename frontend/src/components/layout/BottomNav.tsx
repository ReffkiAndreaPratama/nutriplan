import * as React from 'react';
import { NavLink } from 'react-router-dom';
import { Calendar, LayoutDashboard, Sparkles, User, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomNavItemProps {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  end?: boolean;
}

function BottomNavItem({ to, icon: Icon, label, end }: BottomNavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors',
          isActive ? 'text-emerald-600' : 'text-muted-foreground hover:text-foreground'
        )
      }
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>
    </NavLink>
  );
}

const items: Omit<BottomNavItemProps, 'end'>[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/recommendations', label: 'Meals', icon: Sparkles },
  { to: '/meal-planner', label: 'Planner', icon: Calendar },
  { to: '/tracker', label: 'Tracker', icon: Utensils },
  { to: '/profile', label: 'Profile', icon: User },
];

function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur lg:hidden">
      <div className="grid grid-cols-5 px-2 py-1.5 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => (
          <BottomNavItem key={item.to} {...item} end={item.to === '/'} />
        ))}
      </div>
    </nav>
  );
}

export { BottomNav };