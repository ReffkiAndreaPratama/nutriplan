import { useState, useEffect } from 'react';
import {
  getNotifications,
  checkNotifications,
  markRead,
  markAllRead,
  deleteNotification,
} from '@/lib/api';
import type { Notification } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Bell, BellRing, CheckCheck, Trash2 } from 'lucide-react';

const TYPE_LABEL: Record<string, string> = {
  MEAL_REMINDER: 'Meal Reminder',
  BUDGET_WARNING: 'Budget Warning',
  WEEKLY_PLAN: 'Weekly Plan',
  GOAL_REMINDER: 'Goal Reminder',
};

const TYPE_BADGE: Record<string, 'default' | 'warning' | 'secondary' | 'outline'> = {
  MEAL_REMINDER: 'default',
  BUDGET_WARNING: 'warning',
  WEEKLY_PLAN: 'secondary',
  GOAL_REMINDER: 'outline',
};

function relativeDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getNotifications()
      .then(setNotifications)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    checkNotifications()
      .then(() => load())
      .catch(() => load());
  }, []);

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      toast({ title: 'Done', description: 'All notifications marked as read' });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to mark all read', variant: 'destructive' });
    }
  };

  const handleClick = async (n: Notification) => {
    if (n.isRead) return;
    try {
      await markRead(n.id);
      load();
    } catch {}
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id);
      load();
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground mt-1">Stay updated on your nutrition plan</p>
        </div>
        {notifications.length > 0 && (
          <Button variant="outline" onClick={handleMarkAll}>
            <CheckCheck className="mr-2 h-4 w-4" /> Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState icon={<Bell className="h-12 w-12" />} title="No notifications" />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={`cursor-pointer transition-colors hover:bg-accent/50 ${
                !n.isRead ? 'border-l-4 border-l-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/10' : ''
              }`}
              onClick={() => handleClick(n)}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <BellRing className="h-5 w-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{n.title}</p>
                    <Badge variant={TYPE_BADGE[n.type]}>{TYPE_LABEL[n.type]}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{n.message}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{relativeDate(n.createdAt)}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
