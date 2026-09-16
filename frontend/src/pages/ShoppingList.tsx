import { useState, useEffect } from 'react';
import {
  getShoppingLists,
  generateShoppingList,
  createShoppingList,
  toggleShoppingItem,
  deleteShoppingList,
} from '@/lib/api';
import type { ShoppingList } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Modal } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { ShoppingCart, Plus, Check, Trash2, CalendarDays, Loader2 } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const dayOffset = (offset: number): string => {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + offset);
  return d.toISOString().slice(0, 10);
};

export default function ShoppingListPage() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [newListOpen, setNewListOpen] = useState(false);
  const [newListName, setNewListName] = useState('');

  const load = async () => {
    try {
      setLists(await getShoppingLists());
    } catch {
      toast({ title: 'Error', description: 'Failed to load shopping lists', variant: 'error' });
    }
  };

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateShoppingList(dayOffset(0), dayOffset(6));
      toast({
        title: 'Generated',
        description: 'Shopping list created from this week\'s meal plans',
        variant: 'success',
      });
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to generate shopping list', variant: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  const handleCreate = async () => {
    if (!newListName.trim()) {
      toast({ title: 'Validation Error', description: 'List name is required', variant: 'error' });
      return;
    }
    try {
      await createShoppingList({ name: newListName.trim() });
      toast({ title: 'Created', description: 'New shopping list created', variant: 'success' });
      setNewListOpen(false);
      setNewListName('');
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to create shopping list', variant: 'error' });
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await toggleShoppingItem(id);
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to update item', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteShoppingList(id);
      toast({ title: 'Deleted', description: 'Shopping list deleted', variant: 'success' });
      await load();
    } catch {
      toast({ title: 'Error', description: 'Failed to delete shopping list', variant: 'error' });
    }
  };

  const totalCost = (list: ShoppingList) =>
    list.items.reduce((sum, it) => sum + ((it.food?.estimatedPrice ?? 0) * it.quantity), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Shopping List</h1>
          <p className="text-muted-foreground mt-1">Auto-generated from your meal plans. Check items as you buy them.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleGenerate} disabled={generating}>
            {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarDays className="mr-2 h-4 w-4" />}
            Generate from Planned Meals
          </Button>
          <Button variant="outline" onClick={() => setNewListOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New List
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="space-y-3">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-2 w-full" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : lists.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-12 w-12" />}
          title="No shopping lists yet. Generate one from your meal plan."
          description="We&apos;ll pull the ingredients for this week&apos;s planned meals into a single checklist."
          action={<Button onClick={handleGenerate} disabled={generating}><CalendarDays className="mr-2 h-4 w-4" />Generate from Planned Meals</Button>}
        />
      ) : (
        <div className="space-y-4">
          {lists.map((list) => {
            const total = list.items.reduce((sum, it) => sum + ((it.food?.estimatedPrice ?? 0) * it.quantity), 0);
            const bought = list.items.filter((it) => it.isBought).length;
            const pct = list.items.length ? (bought / list.items.length) * 100 : 0;
            return (
              <Card key={list.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">{list.name}</CardTitle>
                      <CardDescription className="mt-1">
                        {list.items.length === 0
                          ? 'No items yet'
                          : `${bought} of ${list.items.length} bought · ${formatIDR(total)}`}
                      </CardDescription>
                    </div>
                    <Badge variant={pct === 100 ? 'success' : 'secondary'}>{Math.round(pct)}%</Badge>
                  </div>
                  <Progress value={pct} />
                </CardHeader>
                <CardContent className="space-y-2">
                  {list.items.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Empty list. Generate items from your meal plan to fill it.
                    </p>
                  ) : (
                    list.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-lg border px-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggle(item.id)}
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-muted-foreground transition-colors hover:border-primary"
                          aria-label={item.isBought ? 'Mark as not bought' : 'Mark as bought'}
                        >
                          {item.isBought ? <Check className="h-3 w-3 text-emerald-600" /> : null}
                        </button>
                        <p className={`flex-1 text-sm ${item.isBought ? 'text-muted-foreground line-through' : 'font-medium'}`}>
                          {item.quantity} {item.unit} {item.food?.name}
                        </p>
                        <span className="text-sm text-muted-foreground">
                          {formatIDR((item.food?.estimatedPrice ?? 0) * item.quantity)}
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
                <CardFooter className="justify-end">
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(list.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={newListOpen} onClose={() => setNewListOpen(false)} title="New Shopping List">
        <div className="space-y-4">
          <div>
            <Label>List Name</Label>
            <Input
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
              }}
              placeholder="e.g. Weekly groceries"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setNewListOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}