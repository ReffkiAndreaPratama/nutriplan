import { useState, useEffect } from 'react';
import { getGamification } from '@/lib/api';
import type { Gamification, BadgeWithState } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Trophy, Flame, Award, Lock } from 'lucide-react';

const COLOR_MAP: Record<string, string> = {
  emerald: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  sky: 'bg-sky-100 text-sky-700 border-sky-200',
  amber: 'bg-amber-100 text-amber-700 border-amber-200',
  blue: 'bg-blue-100 text-blue-700 border-blue-200',
  green: 'bg-green-100 text-green-700 border-green-200',
  orange: 'bg-orange-100 text-orange-700 border-orange-200',
  lime: 'bg-lime-100 text-lime-700 border-lime-200',
  purple: 'bg-purple-100 text-purple-700 border-purple-200',
  teal: 'bg-teal-100 text-teal-700 border-teal-200',
  violet: 'bg-violet-100 text-violet-700 border-violet-200',
};

export default function Achievements() {
  const [data, setData] = useState<Gamification | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getGamification()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-40 rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const earned = data.badges.filter((b) => b.earned).length;
  const nextLevelXp = data.xpToNext;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Achievements</h1>
        <p className="text-muted-foreground mt-1">Level up by tracking meals, hitting goals, and staying consistent</p>
      </div>

      <Card className="bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 border-amber-200">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-4xl shadow-lg">
              🏆
            </div>
            <div className="flex-1 w-full">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Level</p>
                  <p className="text-4xl font-bold text-amber-700">{data.level}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-muted-foreground">Total XP</p>
                  <p className="text-2xl font-bold text-amber-800">{data.xp.toLocaleString()} XP</p>
                </div>
              </div>
              <div className="mt-4">
                <Progress value={data.levelProgress} className="h-3 bg-amber-200/60" />
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-xs text-muted-foreground">
                    {data.levelProgress}% to next level
                  </span>
                  <span className="text-xs font-medium text-amber-700">{nextLevelXp.toLocaleString()} XP needed</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white/70 p-3 text-center border border-amber-200">
              <Flame className="mx-auto h-5 w-5 text-orange-500" />
              <p className="mt-1 text-2xl font-bold text-amber-800">{data.streak} <span className="text-xs font-medium text-muted-foreground">day streak</span></p>
            </div>
            <div className="rounded-xl bg-white/70 p-3 text-center border border-amber-200">
              <Award className="mx-auto h-5 w-5 text-purple-500" />
              <p className="mt-1 text-2xl font-bold text-amber-800">{earned}/{data.badges.length} <span className="text-xs font-medium text-muted-foreground">badges</span></p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/70 p-3 text-center border border-amber-200">
              <Trophy className="mx-auto h-5 w-5 text-amber-500" />
              <p className="mt-1 text-2xl font-bold text-amber-800">{data.bestStreak} <span className="text-xs font-medium text-muted-foreground">best streak</span></p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.badges.map((badge: BadgeWithState) => {
          const style = COLOR_MAP[badge.color] ?? COLOR_MAP.emerald;
          return (
            <Card key={badge.id} className={badge.earned ? cn('border-opacity-60', style) : 'opacity-90'} data-testid="badge-card">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-2xl ${badge.earned ? style : 'bg-muted text-muted-foreground border'}`}>
                    {badge.earned ? badge.icon : <Lock className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold truncate">{badge.name}</p>
                      {badge.earned ? (
                        <Badge variant="success">Earned</Badge>
                      ) : (
                        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Locked</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{badge.description}</p>
                    <div className="mt-2">
                      <Progress value={Math.min(100, (badge.progress / badge.target) * 100)} className="h-1.5" />
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {Math.min(badge.progress, badge.target)}/{badge.target} · +{badge.xpReward} XP
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}