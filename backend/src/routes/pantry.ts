import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const items = await prisma.pantryItem.findMany({
      where: { userId: req.userId! },
      include: { food: true },
    });
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { foodId, quantity, unit, expiryDate } = req.body;
    const item = await prisma.pantryItem.create({
      data: {
        userId: req.userId!,
        foodId,
        quantity,
        unit,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      },
      include: { food: true },
    });
    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { quantity, unit, expiryDate } = req.body;
    const item = await prisma.pantryItem.updateMany({
      where: { id: req.params.id, userId: req.userId! },
      data: {
        ...(quantity !== undefined && { quantity }),
        ...(unit !== undefined && { unit }),
        ...(expiryDate !== undefined && { expiryDate: expiryDate ? new Date(expiryDate) : null }),
      },
    });
    if (item.count === 0) return res.status(404).json({ error: 'Item not found' });
    const updated = await prisma.pantryItem.findUnique({ where: { id: req.params.id }, include: { food: true } });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.pantryItem.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Item not found' });
    res.json({ success: true });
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
    const pantryFoodNames = pantryItems.map((pi) => pi.food.name);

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
