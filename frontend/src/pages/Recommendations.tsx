import { useState, useEffect } from 'react';
import { getRecommendations, getFoods, mealsYouCanMake, createMealPlan } from '@/lib/api';
import type { FoodRanking, Food, MealType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Sparkles, Check, Package } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');
const todayStr = () => new Date().toISOString().slice(0, 10);

const MEAL_TYPE_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'BREAKFAST', label: 'Breakfast' },
  { value: 'LUNCH', label: 'Lunch' },
  { value: 'DINNER', label: 'Dinner' },
  { value: 'SNACK', label: 'Snack' },
];

const CATEGORY_BADGE: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline'> = {
  PROTEIN: 'default',
  CARB: 'warning',
  FAT: 'secondary',
  VEGETABLE: 'success',
  FRUIT: 'success',
  DAIRY: 'secondary',
  BEVERAGE: 'outline',
  SNACK: 'warning',
  CONDIMENT: 'outline',
};

export default function Recommendations() {
  const [rankings, setRankings] = useState<FoodRanking[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState<{ foodId: string; foodName: string } | null>(null);
  const [addDate, setAddDate] = useState(todayStr());
  const [addMealType, setAddMealType] = useState<MealType>('LUNCH');
  const [addPortion, setAddPortion] = useState(1);
  const [pantryMeals, setPantryMeals] = useState<{ recipes: Food['id'][]; foods: Food[] } | null>(null);
  const [pantryLoading, setPantryLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [recs, allFoods] = await Promise.all([getRecommendations(), getFoods()]);
        setRankings(recs.sort((a, b) => b.matchScore - a.matchScore));
        setFoods(allFoods);
      } catch {
        toast({ title: 'Error', description: 'Failed to load recommendations', variant: 'error' });
      } finally {
        setLoading(false);
      }
    })();
    (async () => {
      try {
        const data = await mealsYouCanMake();
        setPantryMeals(data as any);
      } catch {
        // silent
      } finally {
        setPantryLoading(false);
      }
    })();
  }, []);

  const foodsById = new Map(foods.map((f) => [f.id, f]));

  const handleAdd = async () => {
    if (!addModal) return;
    try {
      await createMealPlan({ date: addDate, mealType: addMealType, items: [{ foodId: addModal.foodId, portion: addPortion }] });
      toast({ title: 'Added', description: `${addModal.foodName} added to meal plan`, variant: 'success' });
      setAddModal(null);
    } catch {
      toast({ title: 'Error', description: 'Failed to add to meal plan', variant: 'error' });
    }
  };

  const scoreColor = (score: number) => (score >= 80 ? 'text-emerald-600' : score >= 60 ? 'text-amber-500' : 'text-red-500');
  const scoreProgressColor = (score: number) => (score >= 80 ? 'bg-emerald-500' : score >= 60 ? 'bg-amber-500' : 'bg-red-500');

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Personalized Recommendations</h1>
          <p className="text-muted-foreground mt-1">Matches your goal, allergies, budget, and preferences</p>
        </div>
        <Badge variant="secondary" className="mt-1">{rankings.length} foods</Badge>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="flex gap-4 p-5">
                <Skeleton className="h-16 w-16 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : rankings.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-12 w-12" />}
          title="No recommendations yet"
          description="Add foods to the database and complete your profile for better matches"
        />
      ) : (
        <div className="space-y-4">
          {rankings.map((rec) => {
            const food = foodsById.get(rec.foodId);
            return (
              <Card key={rec.foodId}>
                <CardContent className="flex gap-5 p-5">
                  <div className="flex flex-col items-center shrink-0">
                    <span className={`text-2xl font-bold ${scoreColor(rec.matchScore)}`}>
                      {rec.matchScore}%
                    </span>
                    <Progress value={rec.matchScore} className="w-20 mt-2" color={scoreProgressColor(rec.matchScore)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-lg">{rec.name}</h3>
                      {food?.category && <Badge variant={CATEGORY_BADGE[food.category] ?? 'outline'}>{food.category}</Badge>}
                    </div>
                    {food && (
                      <div className="flex gap-3 mt-1 text-sm text-muted-foreground">
                        <span>{food.calories} kcal</span>
                        <span>P {food.protein}g</span>
                        <span>{formatIDR(food.estimatedPrice)}</span>
                      </div>
                    )}
                    {rec.reasons.length > 0 && (
                      <ul className="mt-2 space-y-0.5">
                        {rec.reasons.map((r, i) => (
                          <li key={i} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="shrink-0 self-center">
                    <Button size="sm" onClick={() => {
                      setAddDate(todayStr());
                      setAddMealType('LUNCH');
                      setAddPortion(1);
                      setAddModal({ foodId: rec.foodId, foodName: rec.name });
                    }}>
                      Add to Meal Plan
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-xl font-bold tracking-tight mb-3">Meals You Can Make</h2>
        {pantryLoading ? (
          <Card><CardContent className="p-5"><Skeleton className="h-16 w-full" /></CardContent></Card>
        ) : pantryMeals && (pantryMeals.recipes?.length || pantryMeals.foods?.length) ? (
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-1">
                <Package className="h-4 w-4" />
                Available from your pantry
              </div>
              {pantryMeals.recipes?.length ? (
                <div className="flex flex-wrap gap-2">
                  {(pantryMeals.recipes as any[]).map((r: any) => (
                    <Badge key={r.id} variant="secondary">{r.name}</Badge>
                  ))}
                </div>
              ) : null}
              {pantryMeals.foods?.length ? (
                <div className="flex flex-wrap gap-2">
                  {pantryMeals.foods.map((f) => (
                    <Badge key={f.id} variant="outline">{f.name}</Badge>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-5 text-sm text-muted-foreground">
              No meals can be made from your current pantry items.
            </CardContent>
          </Card>
        )}
      </div>

      <Modal open={!!addModal} onClose={() => setAddModal(null)} title="Add to Meal Plan">
        <p className="text-sm text-muted-foreground mb-4">{addModal?.foodName}</p>
        <div className="space-y-4">
          <div>
            <Label>Date</Label>
            <Input type="date" value={addDate} onChange={(e) => setAddDate(e.target.value)} />
          </div>
          <Select
            label="Meal Type"
            value={addMealType}
            onChange={(v) => setAddMealType(v as MealType)}
            options={MEAL_TYPE_OPTIONS}
          />
          <div>
            <Label>Portion</Label>
            <Input type="number" min={0.5} step={0.5} value={addPortion} onChange={(e) => setAddPortion(Number(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddModal(null)}>Cancel</Button>
            <Button onClick={handleAdd}>Add</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
