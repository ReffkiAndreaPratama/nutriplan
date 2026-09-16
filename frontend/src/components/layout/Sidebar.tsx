import * as React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Apple,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarRange,
  Heart,
  LayoutDashboard,
  Leaf,
  Lightbulb,
  LogOut,
  Package,
  Scale,
  ShoppingCart,
  Sparkles,
  Target,
  Trophy,
  Droplets,
  User,
  Utensils,
  Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth';

interface SidebarProps {
  notificationCount?: number;
}

interface NavItemProps {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  end?: boolean;
  badge?: number;
}

function NavItem({ to, icon: Icon, label, end, badge }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-emerald-600 text-white'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
      {badge ? (
        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold text-emerald-700">
          {badge > 9 ? '9+' : badge}
        </span>
      ) : null}
    </NavLink>
  );
}

const navItems: Omit<NavItemProps, 'badge'>[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/recommendations', label: 'Recommendations', icon: Sparkles },
  { to: '/meal-planner', label: 'Meal Planner', icon: Calendar },
  { to: '/weekly-planner', label: 'Weekly Planner', icon: CalendarRange },
  { to: '/tracker', label: 'Food Tracker', icon: Utensils },
  { to: '/budget', label: 'Budget', icon: Wallet },
  { to: '/foods', label: 'Foods', icon: Apple },
  { to: '/recipes', label: 'Recipes', icon: BookOpen },
  { to: '/pantry', label: 'Pantry', icon: Package },
  { to: '/shopping-list', label: 'Shopping List', icon: ShoppingCart },
  { to: '/statistics', label: 'Statistics', icon: BarChart3 },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/water', label: 'Water', icon: Droplets },
  { to: '/weight', label: 'Weight', icon: Scale },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/insights', label: 'Insights', icon: Lightbulb },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
];

function Sidebar({ notificationCount = 0 }: SidebarProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-card lg:flex">
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
          <Leaf className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight">NutriPlan</span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 scrollbar-thin">
        {navItems.map((item) => (
          <NavItem
            key={item.to}
            {...item}
            badge={item.to === '/notifications' ? notificationCount : undefined}
          />
        ))}
      </nav>

      <div className="border-t p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="mb-3 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Log out</span>
        </button>
        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          Nutrient tracking is for informational purposes only and is not medical advice.
        </p>
      </div>
    </aside>
  );
}

export { Sidebar };