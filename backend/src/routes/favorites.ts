import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    const favorites = await prisma.favoriteMeal.findMany({
      where: { userId },
      include: { food: true },
      orderBy: { createdAt: 'desc' },
    });

    const recentlyEaten = await prisma.foodTracker.findMany({
      where: { userId },
      include: { food: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const recentlyRecommended = await prisma.food.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    res.json({
      favorites,
      recentlyEaten: recentlyEaten.map((t) => t.food),
      recentlyRecommended,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { foodId } = req.body;
    const favorite = await prisma.favoriteMeal.create({
      data: {
        userId: req.userId!,
        foodId,
      },
      include: { food: true },
    });
    res.status(201).json(favorite);
  } catch (err: any) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Already in favorites' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.favoriteMeal.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Favorite not found' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
