import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 90, 365);
    const entries = await prisma.weightEntry.findMany({
      where: { userId: req.userId! },
      orderBy: { date: 'asc' },
    });

    const latest = entries.length > 0 ? entries[entries.length - 1] : null;
    const first = entries.length > 0 ? entries[0] : null;
    const delta = latest && first ? Math.round((latest.weightKg - first.weightKg) * 100) / 100 : 0;

    res.json({
      entries: entries.slice(-limit),
      latestWeightKg: latest?.weightKg ?? null,
      startWeightKg: first?.weightKg ?? null,
      deltaKg: delta,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { date, weightKg } = req.body as { date?: string; weightKg: number };
    if (!weightKg || weightKg <= 0) return res.status(400).json({ error: 'weightKg > 0 required' });

    const dateStr = date || new Date().toISOString().slice(0, 10);
    const entryDate = new Date(dateStr + 'T00:00:00');

    const entry = await prisma.weightEntry.create({
      data: { userId: req.userId!, date: entryDate, weightKg },
    });

    res.status(201).json({ entry });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    await prisma.weightEntry.deleteMany({ where: { id: req.params.id, userId: req.userId! } });
    res.json({ message: 'Deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
