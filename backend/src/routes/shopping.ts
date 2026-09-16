import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const lists = await prisma.shoppingList.findMany({
      where: { userId: req.userId! },
      include: { items: { include: { food: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(lists);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { name, items } = req.body;
    const list = await prisma.shoppingList.create({
      data: {
        userId: req.userId!,
        name,
        items: items
          ? {
              create: items.map((item: { foodId: string; quantity: number; unit: string }) => ({
                foodId: item.foodId,
                quantity: item.quantity,
                unit: item.unit,
              })),
            }
          : undefined,
      },
      include: { items: { include: { food: true } } },
    });
    res.status(201).json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const list = await prisma.shoppingList.findFirst({
      where: { id: req.params.id, userId: req.userId! },
      include: { items: { include: { food: true } } },
    });
    if (!list) return res.status(404).json({ error: 'List not found' });
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.shoppingList.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'List not found' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/item/:id', async (req: AuthRequest, res) => {
  try {
    const item = await prisma.shoppingListItem.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const list = await prisma.shoppingList.findFirst({
      where: { id: item.shoppingListId, userId: req.userId! },
    });
    if (!list) return res.status(403).json({ error: 'Forbidden' });

    const updated = await prisma.shoppingListItem.update({
      where: { id: req.params.id },
      data: { isBought: !item.isBought },
      include: { food: true },
    });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/generate', async (req: AuthRequest, res) => {
  try {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const sunday = new Date(now);
    sunday.setDate(now.getDate() - dayOfWeek);
    sunday.setHours(0, 0, 0, 0);
    const saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 6);
    saturday.setHours(23, 59, 59, 999);

    const mealPlans = await prisma.mealPlan.findMany({
      where: {
        userId: req.userId!,
        date: { gte: sunday, lte: saturday },
      },
      include: { items: { include: { food: true } } },
    });

    const foodQuantities = new Map<string, { foodId: string; quantity: number; unit: string }>();

    for (const plan of mealPlans) {
      for (const item of plan.items) {
        if (!item.foodId || !item.food) continue;
        const existing = foodQuantities.get(item.foodId);
        if (existing) {
          existing.quantity += item.portion;
        } else {
          foodQuantities.set(item.foodId, {
            foodId: item.foodId,
            quantity: item.portion,
            unit: item.food.servingSize,
          });
        }
      }
    }

    const items = Array.from(foodQuantities.values());

    const list = await prisma.shoppingList.create({
      data: {
        userId: req.userId!,
        name: `Weekly Shop - ${sunday.toLocaleDateString()}`,
        items: {
          create: items.map((i) => ({
            foodId: i.foodId,
            quantity: i.quantity,
            unit: i.unit,
          })),
        },
      },
      include: { items: { include: { food: true } } },
    });
    res.status(201).json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
