import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { generateRecommendations } from '../lib/recommendation';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const recommendations = await generateRecommendations(req.userId!);
    res.json(recommendations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/meals-you-can-make', async (req: AuthRequest, res) => {
  try {
    const pantryItems = await prisma.pantryItem.findMany({
      where: { userId: req.userId! },
      include: { food: true },
    });

    const pantryFoodIds = new Set(pantryItems.map((pi) => pi.foodId));

    const recipes = await prisma.recipe.findMany({
      include: { ingredients: { include: { food: true } } },
    });

    const possibleRecipes = recipes.filter((recipe) =>
      recipe.ingredients.every((ing) => pantryFoodIds.has(ing.foodId)),
    );

    const possibleFoods = await prisma.food.findMany({
      where: { id: { in: Array.from(pantryFoodIds) } },
    });

    res.json({ recipes: possibleRecipes, foods: possibleFoods });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
