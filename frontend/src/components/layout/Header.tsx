import * as React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Leaf } from 'lucide-react';

interface HeaderProps {
  notificationCount?: number;
  title?: string;
  subtitle?: string;
}

function Header({ notificationCount = 0, title, subtitle }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
            <Leaf className="h-4 w-4 text-white" />
          </div>
          <span className="text-base font-bold tracking-tight">NutriPlan</span>
        </Link>

        <Link
          to="/notifications"
          aria-label="Notifications"
          className="relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Bell className="h-5 w-5" />
          {notificationCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
              {notificationCount > 9 ? '9+' : notificationCount}
            </span>
          ) : null}
        </Link>
      </div>

      {title ? (
        <div className="px-4 pb-3">
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
          {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
      ) : null}
    </header>
  );
}

export { Header };