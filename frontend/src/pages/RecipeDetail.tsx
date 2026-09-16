import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getRecipe, createMealPlan } from '@/lib/api';
import type { Recipe, MealType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { toast } from '@/components/ui/toast';
import { ArrowLeft, Clock, Users, DollarSign, Flame, Beef, Wheat, Droplets } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const DIFFICULTY_BADGE: Record<string, 'success' | 'warning' | 'destructive'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'destructive',
};

const MEAL_TYPES = [
  { value: 'BREAKFAST', label: 'Breakfast' },
  { value: 'LUNCH', label: 'Lunch' },
  { value: 'DINNER', label: 'Dinner' },
  { value: 'SNACK', label: 'Snack' },
];

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [planOpen, setPlanOpen] = useState(false);
  const [planDate, setPlanDate] = useState(todayStr());
  const [planMeal, setPlanMeal] = useState('LUNCH');
  const [portion, setPortion] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setRecipe(await getRecipe(id));
      } catch {
        toast({ title: 'Error', description: 'Failed to load recipe', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleAddToPlan = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await createMealPlan({ date: planDate, mealType: planMeal as MealType, items: [{ recipeId: id, portion }] });
      toast({ title: 'Added', description: 'Recipe added to your meal plan' });
      setPlanOpen(false);
    } catch {
      toast({ title: 'Error', description: 'Failed to add to meal plan', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4"><Skeleton className="h-64 w-full" /><Skeleton className="h-48 w-full" /></div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!recipe) {
    return <EmptyState icon={<Flame className="h-12 w-12" />} title="Recipe not found" />;
  }

  const n = recipe.nutritionPerServing;

  return (
    <div className="space-y-6">
      <Link to="/recipes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Recipes
      </Link>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">{recipe.name}</h1>
        <div className="flex flex-wrap gap-2 mt-2">
          <Badge variant={DIFFICULTY_BADGE[recipe.difficulty] ?? 'default'}>{recipe.difficulty}</Badge>
          <Badge variant="outline"><Users className="mr-1 h-3 w-3" />{recipe.servings} servings</Badge>
          <Badge variant="outline"><Clock className="mr-1 h-3 w-3" />{recipe.cookingTime} min</Badge>
          <Badge variant="outline"><DollarSign className="mr-1 h-3 w-3" />{formatIDR(recipe.estimatedPrice)}</Badge>
        </div>
        <p className="text-muted-foreground mt-2">Complete the recipe with fresh local ingredients</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle>Ingredients</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {recipe.ingredients?.map((ing) => (
                  <li key={ing.id} className="flex items-center justify-between text-sm">
                    <span>
                      <span className="font-medium">{ing.amount} {ing.unit}</span>{' '}
                      <span className="text-muted-foreground">{ing.food.name}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {ing.food.calories} kcal · P{ing.food.protein}g · C{ing.food.carbs}g · F{ing.food.fat}g
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {recipe.instructions && (
            <Card>
              <CardHeader><CardTitle>Instructions</CardTitle></CardHeader>
              <CardContent>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  {recipe.instructions.map((step: string, i: number) => (
                    <li key={i} className="text-muted-foreground">{step}</li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}

          {n && (
            <Card>
              <CardHeader><CardTitle>Nutrition per Serving</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <Flame className="h-8 w-8 text-orange-500" />
                    <div>
                      <p className="text-xl font-bold">{n.calories}</p>
                      <p className="text-xs text-muted-foreground">kcal</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <Beef className="h-8 w-8 text-red-500" />
                    <div>
                      <p className="text-xl font-bold">{n.protein}g</p>
                      <p className="text-xs text-muted-foreground">protein</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <Wheat className="h-8 w-8 text-yellow-500" />
                    <div>
                      <p className="text-xl font-bold">{n.carbs}g</p>
                      <p className="text-xs text-muted-foreground">carbs</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <Droplets className="h-8 w-8 text-blue-500" />
                    <div>
                      <p className="text-xl font-bold">{n.fat}g</p>
                      <p className="text-xs text-muted-foreground">fat</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Meal Plan</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-2xl font-bold">{formatIDR(recipe.estimatedPrice)}</p>
              <p className="text-sm text-muted-foreground">Estimated price per recipe</p>
              <Button className="w-full" onClick={() => setPlanOpen(true)}>Add to Meal Plan</Button>
              <Link to="/meal-planner" className="block text-center text-sm text-primary hover:underline">Open Meal Planner</Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal open={planOpen} onClose={() => setPlanOpen(false)} title="Add to Meal Plan">
        <div className="space-y-4">
          <div>
            <Label>Date</Label>
            <Input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
          </div>
          <div>
            <Label>Meal</Label>
            <Select value={planMeal} onChange={setPlanMeal} options={MEAL_TYPES} />
          </div>
          <div>
            <Label>Portion</Label>
            <Input type="number" min={1} value={portion} onChange={(e) => setPortion(Number(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button onClick={handleAddToPlan} disabled={saving}>{saving ? 'Adding...' : 'Add'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
