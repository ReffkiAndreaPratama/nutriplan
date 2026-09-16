import { useState, useEffect } from 'react';
import { getInsights } from '@/lib/api';
import type { Insight } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';

const ICON_MAP = {
  positive: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
  info: <Lightbulb className="h-5 w-5 text-blue-500" />,
};

const BORDER_MAP = {
  positive: 'border-l-emerald-500',
  warning: 'border-l-amber-500',
  info: 'border-l-blue-500',
};

const BG_MAP = {
  positive: 'bg-emerald-50 dark:bg-emerald-950/20',
  warning: 'bg-amber-50 dark:bg-amber-950/20',
  info: 'bg-blue-50 dark:bg-blue-950/20',
};

export default function Insights() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getInsights()
      .then(setInsights)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Smart Insights</h1>
        <p className="text-muted-foreground mt-1">Personalized tips based on your eating habits</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : insights.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="h-12 w-12" />}
          title="No insights yet"
          description="Start logging meals to receive personalized insights"
        />
      ) : (
        <div className="space-y-3">
          {insights.map((insight, i) => (
            <Card key={i} className={`border-l-4 ${BORDER_MAP[insight.type]}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 shrink-0 rounded-lg p-2 ${BG_MAP[insight.type]}`}>
                    {ICON_MAP[insight.type]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium">{insight.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{insight.message}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground">
            Insights are generated from your logged data and are not medical diagnoses.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
