import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const goals = await prisma.nutritionGoal.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
    });

    const profile = await prisma.nutritionProfile.findUnique({ where: { userId: req.userId! } });

    const withProgress = goals.map((goal) => {
      let progress = 0;
      if (goal.targetValue > 0) {
        progress = Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100));
      }

      let status: 'on_track' | 'achieved' | 'behind' | 'expired' = 'on_track';
      const now = new Date();
      if (goal.isCompleted || goal.currentValue >= goal.targetValue) {
        status = 'achieved';
      } else if (now > goal.endDate) {
        status = 'expired';
      } else if (progress < 30) {
        status = 'behind';
      }

      return { ...goal, progress, status };
    });

    res.json(withProgress);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { type, targetValue, unit, endDate } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const goal = await prisma.nutritionGoal.create({
      data: {
        userId: req.userId!,
        type,
        targetValue,
        currentValue: 0,
        unit,
        startDate: today,
        endDate: new Date(endDate),
      },
    });
    res.status(201).json(goal);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { currentValue, targetValue } = req.body;
    const updated = await prisma.nutritionGoal.updateMany({
      where: { id: req.params.id, userId: req.userId! },
      data: {
        ...(currentValue !== undefined && { currentValue }),
        ...(targetValue !== undefined && { targetValue }),
      },
    });
    if (updated.count === 0) return res.status(404).json({ error: 'Goal not found' });
    const goal = await prisma.nutritionGoal.findUnique({ where: { id: req.params.id } });
    res.json(goal);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.nutritionGoal.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Goal not found' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
