import { useState, useEffect, useRef } from 'react';
import { getFoods, createFood, updateFood, deleteFood } from '@/lib/api';
import type { Food } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { toast } from '@/components/ui/toast';
import { Pencil, Trash2, Apple, Plus } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'PROTEIN', label: 'Protein' },
  { value: 'CARB', label: 'Carb' },
  { value: 'FAT', label: 'Fat' },
  { value: 'VEGETABLE', label: 'Vegetable' },
  { value: 'FRUIT', label: 'Fruit' },
  { value: 'DAIRY', label: 'Dairy' },
  { value: 'BEVERAGE', label: 'Beverage' },
  { value: 'SNACK', label: 'Snack' },
  { value: 'CONDIMENT', label: 'Condiment' },
];

const CATEGORY_EMOJI: Record<string, string> = {
  PROTEIN: '🍗',
  CARB: '🍚',
  FAT: '🥑',
  VEGETABLE: '🥦',
  FRUIT: '🍎',
  DAIRY: '🥛',
  BEVERAGE: '🍹',
  SNACK: '🍿',
  CONDIMENT: '🧂',
};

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

type FormData = {
  name: string;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  servingSize: string;
  estimatedPrice: number;
  ingredients: string;
  isLocal: boolean;
};

const emptyForm: FormData = {
  name: '',
  category: 'PROTEIN',
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  servingSize: '',
  estimatedPrice: 0,
  ingredients: '',
  isLocal: false,
};

export default function Foods() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState<Food | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadFoods = async (s?: string, c?: string) => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (s) params.search = s;
      if (c) params.category = c;
      const data = await getFoods(Object.keys(params).length ? params : undefined);
      setFoods(data);
    } catch {
      toast({ title: 'Error', description: 'Failed to load foods', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFoods();
  }, []);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => loadFoods(value, category), 300);
  };

  const handleCategory = (value: string) => {
    setCategory(value);
    loadFoods(search, value);
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (food: Food) => {
    setEditing(food);
    setForm({
      name: food.name,
      category: food.category,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber,
      servingSize: food.servingSize,
      estimatedPrice: food.estimatedPrice,
      ingredients: food.ingredients?.join(', ') ?? '',
      isLocal: food.isLocal,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Validation Error', description: 'Name is required', variant: 'destructive' });
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category as Food['category'],
      calories: Number(form.calories),
      protein: Number(form.protein),
      carbs: Number(form.carbs),
      fat: Number(form.fat),
      fiber: Number(form.fiber),
      servingSize: form.servingSize,
      estimatedPrice: Number(form.estimatedPrice),
      ingredients: form.ingredients.split(',').map((i) => i.trim()).filter(Boolean),
      isLocal: form.isLocal,
    };
    try {
      if (editing) {
        await updateFood(editing.id, payload);
        toast({ title: 'Updated', description: 'Food updated successfully' });
      } else {
        await createFood(payload);
        toast({ title: 'Created', description: 'Food created successfully' });
      }
      setModalOpen(false);
      loadFoods(search, category);
    } catch {
      toast({ title: 'Error', description: 'Failed to save food', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteFood(id);
      toast({ title: 'Deleted', description: 'Food deleted' });
      loadFoods(search, category);
    } catch {
      toast({ title: 'Error', description: 'Failed to delete food', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Food Database</h1>
        <p className="text-muted-foreground mt-1">Manage your local and common food ingredients</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search foods..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-64"
        />
        <Select
          value={category}
          onChange={handleCategory}
          options={CATEGORIES}
          placeholder="All Categories"
        />
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Food
        </Button>
      </div>

      {foods.length === 0 && !loading ? (
        <EmptyState icon={<Apple className="h-12 w-12" />} title="No foods found" description="Add your first food to get started" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {foods.map((food) => (
            <Card key={food.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl border border-emerald-100">
                      {CATEGORY_EMOJI[food.category] ?? '🍽️'}
                    </span>
                    <CardTitle className="text-lg truncate">{food.name}</CardTitle>
                  </div>
                  <Badge variant={CATEGORY_BADGE[food.category] ?? 'outline'}>{food.category}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                <p className="text-2xl font-bold">{food.calories} <span className="text-sm font-normal text-muted-foreground">kcal</span></p>
                <div className="flex gap-3 text-sm text-muted-foreground">
                  <span>P {food.protein}g</span>
                  <span>C {food.carbs}g</span>
                  <span>F {food.fat}g</span>
                </div>
                <p className="text-sm text-muted-foreground">Serving: {food.servingSize}</p>
                <p className="text-sm font-medium">{formatIDR(food.estimatedPrice)}</p>
                {food.isLocal && <Badge variant="success">Local</Badge>}
              </CardContent>
              <CardFooter className="gap-2 pt-0">
                <Button variant="ghost" size="icon" onClick={() => openEdit(food)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(food.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Food' : 'Add Food'}
      >
        <div className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>Category</Label>
            <Select
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v })}
              options={CATEGORIES.filter((c) => c.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Calories</Label>
              <Input type="number" value={form.calories} onChange={(e) => setForm({ ...form, calories: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Protein (g)</Label>
              <Input type="number" value={form.protein} onChange={(e) => setForm({ ...form, protein: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Carbs (g)</Label>
              <Input type="number" value={form.carbs} onChange={(e) => setForm({ ...form, carbs: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Fat (g)</Label>
              <Input type="number" value={form.fat} onChange={(e) => setForm({ ...form, fat: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Fiber (g)</Label>
              <Input type="number" value={form.fiber} onChange={(e) => setForm({ ...form, fiber: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Estimated Price (Rp)</Label>
              <Input type="number" value={form.estimatedPrice} onChange={(e) => setForm({ ...form, estimatedPrice: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>Serving Size</Label>
            <Input value={form.servingSize} onChange={(e) => setForm({ ...form, servingSize: e.target.value })} placeholder="e.g. 100g, 1 cup" />
          </div>
          <div>
            <Label>Ingredients (comma separated)</Label>
            <Input value={form.ingredients} onChange={(e) => setForm({ ...form, ingredients: e.target.value })} placeholder="e.g. rice, salt, oil" />
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="checkbox"
              checked={form.isLocal}
              onChange={(e) => setForm({ ...form, isLocal: e.target.checked })}
              className="w-4 h-4"
            />
            <Label>Local ingredient</Label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? 'Update' : 'Create'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
