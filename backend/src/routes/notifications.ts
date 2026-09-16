import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.userId! },
      orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/read-all', async (req: AuthRequest, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.userId!, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/read', async (req: AuthRequest, res) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.userId! },
      data: { isRead: true },
    });
    if (updated.count === 0) return res.status(404).json({ error: 'Notification not found' });
    const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
    res.json(notification);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.notification.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Notification not found' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/check', async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const profile = await prisma.nutritionProfile.findUnique({ where: { userId } });
    const generated: any[] = [];

    const todayTrackers = await prisma.foodTracker.findMany({
      where: { userId, date: { gte: today, lt: tomorrow } },
      include: { food: true },
    });

    let totalCalories = 0;
    let totalPrice = 0;
    for (const t of todayTrackers) {
      if (t.food) {
        totalCalories += t.food.calories * t.portion;
      }
      totalPrice += t.price;
    }

    if (profile && totalPrice > profile.dailyBudget) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId,
          type: 'BUDGET_WARNING',
          createdAt: { gte: today, lt: tomorrow },
        },
      });

      if (!existing) {
        const notif = await prisma.notification.create({
          data: {
            userId,
            type: 'BUDGET_WARNING',
            title: 'Budget Warning',
            message: `You've spent $${totalPrice.toFixed(2)} today, exceeding your $${profile.dailyBudget.toFixed(2)} daily budget.`,
          },
        });
        generated.push(notif);
      }
    }

    const activeGoals = await prisma.nutritionGoal.findMany({
      where: { userId, isCompleted: false, endDate: { gte: today } },
    });

    for (const goal of activeGoals) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId,
          type: 'GOAL_REMINDER',
          title: `Goal Reminder: ${goal.type}`,
          createdAt: { gte: today, lt: tomorrow },
        },
      });

      if (!existing) {
        const progress = goal.targetValue > 0 ? Math.round((goal.currentValue / goal.targetValue) * 100) : 0;
        const daysLeft = Math.ceil((goal.endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        const notif = await prisma.notification.create({
          data: {
            userId,
            type: 'GOAL_REMINDER',
            title: `Goal Reminder: ${goal.type}`,
            message: `Your ${goal.type.toLowerCase()} goal is ${progress}% complete with ${daysLeft} days remaining. Current: ${goal.currentValue} ${goal.unit} / Target: ${goal.targetValue} ${goal.unit}.`,
          },
        });
        generated.push(notif);
      }
    }

    res.json(generated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
