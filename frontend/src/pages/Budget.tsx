import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getProfile, getTracker, getStats, getFoods } from '@/lib/api';
import type { NutritionProfile, TrackerEntry, StatSummary, Food, MealType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/ui/empty-state';
import { ChartCard } from '@/components/ui/chart-card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import {
  Wallet,
  PiggyBank,
  Coffee,
  Sun,
  Moon,
  Cookie,
  Leaf,
  Info,
  TrendingUp,
  UserRound,
} from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const MEALS: { type: MealType; label: string; icon: React.ReactNode }[] = [
  { type: 'BREAKFAST', label: 'Breakfast', icon: <Coffee className="h-5 w-5" /> },
  { type: 'LUNCH', label: 'Lunch', icon: <Sun className="h-5 w-5" /> },
  { type: 'DINNER', label: 'Dinner', icon: <Moon className="h-5 w-5" /> },
  { type: 'SNACK', label: 'Snack', icon: <Cookie className="h-5 w-5" /> },
];

export default function Budget() {
  const [profile, setProfile] = useState<NutritionProfile | null>(null);
  const [entries, setEntries] = useState<TrackerEntry[]>([]);
  const [stats, setStats] = useState<StatSummary | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [budgetMode, setBudgetMode] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    (async () => {
      try {
        const [profileRes, tracker, statRes, foodList] = await Promise.all([
          getProfile(),
          getTracker(today),
          getStats('7'),
          getFoods(),
        ]);
        setProfile(profileRes.profile);
        setEntries(tracker);
        setStats(statRes);
        setFoods(foodList);
      } catch {
        toast({ title: 'Error', description: 'Failed to load budget data', variant: 'error' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const budget = profile?.dailyBudget ?? 0;
  const spent = entries.reduce((sum, e) => sum + (e.price ?? 0), 0);
  const remaining = Math.max(0, budget - spent);
  const over = budget > 0 && spent > budget;
  const usedPct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;

  const avgSpending = stats?.avgSpending ?? 0;
  const projectedWeek = avgSpending * 7;
  const weeklyBudget = budget * 7;
  const overWeekly = weeklyBudget > 0 && projectedWeek > weeklyBudget;

  const picks = foods
    .filter((f) => (f.estimatedPrice ?? 0) > 0 && f.estimatedPrice <= 7000)
    .map((food) => ({ food, ratio: (food.protein ?? 0) / food.estimatedPrice }))
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Budget Meal Planner</h1>
        <p className="text-muted-foreground mt-1">Stick to your daily food budget without compromising nutrition</p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3 p-6">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-2 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !profile ? (
        <EmptyState
          icon={<UserRound className="h-12 w-12" />}
          title="No nutrition profile yet"
          description="Set up your profile with a daily budget to start planning affordable meals."
          action={<Link to="/profile"><Button>Set Up Profile</Button></Link>}
        />
      ) : (
        <>
          <Card className={over ? 'border-destructive' : undefined}>
            <CardContent className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Daily Budget Target</p>
                    <p className="text-2xl font-bold">{formatIDR(budget)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Spent Today</p>
                    <p className="text-2xl font-bold">{formatIDR(spent)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <PiggyBank className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Remaining</p>
                    <p className="text-2xl font-bold">{formatIDR(remaining)}</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 space-y-1.5">
                <Progress value={usedPct} color={over ? 'bg-destructive' : undefined} />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{Math.round(usedPct)}% of daily budget used</span>
                  {over && <span className="font-semibold text-destructive">Over budget today!</span>}
                </div>
              </div>
            </CardContent>
          </Card>

          <div>
            <h2 className="text-lg font-semibold tracking-tight">Breakdown by Meal</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MEALS.map((m) => {
                const amount = entries
                  .filter((e) => e.mealType === m.type)
                  .reduce((sum, e) => sum + (e.price ?? 0), 0);
                const pct = budget > 0 ? Math.min(100, (amount / budget) * 100) : 0;
                return (
                  <ChartCard
                    key={m.type}
                    title={m.label}
                    value={formatIDR(amount)}
                    icon={m.icon}
                    sub="Daily budget target"
                    progress={pct}
                  />
                );
              })}
            </div>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Weekly Estimate</p>
                  <p className="mt-1 text-2xl font-bold">{formatIDR(projectedWeek)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    avg {formatIDR(avgSpending)}/day from the last 7 days · vs {formatIDR(weeklyBudget)} weekly budget
                  </p>
                </div>
                <Badge variant={overWeekly ? 'warning' : 'success'}>
                  {overWeekly
                    ? `${formatIDR(projectedWeek - weeklyBudget)} over weekly budget`
                    : 'Under weekly budget'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <div>
              <p className="font-semibold">Budget Friendly Mode</p>
              <p className="text-sm text-muted-foreground">Show affordable, protein-rich food picks under Rp7,000</p>
            </div>
            <Button variant={budgetMode ? 'default' : 'outline'} onClick={() => setBudgetMode((v) => !v)}>
              <Leaf className="mr-2 h-4 w-4" />
              {budgetMode ? 'Mode On' : 'Mode Off'}
            </Button>
          </div>

          {budgetMode && (
            <Card>
              <CardHeader>
                <CardTitle>Budget Friendly picks</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {picks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No affordable picks found.</p>
                ) : (
                  picks.map(({ food, ratio }) => (
                    <div
                      key={food.id}
                      className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{food.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatIDR(food.estimatedPrice)} · {food.protein}g protein
                        </p>
                      </div>
                      <Badge variant="success">{ratio.toFixed(1)}g/Rp</Badge>
                    </div>
                  ))
                )}
                <p className="pt-2 text-xs text-muted-foreground">
                  Prioritizes affordable, nutritious local foods: eggs, tempe, tofu, chicken, vegetables, bananas, and local staples.
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="flex items-start gap-3 p-6">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm text-muted-foreground">
                These suggestions are for general informational purposes and are not medical or financial advice.
                Always consult a qualified professional for decisions about your personal health and budget.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}