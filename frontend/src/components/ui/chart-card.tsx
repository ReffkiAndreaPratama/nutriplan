import * as React from 'react';
import { Card } from './card';
import { Progress } from './progress';
import { cn } from '@/lib/utils';

export interface ChartCardProps {
  title: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  sub?: string;
  progress?: number;
  progressValue?: number | string;
  color?: string;
  className?: string;
}

function ChartCard({
  title,
  value,
  icon,
  sub,
  progress,
  progressValue,
  color,
  className,
}: ChartCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {icon ? (
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary [&_svg]:h-5 [&_svg]:w-5',
              color
            )}
          >
            {icon}
          </div>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {typeof progress !== 'undefined' ? (
        <div className="mt-3 space-y-1">
          <Progress value={progress} />
          {typeof progressValue !== 'undefined' ? (
            <p className="text-xs text-muted-foreground">{progressValue}</p>
          ) : null}
        </div>
      ) : null}
      {sub ? <p className="mt-2 text-xs text-muted-foreground">{sub}</p> : null}
    </Card>
  );
}

export { ChartCard };