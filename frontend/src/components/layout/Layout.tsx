import * as React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import { getToken } from '@/lib/api';

interface LayoutProps {
  title?: string;
  subtitle?: string;
}

export default function Layout({ title, subtitle }: LayoutProps) {
  const [notificationCount, setNotificationCount] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    const token = getToken();
    if (!token) return;

    fetch('/api/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((items) => {
        if (cancelled || !Array.isArray(items)) return;
        const unread = items.filter((n: { isRead?: boolean }) => !n.isRead).length;
        setNotificationCount(unread);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar notificationCount={notificationCount} />
      <Header notificationCount={notificationCount} title={title} subtitle={subtitle} />

      <main className="pb-24 lg:pb-8 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <BottomNav />
    </div>
  );
}