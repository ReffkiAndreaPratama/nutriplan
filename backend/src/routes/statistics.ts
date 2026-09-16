import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const range = parseInt(req.query.range as string) || 7;
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - range);

    const trackers = await prisma.foodTracker.findMany({
      where: {
        userId: req.userId!,
        date: { gte: startDate, lte: endDate },
      },
      include: { food: true },
    });

    const dailyMap = new Map<string, { calories: number; protein: number; carbs: number; fat: number; price: number }>();

    for (let i = 0; i < range; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 });
    }

    for (const t of trackers) {
      const key = t.date.toISOString().split('T')[0];
      const day = dailyMap.get(key);
      if (!day || !t.food) continue;
      day.calories += t.food.calories * t.portion;
      day.protein += t.food.protein * t.portion;
      day.carbs += t.food.carbs * t.portion;
      day.fat += t.food.fat * t.portion;
      day.price += t.price;
    }

    const profile = await prisma.nutritionProfile.findUnique({ where: { userId: req.userId! } });
    const calorieTarget = profile?.dailyCalorieTarget || 2000;

    let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalSpending = 0;
    let daysInRange = 0, daysOnTarget = 0;

    const dailyData = Array.from(dailyMap.entries()).map(([date, data]) => {
      totalCalories += data.calories;
      totalProtein += data.protein;
      totalCarbs += data.carbs;
      totalFat += data.fat;
      totalSpending += data.price;
      daysInRange++;

      const inRange = data.calories > 0;
      if (inRange && data.calories >= calorieTarget * 0.9 && data.calories <= calorieTarget * 1.1) {
        daysOnTarget++;
      }

      return { date, ...data, inRange };
    });

    const daysWithData = Math.max(daysInRange, 1);
    const totalMacroGrams = totalProtein + totalCarbs + totalFat;

    const goalAdherence = daysWithData > 0 ? Math.round((daysOnTarget / daysWithData) * 100) : 0;

    res.json({
      averageCalories: Math.round(totalCalories / daysWithData),
      avgProtein: Math.round(totalProtein / daysWithData),
      avgCarbs: Math.round(totalCarbs / daysWithData),
      avgFat: Math.round(totalFat / daysWithData),
      avgSpending: Math.round((totalSpending / daysWithData) * 100) / 100,
      goalAdherence,
      dailyData,
      macroDistribution: {
        protein: totalMacroGrams > 0 ? Math.round((totalProtein / totalMacroGrams) * 100) : 0,
        carbs: totalMacroGrams > 0 ? Math.round((totalCarbs / totalMacroGrams) * 100) : 0,
        fat: totalMacroGrams > 0 ? Math.round((totalFat / totalMacroGrams) * 100) : 0,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
