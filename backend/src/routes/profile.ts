import { Router, Response } from 'express';
import { z } from 'zod';
import type { Gender, ActivityLevel, Goal, PreferenceType } from '../lib/enums';
import { GENDERS, ACTIVITY_LEVELS, GOALS, PREFERENCE_TYPES } from '../lib/enums';
import { prisma } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { calculateBMR, calculateTDEE, calculateTargets } from '../lib/nutrition';
import { grantXp } from '../lib/gamification';

const router = Router();
router.use(authMiddleware);

const profileSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(1).max(120),
  gender: z.enum(GENDERS),
  height: z.number().positive(),
  weight: z.number().positive(),
  activityLevel: z.enum(ACTIVITY_LEVELS),
  goal: z.enum(GOALS),
  mealsPerDay: z.number().int().min(1).max(10),
  dailyBudget: z.number().min(0),
  cookingTime: z.number().int().min(0),
  cookingEquipment: z.array(z.string()).default([]),
  preferences: z.array(z.object({
    foodName: z.string(),
    type: z.enum(PREFERENCE_TYPES),
  })).default([]),
  allergies: z.array(z.object({
    allergen: z.string(),
  })).default([]),
});

function computeTargets(data: {
  weight: number;
  height: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: Goal;
}) {
  const bmr = calculateBMR(data.weight, data.height, data.age, data.gender);
  const tdee = calculateTDEE(bmr, data.activityLevel);
  return calculateTargets(tdee, data.goal, data.weight);
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const profile = await prisma.nutritionProfile.findUnique({
      where: { userId: req.userId! },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    const preferences = await prisma.foodPreference.findMany({
      where: { userId: req.userId! },
    });

    const allergies = await prisma.allergy.findMany({
      where: { userId: req.userId! },
    });

    return res.json({ profile, preferences, allergies });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = profileSchema.parse(req.body);
    const { preferences, allergies, cookingEquipment, ...profileData } = body;
    const targets = computeTargets(profileData);

    const existing = await prisma.nutritionProfile.findUnique({ where: { userId: req.userId! } });

    const profile = await prisma.nutritionProfile.upsert({
      where: { userId: req.userId! },
      create: {
        userId: req.userId!,
        ...profileData,
        cookingEquipment: JSON.stringify(cookingEquipment),
        dailyCalorieTarget: targets.calories,
        dailyProteinTarget: targets.protein,
        dailyCarbTarget: targets.carbs,
        dailyFatTarget: targets.fat,
      },
      update: {
        ...profileData,
        cookingEquipment: JSON.stringify(cookingEquipment),
        dailyCalorieTarget: targets.calories,
        dailyProteinTarget: targets.protein,
        dailyCarbTarget: targets.carbs,
        dailyFatTarget: targets.fat,
      },
    });

    let xpAwarded = 0;
    if (!existing) {
      const xpResult = await grantXp(req.userId!, 30);
      xpAwarded = xpResult.xp;
    }

    if (preferences.length > 0) {
      await prisma.foodPreference.deleteMany({ where: { userId: req.userId! } });
      await prisma.foodPreference.createMany({
        data: preferences.map((p) => ({
          userId: req.userId!,
          foodName: p.foodName,
          type: p.type,
        })),
      });
    }

    if (allergies.length > 0) {
      await prisma.allergy.deleteMany({ where: { userId: req.userId! } });
      await prisma.allergy.createMany({
        data: allergies.map((a) => ({
          userId: req.userId!,
          allergen: a.allergen,
        })),
      });
    }

    return res.json({ profile, xpAwarded });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = profileSchema.parse(req.body);
    const { preferences, allergies, cookingEquipment, ...profileData } = body;
    const targets = computeTargets(profileData);

    const profile = await prisma.nutritionProfile.upsert({
      where: { userId: req.userId! },
      create: {
        userId: req.userId!,
        ...profileData,
        cookingEquipment: JSON.stringify(cookingEquipment),
        dailyCalorieTarget: targets.calories,
        dailyProteinTarget: targets.protein,
        dailyCarbTarget: targets.carbs,
        dailyFatTarget: targets.fat,
      },
      update: {
        ...profileData,
        cookingEquipment: JSON.stringify(cookingEquipment),
        dailyCalorieTarget: targets.calories,
        dailyProteinTarget: targets.protein,
        dailyCarbTarget: targets.carbs,
        dailyFatTarget: targets.fat,
      },
    });

    if (preferences.length > 0) {
      await prisma.foodPreference.deleteMany({ where: { userId: req.userId! } });
      await prisma.foodPreference.createMany({
        data: preferences.map((p) => ({
          userId: req.userId!,
          foodName: p.foodName,
          type: p.type,
        })),
      });
    }

    if (allergies.length > 0) {
      await prisma.allergy.deleteMany({ where: { userId: req.userId! } });
      await prisma.allergy.createMany({
        data: allergies.map((a) => ({
          userId: req.userId!,
          allergen: a.allergen,
        })),
      });
    }

    return res.json({ profile });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const preferenceSchema = z.object({
  foodName: z.string().min(1),
  type: z.enum(PREFERENCE_TYPES),
});

router.post('/preferences', async (req: AuthRequest, res: Response) => {
  try {
    const body = preferenceSchema.parse(req.body);
    const preference = await prisma.foodPreference.create({
      data: {
        userId: req.userId!,
        foodName: body.foodName,
        type: body.type,
      },
    });
    return res.status(201).json({ preference });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/preferences/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.foodPreference.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    return res.json({ message: 'Preference deleted' });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const allergySchema = z.object({
  allergen: z.string().min(1),
});

router.post('/allergies', async (req: AuthRequest, res: Response) => {
  try {
    const body = allergySchema.parse(req.body);
    const allergy = await prisma.allergy.create({
      data: {
        userId: req.userId!,
        allergen: body.allergen,
      },
    });
    return res.status(201).json({ allergy });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/allergies/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.allergy.deleteMany({
      where: { id: req.params.id, userId: req.userId! },
    });
    return res.json({ message: 'Allergy deleted' });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
