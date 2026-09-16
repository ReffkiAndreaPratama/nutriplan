import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';
import { getBadgeStates, levelProgress, xpForLevel } from '../lib/gamification';

export const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId! } });
    const badges = await getBadgeStates(req.userId!);
    const totalXp = user.xp;
    const level = user.level;
    const progress = levelProgress(totalXp, level);

    res.json({
      xp: totalXp,
      level,
      levelProgress: progress,
      xpToNext: xpForLevel(level),
      streak: user.currentStreak,
      bestStreak: user.bestStreak,
      badges,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
