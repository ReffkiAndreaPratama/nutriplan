import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';

export const router = Router();

router.use(authMiddleware);

interface Insight {
  type: 'positive' | 'warning' | 'info';
  title: string;
  message: string;
}

router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const now = new Date();
    const dayOfWeek = now.getDay();

    const thisWeekEnd = new Date(now);
    thisWeekEnd.setHours(23, 59, 59, 999);
    const thisWeekStart = new Date(now);
    thisWeekStart.setDate(now.getDate() - dayOfWeek);
    thisWeekStart.setHours(0, 0, 0, 0);

    const lastWeekEnd = new Date(thisWeekStart);
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);
    lastWeekEnd.setHours(23, 59, 59, 999);
    const lastWeekStart = new Date(lastWeekEnd);
    lastWeekStart.setDate(lastWeekEnd.getDate() - 6);
    lastWeekStart.setHours(0, 0, 0, 0);

    const thisWeekTrackers = await prisma.foodTracker.findMany({
      where: { userId, date: { gte: thisWeekStart, lte: thisWeekEnd } },
      include: { food: true },
    });

    const lastWeekTrackers = await prisma.foodTracker.findMany({
      where: { userId, date: { gte: lastWeekStart, lte: lastWeekEnd } },
      include: { food: true },
    });

    const calcAverages = (trackers: typeof thisWeekTrackers) => {
      const totalCalories = trackers.reduce((sum, t) => sum + (t.food ? t.food.calories * t.portion : 0), 0);
      const totalProtein = trackers.reduce((sum, t) => sum + (t.food ? t.food.protein * t.portion : 0), 0);
      const totalSpending = trackers.reduce((sum, t) => sum + t.price, 0);
      const days = 7;
      return {
        calories: totalCalories / days,
        protein: totalProtein / days,
        spending: totalSpending / days,
      };
    };

    const thisWeek = calcAverages(thisWeekTrackers);
    const lastWeek = calcAverages(lastWeekTrackers);

    const insights: Insight[] = [];

    if (lastWeek.calories > 0) {
      const calorieDiff = ((thisWeek.calories - lastWeek.calories) / lastWeek.calories) * 100;
      if (calorieDiff > 15) {
        insights.push({
          type: 'warning',
          title: 'Calorie Intake Increased',
          message: `Your average daily calories went up by ${Math.round(calorieDiff)}% this week compared to last week.`,
        });
      } else if (calorieDiff < -15) {
        insights.push({
          type: 'positive',
          title: 'Calorie Intake Decreased',
          message: `Your average daily calories went down by ${Math.round(Math.abs(calorieDiff))}% this week. Nice job moderating your intake!`,
        });
      } else {
        insights.push({
          type: 'info',
          title: 'Stable Calorie Intake',
          message: `Your calorie intake has been consistent this week, averaging ${Math.round(thisWeek.calories)} cal/day.`,
        });
      }
    }

    if (lastWeek.protein > 0) {
      const proteinDiff = ((thisWeek.protein - lastWeek.protein) / lastWeek.protein) * 100;
      if (proteinDiff > 10) {
        insights.push({
          type: 'positive',
          title: 'Protein Intake Improved',
          message: `Your average daily protein increased by ${Math.round(proteinDiff)}% this week.`,
        });
      } else if (proteinDiff < -10) {
        insights.push({
          type: 'warning',
          title: 'Protein Intake Dropped',
          message: `Your average daily protein decreased by ${Math.round(Math.abs(proteinDiff))}% this week. Consider adding more protein-rich foods.`,
        });
      }
    }

    if (lastWeek.spending > 0) {
      const spendingDiff = ((thisWeek.spending - lastWeek.spending) / lastWeek.spending) * 100;
      if (spendingDiff > 20) {
        insights.push({
          type: 'warning',
          title: 'Spending Increased',
          message: `Your average daily spending went up by ${Math.round(spendingDiff)}% this week.`,
        });
      } else if (spendingDiff < -20) {
        insights.push({
          type: 'positive',
          title: 'Spending Decreased',
          message: `You're spending ${Math.round(Math.abs(spendingDiff))}% less on food this week. Great budget management!`,
        });
      }
    }

    if (insights.length === 0) {
      insights.push({
        type: 'info',
        title: 'Getting Started',
        message: 'Log your meals for a few days to receive personalized insights about your eating patterns.',
      });
    }

    res.json(insights);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
