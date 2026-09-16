import { useState, useEffect, useCallback } from 'react';
import {
  getMealPlans,
  getRecommendations,
  getFoods,
  createMealPlan,
  addMealItem,
} from '@/lib/api';
import type { FoodRanking, Food, MealPlan, MealType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Sparkles, Plus } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const MEAL_TYPES: MealType[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];
const MEAL_LABEL: Record<MealType, string> = { BREAKFAST: 'Bf', LUNCH: 'Lc', DINNER: 'Dn', SNACK: 'Sn' };

function getWeekDays(): string[] {
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

const SHORT_DAY = (ds: string) => new Date(ds + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const FULL_DAY = (ds: string) => new Date(ds + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

export default function WeeklyPlanner() {
  const days = getWeekDays();
  const [weekPlans, setWeekPlans] = useState<Record<string, Record<MealType, MealPlan[]>>>({});
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [addModal, setAddModal] = useState<{ date: string; mealType: MealType; planId?: string } | null>(null);
  const [selectedItem, setSelectedItem] = useState('');
  const [addPortion, setAddPortion] = useState(1);

  const loadWeek = useCallback(async () => {
    setLoading(true);
    try {
      const results = await Promise.all(days.map((d) => getMealPlans(d)));
      const map: Record<string, Record<MealType, MealPlan[]>> = {};
      days.forEach((d, i) => { map[d] = results[i]; });
      setWeekPlans(map);
      const allFoods = await getFoods();
      setFoods(allFoods);
    } catch {
      toast({ title: 'Error', description: 'Failed to load weekly plans', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [days.join(',')]);

  useEffect(() => { loadWeek(); }, [loadWeek]);

  const dayTotals = (d: string) => {
    const plans = weekPlans[d] ?? {};
    const allItems = MEAL_TYPES.flatMap((mt) => (plans[mt] ?? []).flatMap((p) => p.items));
    return {
      kcal: allItems.reduce((s, it) => s + (it.food ? it.portion * it.food.calories : it.recipe?.nutritionPerServing ? it.portion * it.recipe.nutritionPerServing.calories : 0), 0),
      protein: allItems.reduce((s, it) => s + (it.food ? it.portion * it.food.protein : it.recipe?.nutritionPerServing ? it.portion * it.recipe.nutritionPerServing.protein : 0), 0),
      cost: allItems.reduce((s, it) => s + (it.food ? it.portion * it.food.estimatedPrice : it.recipe ? it.portion * it.recipe.estimatedPrice : 0), 0),
    };
  };

  const weekTotals = days.reduce(
    (acc, d) => {
      const t = dayTotals(d);
      return { kcal: acc.kcal + t.kcal, protein: acc.protein + t.protein, cost: acc.cost + t.cost };
    },
    { kcal: 0, protein: 0, cost: 0 }
  );

  const generateWeeklyPlan = async () => {
    setGenerating(true);
    try {
      const [recs, allFoods] = await Promise.all([getRecommendations(), getFoods()]);
      const sorted = recs.filter((r) => r.matchScore > 0).sort((a, b) => b.matchScore - a.matchScore);
      if (sorted.length === 0) {
        toast({ title: 'No recommendations', description: 'No recommendations available to generate a plan', variant: 'error' });
        return;
      }
      const foodsById = new Map(allFoods.map((f) => [f.id, f]));
      let idx = 0;
      for (const day of days) {
        const used = new Set<string>();
        for (const mt of MEAL_TYPES) {
          if (idx >= sorted.length) break;
          const candidates = sorted.filter((r) => !used.has(r.foodId));
          if (candidates.length === 0) break;
          const cand = candidates[idx % candidates.length];
          used.add(cand.foodId);
          idx++;
          if (foodsById.has(cand.foodId)) {
            try {
              await createMealPlan({ date: day, mealType: mt, items: [{ foodId: cand.foodId, portion: 1 }] });
            } catch { /* skip */ }
          }
        }
      }
      toast({ title: 'Weekly plan generated!', description: 'Your week has been filled with recommended meals', variant: 'success' });
      loadWeek();
    } catch {
      toast({ title: 'Error', description: 'Failed to generate weekly plan', variant: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  const handleAdd = async () => {
    if (!addModal || !selectedItem) return;
    const [kind, id] = selectedItem.split('::');
    const data = kind === 'food'
      ? { foodId: id, portion: addPortion }
      : { recipeId: id, portion: addPortion };
    try {
      if (addModal.planId) {
        await addMealItem(addModal.planId, data);
      } else {
        await createMealPlan({ date: addModal.date, mealType: addModal.mealType, items: [data as any] });
      }
      toast({ title: 'Added', description: 'Item added', variant: 'success' });
      setAddModal(null);
      setSelectedItem('');
      setAddPortion(1);
      loadWeek();
    } catch {
      toast({ title: 'Error', description: 'Failed to add item', variant: 'error' });
    }
  };

  const itemOptions = foods.map((f) => ({ value: `food::${f.id}`, label: f.name }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Weekly Meal Planner</h1>
          <p className="text-muted-foreground mt-1">Plan your entire week at a glance</p>
        </div>
        <Button onClick={generateWeeklyPlan} disabled={generating}>
          <Sparkles className="mr-2 h-4 w-4" />
          {generating ? 'Generating...' : 'Generate Weekly Plan'}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground">Total Cost</p>
          <p className="text-xl font-bold mt-1">{formatIDR(weekTotals.cost)}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground">Total Calories</p>
          <p className="text-xl font-bold mt-1">{Math.round(weekTotals.kcal)} kcal</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground">Avg. / Day</p>
          <p className="text-xl font-bold mt-1">{Math.round(weekTotals.kcal / 7)} kcal</p>
        </Card>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-5 w-2/3" /></CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {days.map((day) => {
            const totals = dayTotals(day);
            const dayPlans = weekPlans[day] ?? {};
            return (
              <Card key={day} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{FULL_DAY(day)}</CardTitle>
                    <Badge variant="outline" className="text-xs">{Math.round(totals.kcal)} kcal</Badge>
                  </div>
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span>P {totals.protein.toFixed(0)}g</span>
                    <span>{formatIDR(totals.cost)}</span>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-1.5 pt-0">
                  {MEAL_TYPES.map((mt) => {
                    const items = (dayPlans[mt] ?? []).flatMap((p) => p.items);
                    const planId = (dayPlans[mt] ?? [])[0]?.id;
                    return (
                      <div key={mt} className="flex items-center justify-between rounded-md bg-muted/40 px-2.5 py-1.5 text-xs">
                        <span className="font-medium text-muted-foreground w-7 shrink-0">{MEAL_LABEL[mt]}</span>
                        <span className="truncate flex-1 mx-1">
                          {items.length > 0
                            ? items.map((it) => it.food?.name ?? it.recipe?.name ?? '—').join(', ')
                            : '—'}
                        </span>
                        <Button
                          variant="ghost" size="icon"
                          className="h-5 w-5 shrink-0"
                          onClick={() => {
                            setSelectedItem('');
                            setAddPortion(1);
                            setAddModal({ date: day, mealType: mt, planId });
                          }}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!addModal} onClose={() => { setAddModal(null); setSelectedItem(''); setAddPortion(1); }} title="Add Item">
        <div className="space-y-4">
          <Select
            label="Food"
            value={selectedItem}
            onChange={setSelectedItem}
            options={itemOptions}
            placeholder="Select a food..."
          />
          <div>
            <Label>Portion</Label>
            <Input type="number" min={0.5} step={0.5} value={addPortion} onChange={(e) => setAddPortion(Number(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => { setAddModal(null); setSelectedItem(''); setAddPortion(1); }}>Cancel</Button>
            <Button disabled={!selectedItem} onClick={handleAdd}>Add</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
