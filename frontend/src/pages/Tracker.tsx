import { useState, useEffect, useCallback } from 'react';
import {
  getTracker,
  getSummary,
  getFoods,
  getRecipes,
  logMeal,
  updateTracker,
  deleteTracker,
} from '@/lib/api';
import type { TrackerEntry, TrackerSummary, Food, Recipe, MealType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { ChartCard } from '@/components/ui/chart-card';
import { Pencil, Trash2, ClipboardList, Utensils } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');
const todayStr = () => new Date().toISOString().slice(0, 10);

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'BREAKFAST', label: 'Breakfast' },
  { value: 'LUNCH', label: 'Lunch' },
  { value: 'DINNER', label: 'Dinner' },
  { value: 'SNACK', label: 'Snack' },
];

const MEAL_BADGE: Record<MealType, 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline'> = {
  BREAKFAST: 'warning',
  LUNCH: 'default',
  DINNER: 'secondary',
  SNACK: 'outline',
};

type LogForm = {
  date: string;
  mealType: MealType;
  foodId: string;
  recipeId: string;
  portion: number;
  price: number;
  notes: string;
};

const emptyForm: LogForm = {
  date: todayStr(),
  mealType: 'LUNCH',
  foodId: '',
  recipeId: '',
  portion: 1,
  price: 0,
  notes: '',
};

export default function Tracker() {
  const [date, setDate] = useState(todayStr());
  const [entries, setEntries] = useState<TrackerEntry[]>([]);
  const [summary, setSummary] = useState<TrackerSummary | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrackerEntry | null>(null);
  const [form, setForm] = useState<LogForm>(emptyForm);

  const loadData = useCallback(async (d: string) => {
    setLoading(true);
    try {
      const [trackerData, summaryData, allFoods, allRecipes] = await Promise.all([
        getTracker(d),
        getSummary(d),
        getFoods(),
        getRecipes(),
      ]);
      setEntries(trackerData);
      setSummary(summaryData);
      setFoods(allFoods);
      setRecipes(allRecipes);
    } catch {
      toast({ title: 'Error', description: 'Failed to load tracker data', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(date); }, [date, loadData]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, date });
    setModalOpen(true);
  };

  const openEdit = (entry: TrackerEntry) => {
    setEditing(entry);
    setForm({
      date: entry.date,
      mealType: entry.mealType,
      foodId: entry.foodId ?? '',
      recipeId: entry.recipeId ?? '',
      portion: entry.portion,
      price: entry.price,
      notes: entry.notes ?? '',
    });
    setModalOpen(true);
  };

  const entryKcal = (e: TrackerEntry) => {
    if (e.food) return e.portion * e.food.calories;
    if (e.recipe?.nutritionPerServing) return e.portion * e.recipe.nutritionPerServing.calories;
    return 0;
  };

  const entryLabel = (e: TrackerEntry) => e.food?.name ?? e.recipe?.name ?? 'Unknown';

  const handleFoodSelect = (foodId: string) => {
    const food = foods.find((f) => f.id === foodId);
    setForm((prev) => ({
      ...prev,
      foodId,
      recipeId: '',
      price: food ? food.estimatedPrice : prev.price,
    }));
  };

  const handleRecipeSelect = (recipeId: string) => {
    const recipe = recipes.find((r) => r.id === recipeId);
    setForm((prev) => ({
      ...prev,
      recipeId,
      foodId: '',
      price: recipe ? recipe.estimatedPrice : prev.price,
    }));
  };

  const handleSave = async () => {
    if (!form.foodId && !form.recipeId) {
      toast({ title: 'Validation Error', description: 'Select a food or recipe', variant: 'error' });
      return;
    }
    const payload: any = {
      date: form.date,
      mealType: form.mealType,
      portion: form.portion,
      price: form.price,
      notes: form.notes || undefined,
    };
    if (form.foodId) payload.foodId = form.foodId;
    if (form.recipeId) payload.recipeId = form.recipeId;

    try {
      if (editing) {
        await updateTracker(editing.id, payload);
        toast({ title: 'Updated', description: 'Entry updated', variant: 'success' });
      } else {
        await logMeal(payload);
        toast({ title: 'Logged', description: 'Meal logged successfully', variant: 'success' });
      }
      setModalOpen(false);
      loadData(date);
    } catch {
      toast({ title: 'Error', description: 'Failed to save entry', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTracker(id);
      toast({ title: 'Deleted', description: 'Entry removed', variant: 'success' });
      loadData(date);
    } catch {
      toast({ title: 'Error', description: 'Failed to delete entry', variant: 'error' });
    }
  };

  const grouped = MEAL_TYPES.reduce(
    (acc, mt) => {
      acc[mt.value] = entries.filter((e) => e.mealType === mt.value);
      return acc;
    },
    {} as Record<MealType, TrackerEntry[]>
  );

  const mealSubtotal = (mts: TrackerEntry[]) => mts.reduce((s, e) => s + entryKcal(e), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Food Tracker</h1>
          <p className="text-muted-foreground mt-1">Track what you eat each day</p>
        </div>
        <Button onClick={openAdd}>+ Log Meal</Button>
      </div>

      <div className="flex items-center gap-3">
        <Label className="shrink-0">Date</Label>
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-48"
        />
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-14 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <ChartCard title="Calories" value={`${summary.calories} kcal`} icon={<Utensils className="h-5 w-5" />} />
          <ChartCard title="Protein" value={`${summary.protein.toFixed(1)}g`} icon={<span className="text-xs font-bold">P</span>} />
          <ChartCard title="Carbs" value={`${summary.carbs.toFixed(1)}g`} icon={<span className="text-xs font-bold">C</span>} />
          <ChartCard title="Fat" value={`${summary.fat.toFixed(1)}g`} icon={<span className="text-xs font-bold">F</span>} />
          <ChartCard title="Spent" value={formatIDR(summary.price)} icon={<span className="text-xs font-bold">Rp</span>} />
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4 space-y-2"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-8 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-12 w-12" />} title="No food logged this day" description="Start tracking your meals by logging what you eat" action={<Button onClick={openAdd}>Log a Meal</Button>} />
      ) : (
        MEAL_TYPES.map((mt) => {
          const items = grouped[mt.value];
          if (items.length === 0) return null;
          return (
            <Card key={mt.value}>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Badge variant={MEAL_BADGE[mt.value]}>{mt.label}</Badge>
                  <span className="text-sm text-muted-foreground">{mealSubtotal(items)} kcal</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1.5">
                  {items.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between gap-3 rounded-md bg-muted/50 px-3 py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{entryLabel(entry)}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{entry.portion}×</span>
                          <span>{entryKcal(entry)} kcal</span>
                          <span>{formatIDR(entry.price)}</span>
                          {entry.notes && <span className="truncate max-w-[120px]">"{entry.notes}"</span>}
                        </div>
                      </div>
                      <div className="flex gap-0.5 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(entry)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(entry.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })
      )}

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        title={editing ? 'Edit Entry' : 'Log Meal'}
      >
        <div className="space-y-4">
          <div>
            <Label>Date</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <Select
            label="Meal Type"
            value={form.mealType}
            onChange={(v) => setForm({ ...form, mealType: v as MealType })}
            options={MEAL_TYPES}
          />
          <Select
            label="Food"
            value={form.foodId}
            onChange={handleFoodSelect}
            options={foods.map((f) => ({ value: f.id, label: f.name }))}
            placeholder="Select a food..."
          />
          <Select
            label="Recipe"
            value={form.recipeId}
            onChange={handleRecipeSelect}
            options={recipes.map((r) => ({ value: r.id, label: r.name }))}
            placeholder="Select a recipe..."
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Portion</Label>
              <Input type="number" min={0.5} step={0.5} value={form.portion} onChange={(e) => setForm({ ...form, portion: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Price (Rp)</Label>
              <Input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => { setModalOpen(false); setEditing(null); }}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? 'Update' : 'Save'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
