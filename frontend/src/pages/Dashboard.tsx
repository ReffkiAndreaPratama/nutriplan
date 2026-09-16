import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import {
  getProfile,
  getSummary,
  getMealPlans,
  getRecommendations,
  getGamification,
  getWater,
  getWeight,
  getChallenges,
  addWater,
} from '@/lib/api';
import type {
  ProfileWithExtras,
  TrackerSummary,
  MealType,
  MealPlan,
  FoodRanking,
  Gamification,
  WaterData,
  WeightData,
  ChallengesData,
} from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ChartCard } from '@/components/ui/chart-card';
import { Celebration } from '@/components/ui/celebration';
import { toast } from '@/components/ui/toast';
import { Flame, Beef, Wheat, Droplets, Wallet, Leaf, ArrowRight, Clock, ChevronRight, Scale, Plus } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

function nutritionScore(summary: TrackerSummary, profile: any) {
  if (!profile) return 0;
  const calRatio = Math.min(100, (summary.calories / profile.dailyCalorieTarget) * 100);
  const proRatio = Math.min(100, (summary.protein / profile.dailyProteinTarget) * 100);
  const budgetRatio = summary.price <= profile.dailyBudget
    ? (summary.price / profile.dailyBudget) * 100
    : 100;
  return Math.round((calRatio + proRatio + budgetRatio) / 3);
}

function scoreLabel(score: number) {
  if (score >= 80) return 'Great';
  if (score >= 50) return 'Good';
  return 'Needs attention';
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function estimateItemCalories(item: any): number {
  if (item.food) {
    return item.food.calories * item.portion;
  }
  if (item.recipe) {
    const nps = item.recipe.nutritionPerServing;
    if (nps) {
      return (nps.calories ?? 0) * item.portion;
    }
  }
  return 0;
}

const MEAL_LABELS: Record<string, string> = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  SNACK: 'Snack',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [extras, setExtras] = useState<ProfileWithExtras | null>(null);
  const [summary, setSummary] = useState<TrackerSummary | null>(null);
  const [plans, setPlans] = useState<Record<MealType, MealPlan[]> | null>(null);
  const [recommendations, setRecommendations] = useState<FoodRanking[]>([]);
  const [gamification, setGamification] = useState<Gamification | null>(null);
  const [water, setWater] = useState<WaterData | null>(null);
  const [weight, setWeight] = useState<WeightData | null>(null);
  const [challenges, setChallenges] = useState<ChallengesData | null>(null);
  const [celebration, setCelebration] = useState<{ title: string; subtitle?: string; icon?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const today = new Date().toISOString().slice(0, 10);
        const [p, s, m, r, g, w, wt, ch] = await Promise.allSettled([
          getProfile(),
          getSummary(today),
          getMealPlans(today),
          getRecommendations(),
          getGamification(),
          getWater(today),
          getWeight(),
          getChallenges(),
        ]);

        const extracts = (x: PromiseSettledResult<any>) => (x.status === 'fulfilled' ? x.value : null);
        setExtras(extracts(p));
        setSummary(extracts(s));
        setPlans(extracts(m));
        setRecommendations(extracts(r) ?? []);
        const gData: Gamification | null = extracts(g);
        setGamification(gData);
        setWater(extracts(w));
        setWeight(extracts(wt));
        const chData: ChallengesData | null = extracts(ch);
        setChallenges(chData);

        if (gData) {
          const lastLevel = Number(sessionStorage.getItem('nutriplan_last_level') ?? '0');
          if (lastLevel > 0 && gData.level > lastLevel) {
            setCelebration({
              title: `Level Up! You're now Level ${gData.level}`,
              subtitle: `${gData.xp.toLocaleString()} total XP earned`,
              icon: '🚀',
            });
          }
          sessionStorage.setItem('nutriplan_last_level', String(gData.level));
        }

        if (chData && chData.challenges) {
          const stored: string[] = JSON.parse(sessionStorage.getItem('nutriplan_done_challenges') ?? '[]');
          const fresh = chData.challenges.filter((c) => c.completed && !stored.includes(c.code));
          if (fresh.length > 0) {
            setCelebration({
              title: 'Challenge completed!',
              subtitle: `"${fresh[0].title}" · +${fresh[0].xpReward} XP`,
              icon: fresh[0].icon,
            });
            sessionStorage.setItem(
              'nutriplan_done_challenges',
              JSON.stringify([...new Set([...stored, ...fresh.map((c) => c.code)])])
            );
          }
        }
      } catch {
        toast({ title: 'Error', description: 'Failed to load dashboard', variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleQuickWater = async () => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const res = await addWater(today, 250);
      if (res.targetReached && res.xpAwarded > 0) {
        toast({ title: 'Water target reached!', description: `+${res.xpAwarded} XP earned`, variant: 'success' });
      }
      toast({ title: 'Added', description: '250 ml water logged' });
      const w = await getWater(today);
      setWater(w);
    } catch {
      toast({ title: 'Error', description: 'Failed to log water', variant: 'destructive' });
    }
  };

  const profile = extras?.profile;
  const score = summary && profile ? nutritionScore(summary, profile) : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-6">
        <Skeleton className="h-10 w-80" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in min-h-screen bg-gray-50 p-6 max-w-7xl mx-auto space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {getGreeting()}, {user?.name ?? 'there'} 👋
          </h1>
          <p className="text-muted-foreground mt-1">Here's your nutrition overview for today</p>
        </div>
      </div>

      {/* Gamification strip */}
      {gamification && (
        <Card className="hero-gradient border-emerald-200/60 dark:border-emerald-900/40">
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-3xl shadow-lg">
                🏆
              </div>
              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xl font-bold">Level {gamification.level}</p>
                  <p className="text-sm text-muted-foreground">{gamification.xp.toLocaleString()} XP</p>
                </div>
                <Progress value={gamification.levelProgress} className="mt-2 h-2.5" />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-orange-500" /> {gamification.streak} day streak</span>
                  <span>Best: {gamification.bestStreak}</span>
                  <span>{gamification.badges.filter((b) => b.earned).length}/{gamification.badges.length} badges earned</span>
                  <Link to="/achievements" className="font-medium text-primary hover:underline">View all →</Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profile empty state */}
      {profile && (
        <>
          {/* Nutrition Score */}
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="text-center sm:text-left flex-1">
                  <p className="text-sm font-medium text-muted-foreground mb-1">Nutrition Score</p>
                  <div className="text-5xl font-bold text-green-700">{score}<span className="text-2xl text-muted-foreground">/100</span></div>
                  <p className="text-sm text-green-600 mt-1 font-medium">{scoreLabel(score)}</p>
                </div>
                <div className="w-full sm:w-1/2">
                  <Progress value={score} className="h-4" />
                  <p className="text-xs text-muted-foreground mt-2">Based on calorie, protein, and budget targets</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Nutrition ChartCards */}
          {summary && profile && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <ChartCard
                title="Calories"
                value={`${Math.round(summary.calories)} / ${profile.dailyCalorieTarget} kcal`}
                icon={<Flame className="h-5 w-5 text-orange-500" />}
                progress={Math.min(100, (summary.calories / profile.dailyCalorieTarget) * 100)}
                progressValue="kcal consumed"
                color="orange"
              />
              <ChartCard
                title="Protein"
                value={`${Math.round(summary.protein)} / ${profile.dailyProteinTarget} g`}
                icon={<Beef className="h-5 w-5 text-red-500" />}
                progress={Math.min(100, (summary.protein / profile.dailyProteinTarget) * 100)}
                progressValue="g consumed"
                color="red"
              />
              <ChartCard
                title="Carbs"
                value={`${Math.round(summary.carbs)} / ${profile.dailyCarbTarget} g`}
                icon={<Wheat className="h-5 w-5 text-yellow-500" />}
                progress={Math.min(100, (summary.carbs / profile.dailyCarbTarget) * 100)}
                progressValue="g consumed"
                color="yellow"
              />
              <ChartCard
                title="Fat"
                value={`${Math.round(summary.fat)} / ${profile.dailyFatTarget} g`}
                icon={<Droplets className="h-5 w-5 text-blue-500" />}
                progress={Math.min(100, (summary.fat / profile.dailyFatTarget) * 100)}
                progressValue="g consumed"
                color="blue"
              />
              <ChartCard
                title="Budget"
                value={formatIDR(summary.price)}
                icon={<Wallet className="h-5 w-5 text-green-500" />}
                sub={`${formatIDR(profile.dailyBudget - summary.price)} remaining today`}
                color={summary.price > profile.dailyBudget ? 'red' : 'green'}
              />
            </div>
          )}

          {/* Quick actions: water + weight */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-sky-500" /> Water Today
                </CardTitle>
              </CardHeader>
              <CardContent>
                {water ? (
                  <>
                    <p className="text-2xl font-bold text-sky-600">
                      {Math.round(water.consumedMl)} <span className="text-sm font-normal text-muted-foreground">/ {water.targetMl} ml</span>
                    </p>
                    <Progress value={Math.min(100, (water.consumedMl / water.targetMl) * 100)} className="mt-2 h-2" />
                    <Button size="sm" className="mt-3" onClick={handleQuickWater}>
                      <Plus className="mr-1.5 h-4 w-4" /> +250 ml
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground py-4">Couldn't load water data</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Scale className="h-4 w-4 text-emerald-500" /> Weight
                </CardTitle>
              </CardHeader>
              <CardContent>
                {weight && weight.latestWeightKg > 0 ? (
                  <>
                    <p className="text-2xl font-bold">
                      {weight.latestWeightKg} <span className="text-sm font-normal text-muted-foreground">kg</span>
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <Badge variant={weight.deltaKg < 0 ? 'success' : weight.deltaKg > 0 ? 'warning' : 'secondary'}>
                        {weight.deltaKg > 0 ? '+' : ''}{weight.deltaKg} kg
                      </Badge>
                      <span className="text-xs text-muted-foreground">since {weight.startWeightKg} kg</span>
                    </div>
                    <Link to="/weight" className="mt-3 inline-block">
                      <Button size="sm" variant="outline">Track weight <ChevronRight className="ml-1 h-3.5 w-3.5" /></Button>
                    </Link>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground py-4">No weight entries yet</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Weekly challenges */}
          {challenges && challenges.challenges.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Weekly Challenges</CardTitle>
                  <CardDescription>
                    {new Date(challenges.weekStart + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    {' – '}
                    {new Date(challenges.weekEnd + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                  </CardDescription>
                </div>
                <Link to="/achievements">
                  <Button variant="ghost" size="sm">View all <ChevronRight className="ml-1 h-4 w-4" /></Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  {challenges.challenges.map((c) => (
                    <div key={c.id} className="rounded-xl border p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{c.icon}</span>
                          <div>
                            <p className="font-medium text-sm">{c.title}</p>
                            <p className="text-xs text-muted-foreground">{c.description}</p>
                          </div>
                        </div>
                        <Badge variant={c.completed ? 'success' : 'secondary'}>
                          {c.completed ? 'Done' : `${Math.min(c.progress, c.targetValue)}/${c.targetValue}`}
                        </Badge>
                      </div>
                      <Progress value={Math.min(100, (c.progress / c.targetValue) * 100)} className="mt-3 h-2" />
                      <p className="text-[11px] text-muted-foreground mt-1">+{c.xpReward} XP on completion</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Menu hari ini */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Menu Hari Ini</CardTitle>
              <CardDescription>Your planned meals for today</CardDescription>
            </CardHeader>
            <CardContent>
              {plans && Object.keys(plans).length > 0 ? (
                <div className="space-y-4">
                  {(Object.keys(plans) as MealType[]).map((mealType) => (
                    <div key={mealType}>
                      <h3 className="text-sm font-semibold text-gray-700 mb-2">{MEAL_LABELS[mealType] ?? mealType}</h3>
                      {plans[mealType].length === 0 ? (
                        <p className="text-sm text-muted-foreground">No meals planned</p>
                      ) : (
                        <div className="space-y-1">
                          {plans[mealType].map((plan) =>
                            plan.items.map((item) => {
                              const name = item.food?.name ?? item.recipe?.name ?? 'Unknown';
                              const kcal = estimateItemCalories(item);
                              return (
                                <div key={item.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                                  <span>{name}</span>
                                  <span className="text-muted-foreground">
                                    {item.portion} serving &middot; {Math.round(kcal)} kcal
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No meals planned yet"
                  description="Set up your meal plan to see it here"
                  action={
                    <Link to="/meal-planner">
                      <Button size="sm"><ArrowRight className="mr-2 h-4 w-4" /> Go to Meal Planner</Button>
                    </Link>
                  }
                />
              )}
            </CardContent>
          </Card>

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recommendations</CardTitle>
                  <CardDescription>Top foods for you today</CardDescription>
                </div>
                <Link to="/recommendations">
                  <Button variant="ghost" size="sm">View all <ChevronRight className="ml-1 h-4 w-4" /></Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recommendations.slice(0, 3).map((rec) => (
                    <div key={rec.foodId} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="font-medium">{rec.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{rec.reasons.slice(0, 2).join(' · ')}</p>
                      </div>
                      <Badge variant={rec.matchScore >= 70 ? 'success' : 'secondary'}>
                        {rec.matchScore}%
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!profile && (
        <Card className="border-dashed">
          <CardContent className="p-8">
            <EmptyState
              title="Set up your nutrition profile"
              description="Complete your profile to get personalized nutrition plans and recommendations"
              icon={<Leaf className="h-10 w-10 text-green-600" />}
              action={
                <Link to="/profile">
                  <Button><ArrowRight className="mr-2 h-4 w-4" /> Set Up Profile</Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      )}

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground text-center py-4">
        NutriPlan provides general nutrition and wellness guidance, not a medical diagnostic or treatment tool.
      </p>

      {celebration && (
        <Celebration
          title={celebration.title}
          subtitle={celebration.subtitle}
          icon={celebration.icon}
          onDone={() => setCelebration(null)}
        />
      )}
    </div>
  );
}
