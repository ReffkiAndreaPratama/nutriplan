import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPantry, getFoods, addPantry, updatePantry, deletePantry, mealsYouCanMake } from '@/lib/api';
import type { PantryItem, PantryMeals, Food } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Plus, Minus, Trash2, Package, ChefHat, Apple, Clock, UtensilsCrossed } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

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

export default function Pantry() {
  const [items, setItems] = useState<PantryItem[]>([]);
  const [meals, setMeals] = useState<PantryMeals>({ recipes: [], foods: [] });
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [foodId, setFoodId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('pcs');

  const load = async () => {
    try {
      const [pantry, pantryMeals, foodList] = await Promise.all([
        getPantry(),
        mealsYouCanMake(),
        getFoods(),
      ]);
      setItems(pantry);
      setMeals(pantryMeals);
      setFoods(foodList);
    } catch {
      toast({ title: 'Error', description: 'Failed to load pantry', variant: 'error' });
    }
  };

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, []);

  const openAdd = () => {
    setFoodId('');
    setQuantity(1);
    setUnit('pcs');
    setModalOpen(true);
  };

  const handleAdd = async () => {
    if (!foodId) {
      toast({ title: 'Validation Error', description: 'Select a food item', variant: 'error' });
      return;
    }
    if (!(quantity > 0)) {
      toast({ title: 'Validation Error', description: 'Quantity must be greater than 0', variant: 'error' });
      return;
    }
    try {
      await addPantry({ foodId, quantity: Number(quantity), unit: unit.trim() || 'pcs' });
      toast({ title: 'Added', description: 'Item added to your pantry', variant: 'success' });
      setModalOpen(false);
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to add item', variant: 'error' });
    }
  };

  const adjust = async (id: string, current: number, delta: number) => {
    const next = Math.round((current + delta) * 10) / 10;
    try {
      if (next <= 0) {
        await deletePantry(id);
        toast({ title: 'Removed', description: 'Item removed from pantry', variant: 'success' });
      } else {
        await updatePantry(id, { quantity: Math.max(next, 0.5) });
      }
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to update item', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePantry(id);
      toast({ title: 'Deleted', description: 'Item removed from pantry', variant: 'success' });
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to delete item', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pantry</h1>
          <p className="text-muted-foreground mt-1">Track what you have and discover meals you can cook</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Item
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3 p-6">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-9 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Package className="h-12 w-12" />}
          title="Your pantry is empty"
          description="Add pantry items to discover recipes you can make"
          action={<Button onClick={openAdd}><Plus className="mr-2 h-4 w-4" />Add Item</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{item.food.name}</CardTitle>
                  <Badge variant={CATEGORY_BADGE[item.food.category] ?? 'outline'}>{item.food.category}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                <p className="text-2xl font-bold">
                  {item.quantity} <span className="text-base font-normal text-muted-foreground">{item.unit}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {item.food.calories} kcal · {item.food.protein}g protein per serving
                </p>
                {item.food.isLocal && <Badge variant="success">Local</Badge>}
              </CardContent>
              <CardFooter className="gap-2 pt-0">
                <Button variant="outline" size="sm" onClick={() => adjust(item.id, item.quantity, -0.5)}>
                  <Minus className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => adjust(item.id, item.quantity, 0.5)}>
                  <Plus className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="ml-auto" onClick={() => handleDelete(item.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold tracking-tight">Meals You Can Make</h2>
        <p className="text-muted-foreground mt-1 text-sm">Recipes and snacks using what&apos;s in your pantry</p>
      </div>

      {!loading && meals.recipes.length === 0 && meals.foods.length === 0 ? (
        <EmptyState
          icon={<Package className="h-12 w-12" />}
          title="No meals yet"
          description="Add pantry items to discover recipes"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meals.recipes.map((recipe) => (
            <Card key={recipe.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{recipe.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{recipe.cookingTime} min</span>
                  <span>{formatIDR(recipe.estimatedPrice)}</span>
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Link to={`/recipes/${recipe.id}`} className="w-full">
                  <Button variant="outline" className="w-full">
                    <UtensilsCrossed className="mr-2 h-4 w-4" />
                    View
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
          {meals.foods.map((food) => (
            <Card key={food.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Apple className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{food.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {food.calories} kcal · {formatIDR(food.estimatedPrice)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add to Pantry">
        <div className="space-y-4">
          <div>
            <Label>Food</Label>
            <Select
              value={foodId}
              onChange={setFoodId}
              options={foods.map((f) => ({ value: f.id, label: f.name }))}
              placeholder="Select a food"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quantity</Label>
              <Input type="number" min={0} step={0.5} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            </div>
            <div>
              <Label>Unit</Label>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs, pack, g" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd}>
              <ChefHat className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}