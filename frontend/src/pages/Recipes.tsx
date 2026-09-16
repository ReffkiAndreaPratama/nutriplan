import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getRecipes } from '@/lib/api';
import type { Recipe } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Clock, ChefHat } from 'lucide-react';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const DIFFICULTY_BADGE: Record<string, 'success' | 'warning' | 'destructive'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'destructive',
};

export default function Recipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setRecipes(await getRecipes());
      } catch {
        toast({ title: 'Error', description: 'Failed to load recipes', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Recipes</h1>
        <p className="text-muted-foreground mt-1">Discover nutritious recipes using local ingredients</p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-5 w-3/4" /></CardHeader>
              <CardContent className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></CardContent>
            </Card>
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <EmptyState icon={<ChefHat className="h-12 w-12" />} title="No recipes yet" description="Recipes will appear here once created" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => {
            const n = recipe.nutritionPerServing;
            return (
              <Link to={`/recipes/${recipe.id}`} key={recipe.id} className="block">
                <Card className="h-full transition-shadow hover:ring-2 hover:ring-primary/40">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{recipe.name}</CardTitle>
                      <Badge variant={DIFFICULTY_BADGE[recipe.difficulty] ?? 'default'}>{recipe.difficulty}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{recipe.cookingTime} min</span>
                      <span>Serves {recipe.servings}</span>
                      <span>{formatIDR(recipe.estimatedPrice)}</span>
                    </div>
                    {n && (
                      <div className="flex gap-3 text-sm">
                        <span className="font-medium">{n.calories} kcal</span>
                        <span className="text-muted-foreground">P {n.protein}g</span>
                        <span className="text-muted-foreground">C {n.carbs}g</span>
                        <span className="text-muted-foreground">F {n.fat}g</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
