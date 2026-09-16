import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';
import type { MealType } from '../lib/enums';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const dateStr = (req.query.date as string) || new Date().toISOString().slice(0, 10);
    const date = new Date(dateStr + 'T00:00:00');

    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const mealPlans = await prisma.mealPlan.findMany({
      where: {
        userId: req.userId!,
        date: { gte: date, lt: nextDate },
      },
      include: {
        items: {
          include: {
            food: true,
            recipe: { include: { ingredients: { include: { food: true } } } },
          },
        },
      },
      orderBy: { mealType: 'asc' },
    });

    const grouped: Record<string, typeof mealPlans> = {};
    for (const plan of mealPlans) {
      if (!grouped[plan.mealType]) grouped[plan.mealType] = [];
      grouped[plan.mealType].push(plan);
    }

    res.json(grouped);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/date/:date', async (req: AuthRequest, res) => {
  try {
    const date = new Date(req.params.date + 'T00:00:00');
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const mealPlans = await prisma.mealPlan.findMany({
      where: {
        userId: req.userId!,
        date: { gte: date, lt: nextDate },
      },
      include: {
        items: {
          include: {
            food: true,
            recipe: { include: { ingredients: { include: { food: true } } } },
          },
        },
      },
      orderBy: { mealType: 'asc' },
    });

    const grouped: Record<string, typeof mealPlans> = {};
    for (const plan of mealPlans) {
      if (!grouped[plan.mealType]) grouped[plan.mealType] = [];
      grouped[plan.mealType].push(plan);
    }

    res.json(grouped);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { date, mealType, items } = req.body as {
      date: string;
      mealType: MealType;
      items: Array<{ foodId?: string; recipeId?: string; portion: number }>;
    };

    const planDate = new Date(date + 'T00:00:00');

    const mealPlan = await prisma.mealPlan.create({
      data: {
        userId: req.userId!,
        date: planDate,
        mealType,
        items: {
          create: items.map((item) => ({
            foodId: item.foodId || null,
            recipeId: item.recipeId || null,
            portion: item.portion,
          })),
        },
      },
      include: {
        items: {
          include: {
            food: true,
            recipe: { include: { ingredients: { include: { food: true } } } },
          },
        },
      },
    });

    res.status(201).json(mealPlan);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { mealType, date, items } = req.body as {
      mealType?: MealType;
      date?: string;
      items?: Array<{ foodId?: string; recipeId?: string; portion: number }>;
    };

    const existing = await prisma.mealPlan.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    if (items) {
      await prisma.mealPlanItem.deleteMany({ where: { mealPlanId: existing.id } });
    }

    const updated = await prisma.mealPlan.update({
      where: { id: existing.id },
      data: {
        ...(mealType && { mealType }),
        ...(date && { date: new Date(date + 'T00:00:00') }),
        ...(items && {
          items: {
            create: items.map((item) => ({
              foodId: item.foodId || null,
              recipeId: item.recipeId || null,
              portion: item.portion,
            })),
          },
        }),
      },
      include: {
        items: {
          include: {
            food: true,
            recipe: { include: { ingredients: { include: { food: true } } } },
          },
        },
      },
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.mealPlan.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    await prisma.mealPlan.delete({ where: { id: existing.id } });
    res.json({ message: 'Deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/items', async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.mealPlan.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const { foodId, recipeId, portion } = req.body as {
      foodId?: string;
      recipeId?: string;
      portion: number;
    };

    const item = await prisma.mealPlanItem.create({
      data: {
        mealPlanId: existing.id,
        foodId: foodId || null,
        recipeId: recipeId || null,
        portion,
      },
      include: {
        food: true,
        recipe: { include: { ingredients: { include: { food: true } } } },
      },
    });

    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/item/:itemId', async (req: AuthRequest, res) => {
  try {
    const item = await prisma.mealPlanItem.findFirst({
      where: {
        id: req.params.itemId,
        mealPlan: { userId: req.userId! },
      },
    });
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    await prisma.mealPlanItem.delete({ where: { id: item.id } });
    res.json({ message: 'Deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/shopping-list', async (req: AuthRequest, res) => {
  try {
    const { startDate, endDate } = req.body as { startDate: string; endDate: string };

    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T23:59:59');

    const mealPlans = await prisma.mealPlan.findMany({
      where: {
        userId: req.userId!,
        date: { gte: start, lte: end },
      },
      include: {
        items: {
          include: {
            food: true,
            recipe: { include: { ingredients: { include: { food: true } } } },
          },
        },
      },
    });

    const ingredientMap = new Map<string, { foodId: string; quantity: number; unit: string }>();

    for (const plan of mealPlans) {
      for (const item of plan.items) {
        if (item.recipe) {
          for (const ing of item.recipe.ingredients) {
            const key = `${ing.foodId}:${ing.unit}`;
            const scaled = (ing.amount / item.recipe.servings) * item.portion;
            const existing = ingredientMap.get(key);
            if (existing) {
              existing.quantity += scaled;
            } else {
              ingredientMap.set(key, { foodId: ing.foodId, quantity: scaled, unit: ing.unit });
            }
          }
        } else if (item.food) {
          const key = `${item.foodId}:serving`;
          const existing = ingredientMap.get(key);
          if (existing) {
            existing.quantity += item.portion;
          } else {
            ingredientMap.set(key, { foodId: item.foodId!, quantity: item.portion, unit: 'serving' });
          }
        }
      }
    }

    const list = await prisma.shoppingList.create({
      data: {
        userId: req.userId!,
        name: `Shopping List ${startDate} to ${endDate}`,
        items: {
          create: Array.from(ingredientMap.values()),
        },
      },
      include: { items: { include: { food: true } } },
    });

    res.status(201).json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
