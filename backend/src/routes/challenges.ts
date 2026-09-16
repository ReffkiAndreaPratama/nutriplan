import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';
import { currentWeekStart, grantXp, daysBetween } from '../lib/gamification';

export const router = Router();
router.use(authMiddleware);

async function computeChallengeProgress(userId: string, challengeCode: string, weekStart: Date, weekEnd: Date, targetValue: number) {
  switch (challengeCode) {
    case 'CHALL_TRACK': {
      const count = await prisma.foodTracker.count({
        where: { userId, date: { gte: weekStart, lt: weekEnd } },
      });
      return count;
    }
    case 'CHALL_BUDGET': {
      const profile = await prisma.nutritionProfile.findUnique({ where: { userId } });
      const budget = profile?.dailyBudget ?? 0;
      const trackerDays = await prisma.foodTracker.groupBy({
        by: ['date'],
        _sum: { price: true },
        where: { userId, date: { gte: weekStart, lt: weekEnd } },
      });
      return trackerDays.filter((d) => (d._sum.price ?? 0) <= budget).length;
    }
    case 'CHALL_WATER': {
      const profile = await prisma.nutritionProfile.findUnique({ where: { userId } });
      const target = profile?.dailyWaterTarget ?? 2500;
      const waterDays = await prisma.waterEntry.groupBy({
        by: ['date'],
        _sum: { amountMl: true },
        where: { userId, date: { gte: weekStart, lt: weekEnd } },
      });
      return waterDays.filter((d) => (d._sum.amountMl ?? 0) >= target).length;
    }
    case 'CHALL_LOCAL': {
      const count = await prisma.foodTracker.count({
        where: { userId, date: { gte: weekStart, lt: weekEnd }, food: { isLocal: true } },
      });
      return count;
    }
    default:
      return 0;
  }
}

router.get('/', async (req: AuthRequest, res) => {
  try {
    const now = new Date();
    const weekStart = currentWeekStart(now);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const challenges = await prisma.weeklyChallenge.findMany({ orderBy: { code: 'asc' } });
    const results = [];

    for (const ch of challenges) {
      let progressRow = await prisma.challengeProgress.findFirst({
        where: { userId: req.userId!, challengeId: ch.id, weekStart },
      });

      const progress = await computeChallengeProgress(req.userId!, ch.code, weekStart, weekEnd, ch.targetValue);
      const completed = progress >= ch.targetValue;

      if (!progressRow) {
        progressRow = await prisma.challengeProgress.create({
          data: { userId: req.userId!, challengeId: ch.id, weekStart, progress, completed },
        });
      } else if (completed && !progressRow.completed) {
        await prisma.challengeProgress.update({
          where: { id: progressRow.id },
          data: { progress, completed: true, completedAt: new Date() },
        });
        await grantXp(req.userId!, ch.xpReward, { skipBadges: false });
        progressRow.completed = true;
      } else if (!completed && progressRow.progress !== progress) {
        await prisma.challengeProgress.update({
          where: { id: progressRow.id },
          data: { progress },
        });
      }

      results.push({
        ...ch,
        progress,
        completed: progressRow.completed,
        completedAt: progressRow.completedAt,
      });
    }

    res.json({ weekStart: weekStart.toISOString().slice(0, 10), weekEnd: weekEnd.toISOString().slice(0, 10), challenges: results });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
