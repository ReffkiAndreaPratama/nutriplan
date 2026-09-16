import { useState, useEffect, useCallback } from 'react';
import {
  getMealPlans,
  getFoods,
  getRecipes,
  createMealPlan,
  deleteMealItem,
  addMealItem,
  updateMealPlan,
} from '@/lib/api';
import type { Food, Recipe, MealPlan, MealPlanItem, MealType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { ChartCard } from '@/components/ui/chart-card';
import { ChevronLeft, ChevronRight, Utensils, Sun, Moon, Coffee, Cookie, Plus, Trash2, Replace } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');
const todayStr = () => new Date().toISOString().slice(0, 10);

const MEAL_TYPES: { type: MealType; label: string; icon: typeof Utensils }[] = [
  { type: 'BREAKFAST', label: 'Breakfast', icon: Sun },
  { type: 'LUNCH', label: 'Lunch', icon: Utensils },
  { type: 'DINNER', label: 'Dinner', icon: Moon },
  { type: 'SNACK', label: 'Snack', icon: Cookie },
];

const MEAL_TYPE_OPTIONS: { value: MealType; label: string }[] = MEAL_TYPES.map((m) => ({ value: m.type, label: m.label }));

type AddState = { mealType: MealType; planId?: string; replaceItemId?: string } | null;

export default function MealPlanner() {
  const [date, setDate] = useState(todayStr());
  const [plans, setPlans] = useState<Record<MealType, MealPlan[]>>({
    BREAKFAST: [], LUNCH: [], DINNER: [], SNACK: [],
  });
  const [foods, setFoods] = useState<Food[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [addState, setAddState] = useState<AddState>(null);
  const [selectedItem, setSelectedItem] = useState('');
  const [addPortion, setAddPortion] = useState(1);

  const loadData = useCallback(async (d: string) => {
    setLoading(true);
    try {
      const [mealPlans, allFoods, allRecipes] = await Promise.all([
        getMealPlans(d),
        getFoods(),
        getRecipes(),
      ]);
      setPlans(mealPlans);
      setFoods(allFoods);
      setRecipes(allRecipes);
    } catch {
      toast({ title: 'Error', description: 'Failed to load meal plans', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(date); }, [date, loadData]);

  const offsetDate = (n: number) => {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  const allItems = MEAL_TYPES.flatMap((m) => plans[m.type].flatMap((p) => p.items));
  const totalCalories = allItems.reduce((s, it) => {
    if (it.food) return s + it.portion * it.food.calories;
    if (it.recipe?.nutritionPerServing) return s + it.portion * it.recipe.nutritionPerServing.calories;
    return s;
  }, 0);
  const totalProtein = allItems.reduce((s, it) => {
    if (it.food) return s + it.portion * it.food.protein;
    if (it.recipe?.nutritionPerServing) return s + it.portion * it.recipe.nutritionPerServing.protein;
    return s;
  }, 0);
  const totalCarbs = allItems.reduce((s, it) => {
    if (it.food) return s + it.portion * it.food.carbs;
    if (it.recipe?.nutritionPerServing) return s + it.portion * it.recipe.nutritionPerServing.carbs;
    return s;
  }, 0);
  const totalFat = allItems.reduce((s, it) => {
    if (it.food) return s + it.portion * it.food.fat;
    if (it.recipe?.nutritionPerServing) return s + it.portion * it.recipe.nutritionPerServing.fat;
    return s;
  }, 0);
  const totalCost = allItems.reduce((s, it) => {
    if (it.food) return s + it.portion * it.food.estimatedPrice;
    if (it.recipe) return s + it.portion * it.recipe.estimatedPrice;
    return s;
  }, 0);

  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  const itemKcal = (it: MealPlanItem) => {
    if (it.food) return it.portion * it.food.calories;
    if (it.recipe?.nutritionPerServing) return it.portion * it.recipe.nutritionPerServing.calories;
    return 0;
  };

  const itemPrice = (it: MealPlanItem) => {
    if (it.food) return it.portion * it.food.estimatedPrice;
    if (it.recipe) return it.portion * it.recipe.estimatedPrice;
    return 0;
  };

  const itemLabel = (it: MealPlanItem) => it.food?.name ?? it.recipe?.name ?? 'Unknown';

  const handleDeleteItem = async (itemId: string) => {
    try {
      await deleteMealItem(itemId);
      toast({ title: 'Deleted', description: 'Item removed', variant: 'success' });
      loadData(date);
    } catch {
      toast({ title: 'Error', description: 'Failed to delete item', variant: 'error' });
    }
  };

  const handleAdd = async () => {
    if (!addState || !selectedItem) return;
    const [kind, id] = selectedItem.split('::');
    const data = kind === 'food'
      ? { foodId: id, portion: addPortion }
      : { recipeId: id, portion: addPortion };

    try {
      if (addState.planId) {
        await addMealItem(addState.planId, data);
      } else {
        await createMealPlan({ date, mealType: addState.mealType, items: [data as any] });
      }
      toast({ title: 'Added', description: 'Item added to meal plan', variant: 'success' });
      setAddState(null);
      setSelectedItem('');
      setAddPortion(1);
      loadData(date);
    } catch {
      toast({ title: 'Error', description: 'Failed to add item', variant: 'error' });
    }
  };

  const handleReplace = async () => {
    if (!addState?.replaceItemId || !selectedItem) return;
    const [kind, id] = selectedItem.split('::');
    const plan = plans[addState.mealType].find((p) => p.items.some((it) => it.id === addState.replaceItemId));
    if (!plan) return;

    const newItems = plan.items.map((it) => {
      if (it.id !== addState.replaceItemId) return it;
      return { ...it, foodId: kind === 'food' ? id : undefined, recipeId: kind === 'recipe' ? id : undefined, portion: addPortion };
    });

    try {
      await updateMealPlan(plan.id, { ...plan, date: plan.date, mealType: plan.mealType, items: newItems as any });
      toast({ title: 'Replaced', description: 'Item replaced', variant: 'success' });
      setAddState(null);
      setSelectedItem('');
      setAddPortion(1);
      loadData(date);
    } catch {
      toast({ title: 'Error', description: 'Failed to replace item', variant: 'error' });
    }
  };

  const itemOptions = [
    ...foods.map((f) => ({ value: `food::${f.id}`, label: f.name })),
    ...recipes.map((r) => ({ value: `recipe::${r.id}`, label: `Recipe: ${r.name}` })),
  ];

  const isReplace = !!addState?.replaceItemId;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Daily Meal Planner</h1>
        <p className="text-muted-foreground mt-1">Plan and track your meals day by day</p>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => setDate(offsetDate(-1))}><ChevronLeft className="h-4 w-4" /></Button>
        <div className="text-center min-w-[220px]">
          <p className="font-semibold">{formattedDate}</p>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full text-center" />
        </div>
        <Button variant="outline" size="icon" onClick={() => setDate(offsetDate(1))}><ChevronRight className="h-4 w-4" /></Button>
        <Button variant="secondary" onClick={() => setDate(todayStr())}>Today</Button>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-14 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <ChartCard title="Calories" value={`${totalCalories} kcal`} icon={<Utensils className="h-5 w-5" />} />
          <ChartCard title="Protein" value={`${totalProtein.toFixed(1)}g`} icon={<span className="text-xs font-bold">P</span>} />
          <ChartCard title="Carbs" value={`${totalCarbs.toFixed(1)}g`} icon={<span className="text-xs font-bold">C</span>} />
          <ChartCard title="Fat" value={`${totalFat.toFixed(1)}g`} icon={<span className="text-xs font-bold">F</span>} />
          <ChartCard title="Est. Cost" value={formatIDR(totalCost)} icon={<span className="text-xs font-bold">Rp</span>} />
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-5 w-1/2" /></CardHeader>
              <CardContent className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {MEAL_TYPES.map(({ type, label, icon: Icon }) => {
            const items = plans[type].flatMap((p) => p.items);
            const firstPlanId = plans[type][0]?.id;
            return (
              <Card key={type}>
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    {label}
                  </CardTitle>
                  <Button
                    variant="ghost" size="icon"
                    onClick={() => {
                      setSelectedItem('');
                      setAddPortion(1);
                      setAddState({ mealType: type, planId: firstPlanId });
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                      + Add {label.toLowerCase()}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm">
                          <span className="truncate font-medium">{itemLabel(item)}</span>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                            <span>{item.portion}×</span>
                            <span>{itemKcal(item)} kcal</span>
                            <span>{formatIDR(itemPrice(item))}</span>
                            <Button
                              variant="ghost" size="icon"
                              className="h-6 w-6"
                              onClick={() => {
                                setSelectedItem('');
                                setAddPortion(item.portion);
                                setAddState({ mealType: type, planId: firstPlanId, replaceItemId: item.id });
                              }}
                            >
                              <Replace className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost" size="icon"
                              className="h-6 w-6"
                              onClick={() => handleDeleteItem(item.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={!!addState}
        onClose={() => { setAddState(null); setSelectedItem(''); setAddPortion(1); }}
        title={isReplace ? 'Replace Item' : 'Add Item'}
      >
        <div className="space-y-4">
          <Select
            label={isReplace ? 'Replacement' : 'Food or Recipe'}
            value={selectedItem}
            onChange={setSelectedItem}
            options={itemOptions}
            placeholder="Select an item..."
          />
          <div>
            <Label>Portion</Label>
            <Input type="number" min={0.5} step={0.5} value={addPortion} onChange={(e) => setAddPortion(Number(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => { setAddState(null); setSelectedItem(''); setAddPortion(1); }}>Cancel</Button>
            <Button disabled={!selectedItem} onClick={isReplace ? handleReplace : handleAdd}>
              {isReplace ? 'Replace' : 'Add'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
