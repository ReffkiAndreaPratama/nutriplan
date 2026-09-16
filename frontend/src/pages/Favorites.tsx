import { useState, useEffect } from 'react';
import {
  getFavorites,
  removeFavorite,
  addFavorite,
  createMealPlan,
  logMeal,
} from '@/lib/api';
import type { FavoritesResponse, FavoriteMeal, Food } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Heart, HeartOff, Plus, UtensilsCrossed, Sparkles } from 'lucide-react';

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

const todayStr = () => new Date().toISOString().slice(0, 10);

type Tab = 'favorites' | 'eaten' | 'recommended';

export default function Favorites() {
  const [tab, setTab] = useState<Tab>('favorites');
  const [data, setData] = useState<FavoritesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getFavorites()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleRemoveFavorite = async (id: string) => {
    try {
      await removeFavorite(id);
      toast({ title: 'Removed', description: 'Removed from favorites' });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to remove', variant: 'destructive' });
    }
  };

  const handleAddFavorite = async (foodId: string) => {
    try {
      await addFavorite(foodId);
      toast({ title: 'Favorited', description: 'Added to favorites' });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to add favorite', variant: 'destructive' });
    }
  };

  const handleAddToToday = async (foodId: string) => {
    try {
      await createMealPlan({ date: todayStr(), mealType: 'LUNCH', items: [{ foodId, portion: 1 }] });
      toast({ title: 'Added', description: 'Added to today\'s lunch' });
    } catch {
      toast({ title: 'Error', description: 'Failed to add', variant: 'destructive' });
    }
  };

  const handleLogAgain = async (food: Food) => {
    try {
      await logMeal({ date: todayStr(), mealType: 'SNACK', foodId: food.id, portion: 1, price: food.estimatedPrice });
      toast({ title: 'Logged', description: `${food.name} logged as snack` });
    } catch {
      toast({ title: 'Error', description: 'Failed to log meal', variant: 'destructive' });
    }
  };

  const TABS: { key: Tab; label: string }[] = [
    { key: 'favorites', label: 'Favorite Meals' },
    { key: 'eaten', label: 'Recently Eaten' },
    { key: 'recommended', label: 'Recently Recommended' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Favorites & History</h1>
        <p className="text-muted-foreground mt-1">Your favorite meals and recent activity</p>
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <Button
            key={t.key}
            variant={tab === t.key ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : tab === 'favorites' ? (
        data?.favorites.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-12 w-12" />}
            title="No favorite meals"
            description="Heart a food to add it to your favorites"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data?.favorites.map((fav: FavoriteMeal) => (
              <Card key={fav.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{fav.food.name}</CardTitle>
                    <Badge variant={CATEGORY_BADGE[fav.food.category] ?? 'outline'}>{fav.food.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-3 text-sm text-muted-foreground">
                    <span>{fav.food.calories} kcal</span>
                    <span>{formatIDR(fav.food.estimatedPrice)}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => handleRemoveFavorite(fav.id)}>
                      <HeartOff className="mr-1 h-4 w-4" /> Remove
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleAddToToday(fav.food.id)}>
                      <Plus className="mr-1 h-4 w-4" /> Add to today
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : tab === 'eaten' ? (
        data?.recentlyEaten.length === 0 ? (
          <EmptyState
            icon={<UtensilsCrossed className="h-12 w-12" />}
            title="No meals logged yet"
            description="Start logging meals to see your history"
          />
        ) : (
          <div className="space-y-2">
            {data?.recentlyEaten.map((food: Food) => (
              <Card key={food.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{food.name}</p>
                    <p className="text-sm text-muted-foreground">{food.calories} kcal · {formatIDR(food.estimatedPrice)}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleLogAgain(food)}>
                    Log again?
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : (
        data?.recentlyRecommended.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-12 w-12" />}
            title="No recommendations yet"
            description="Complete your profile to get personalized recommendations"
          />
        ) : (
          <div className="space-y-2">
            {data?.recentlyRecommended.map((food: Food) => (
              <Card key={food.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{food.name}</p>
                    <p className="text-sm text-muted-foreground">{food.calories} kcal · {formatIDR(food.estimatedPrice)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleAddFavorite(food.id)}>
                      <Heart className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleAddToToday(food.id)}>
                      <Plus className="mr-1 h-4 w-4" /> Add to today
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      )}
    </div>
  );
}
