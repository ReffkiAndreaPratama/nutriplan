import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';
import type { MealType } from '../lib/enums';
import { grantXp, updateStreak } from '../lib/gamification';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const dateStr = req.query.date as string | undefined;

    const where: any = { userId: req.userId! };
    if (dateStr) {
      const date = new Date(dateStr + 'T00:00:00');
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      where.date = { gte: date, lt: nextDate };
    }

    const entries = await prisma.foodTracker.findMany({
      where,
      include: { food: true, recipe: true },
      orderBy: [{ date: 'desc' }, { mealType: 'asc' }],
    });

    res.json(entries);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/summary/:date', async (req: AuthRequest, res) => {
  try {
    const date = new Date(req.params.date + 'T00:00:00');
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const entries = await prisma.foodTracker.findMany({
      where: {
        userId: req.userId!,
        date: { gte: date, lt: nextDate },
      },
      include: { food: true, recipe: { include: { ingredients: { include: { food: true } } } } },
    });

    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let price = 0;

    for (const entry of entries) {
      price += entry.price;
      if (entry.food) {
        calories += entry.food.calories * entry.portion;
        protein += entry.food.protein * entry.portion;
        carbs += entry.food.carbs * entry.portion;
        fat += entry.food.fat * entry.portion;
      } else if (entry.recipe && entry.recipe.ingredients.length > 0) {
        const recipeServingMultiplier = entry.portion;
        for (const ing of entry.recipe.ingredients) {
          const amountPerServing = ing.amount / entry.recipe.servings;
          const ingNutrition = amountPerServing * recipeServingMultiplier;
          calories += ing.food.calories * ingNutrition;
          protein += ing.food.protein * ingNutrition;
          carbs += ing.food.carbs * ingNutrition;
          fat += ing.food.fat * ingNutrition;
        }
      }
    }

    res.json({
      date: req.params.date,
      calories: Math.round(calories * 100) / 100,
      protein: Math.round(protein * 100) / 100,
      carbs: Math.round(carbs * 100) / 100,
      fat: Math.round(fat * 100) / 100,
      price: Math.round(price * 100) / 100,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { date, mealType, foodId, recipeId, portion, price, notes } = req.body as {
      date: string;
      mealType: MealType;
      foodId?: string;
      recipeId?: string;
      portion: number;
      price?: number;
      notes?: string;
    };

    const entry = await prisma.foodTracker.create({
      data: {
        userId: req.userId!,
        date: new Date(date + 'T00:00:00'),
        mealType,
        foodId: foodId || null,
        recipeId: recipeId || null,
        portion,
        price: price ?? 0,
        notes: notes || null,
      },
      include: { food: true, recipe: true },
    });

    const entryDate = new Date(date + 'T00:00:00');
    const streakResult = await updateStreak(req.userId!, entryDate);
    const xpResult = await grantXp(req.userId!, 10, { skipBadges: false });

    res.status(201).json({
      ...entry,
      gamification: {
        xpAwarded: xpResult.xp,
        levelUp: xpResult.levelUp,
        level: xpResult.levelAfter,
        earnedBadges: xpResult.earnedBadges,
        streakInc: streakResult.streakInc,
        streak: streakResult.streak,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.foodTracker.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    const { date, mealType, foodId, recipeId, portion, price, notes } = req.body;

    const updated = await prisma.foodTracker.update({
      where: { id: existing.id },
      data: {
        ...(date && { date: new Date(date + 'T00:00:00') }),
        ...(mealType && { mealType }),
        ...(foodId !== undefined && { foodId: foodId || null }),
        ...(recipeId !== undefined && { recipeId: recipeId || null }),
        ...(portion !== undefined && { portion }),
        ...(price !== undefined && { price }),
        ...(notes !== undefined && { notes: notes || null }),
      },
      include: { food: true, recipe: true },
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.foodTracker.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    await prisma.foodTracker.delete({ where: { id: existing.id } });
    res.json({ message: 'Deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
