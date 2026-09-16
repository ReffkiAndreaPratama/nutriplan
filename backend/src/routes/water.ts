import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';
import { grantXp, startOfDay, daysBetween } from '../lib/gamification';

export const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const dateStr = (req.query.date as string) || new Date().toISOString().slice(0, 10);
    const date = new Date(dateStr + 'T00:00:00');
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);

    const [profile, entries, weekData] = await Promise.all([
      prisma.nutritionProfile.findUnique({ where: { userId: req.userId! } }),
      prisma.waterEntry.findMany({
        where: { userId: req.userId!, date: { gte: date, lt: nextDay } },
        orderBy: { createdAt: 'desc' },
      }),
      (async () => {
        const weekStart = new Date(date);
        weekStart.setDate(weekStart.getDate() - 6);
        const allEntries = await prisma.waterEntry.findMany({
          where: { userId: req.userId!, date: { gte: weekStart, lt: nextDay } },
        });

        const dailyMap: Record<string, number> = {};
        for (let i = 6; i >= 0; i--) {
          const d = new Date(weekStart);
          d.setDate(d.getDate() + i);
          const key = startOfDay(d).toISOString().slice(0, 10);
          dailyMap[key] = 0;
        }
        for (const e of allEntries) {
          const key = startOfDay(e.date).toISOString().slice(0, 10);
          if (key in dailyMap) dailyMap[key] += e.amountMl;
        }
        return Object.entries(dailyMap).map(([d, consumedMl]) => ({ date: d, consumedMl }));
      })(),
    ]);

    const targetMl = profile?.dailyWaterTarget ?? 2500;
    const consumedMl = entries.reduce((sum, e) => sum + e.amountMl, 0);

    res.json({ date: dateStr, entries, consumedMl, targetMl, servings: Math.round(consumedMl / 250), weekly: weekData });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { date, amountMl } = req.body as { date?: string; amountMl: number };
    if (!amountMl || amountMl <= 0) return res.status(400).json({ error: 'amountMl > 0 required' });

    const dateStr = date || new Date().toISOString().slice(0, 10);
    const entryDate = new Date(dateStr + 'T00:00:00');
    const nextDay = new Date(entryDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const entry = await prisma.waterEntry.create({
      data: { userId: req.userId!, date: entryDate, amountMl },
    });

    const [profile, dayTotal] = await Promise.all([
      prisma.nutritionProfile.findUnique({ where: { userId: req.userId! } }),
      prisma.waterEntry.aggregate({
        where: { userId: req.userId!, date: { gte: entryDate, lt: nextDay } },
        _sum: { amountMl: true },
      }),
    ]);

    const consumedMl = dayTotal._sum.amountMl ?? 0;
    const targetMl = profile?.dailyWaterTarget ?? 2500;
    const targetReached = consumedMl >= targetMl;

    let xpAwarded = 0;
    if (targetReached) {
      // Award once per day: check if before this entry we were below target
      const prevTotal = consumedMl - amountMl;
      if (prevTotal < targetMl) {
        const xpResult = await grantXp(req.userId!, 10, { streakDate: entryDate, skipBadges: true });
        xpAwarded = xpResult.xp;
      }
    }

    res.status(201).json({ entry, consumedMl, targetMl, servings: Math.round(consumedMl / 250), targetReached, xpAwarded });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    await prisma.waterEntry.deleteMany({ where: { id: req.params.id, userId: req.userId! } });
    res.json({ message: 'Deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
