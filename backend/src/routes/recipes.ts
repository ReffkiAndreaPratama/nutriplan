import { Router } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { prisma } from '../db';
import type { Difficulty } from '../lib/enums';

export const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const recipes = await prisma.recipe.findMany({
      include: { ingredients: { include: { food: true } } },
    });

    const recipesWithNutrition = recipes.map((recipe) => {
      let totalCalories = 0;
      let totalProtein = 0;
      let totalCarbs = 0;
      let totalFat = 0;

      for (const ing of recipe.ingredients) {
        totalCalories += ing.food.calories * ing.amount;
        totalProtein += ing.food.protein * ing.amount;
        totalCarbs += ing.food.carbs * ing.amount;
        totalFat += ing.food.fat * ing.amount;
      }

      return {
        ...recipe,
        nutritionPerServing: {
          calories: Math.round((totalCalories / recipe.servings) * 100) / 100,
          protein: Math.round((totalProtein / recipe.servings) * 100) / 100,
          carbs: Math.round((totalCarbs / recipe.servings) * 100) / 100,
          fat: Math.round((totalFat / recipe.servings) * 100) / 100,
        },
      };
    });

    res.json(recipesWithNutrition);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: req.params.id },
      include: { ingredients: { include: { food: true } } },
    });
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    for (const ing of recipe.ingredients) {
      totalCalories += ing.food.calories * ing.amount;
      totalProtein += ing.food.protein * ing.amount;
      totalCarbs += ing.food.carbs * ing.amount;
      totalFat += ing.food.fat * ing.amount;
    }

    res.json({
      ...recipe,
      nutritionPerServing: {
        calories: Math.round((totalCalories / recipe.servings) * 100) / 100,
        protein: Math.round((totalProtein / recipe.servings) * 100) / 100,
        carbs: Math.round((totalCarbs / recipe.servings) * 100) / 100,
        fat: Math.round((totalFat / recipe.servings) * 100) / 100,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { name, instructions, cookingTime, difficulty, servings, ingredients, estimatedPrice } =
      req.body as {
        name: string;
        instructions: string[];
        cookingTime: number;
        difficulty: Difficulty;
        servings: number;
        ingredients: Array<{ foodId: string; amount: number; unit: string }>;
        estimatedPrice: number;
      };

    const recipe = await prisma.recipe.create({
      data: {
        name,
        instructions: JSON.stringify(instructions),
        cookingTime,
        difficulty,
        servings,
        estimatedPrice,
        ingredients: {
          create: ingredients.map((ing) => ({
            foodId: ing.foodId,
            amount: ing.amount,
            unit: ing.unit,
          })),
        },
      },
      include: { ingredients: { include: { food: true } } },
    });

    res.status(201).json(recipe);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.recipe.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    const { name, instructions, cookingTime, difficulty, servings, ingredients, estimatedPrice } =
      req.body;

    if (ingredients) {
      await prisma.recipeIngredient.deleteMany({ where: { recipeId: existing.id } });
    }

    const updated = await prisma.recipe.update({
      where: { id: existing.id },
      data: {
        ...(name && { name }),
        ...(instructions && { instructions: JSON.stringify(instructions) }),
        ...(cookingTime !== undefined && { cookingTime }),
        ...(difficulty && { difficulty }),
        ...(servings !== undefined && { servings }),
        ...(estimatedPrice !== undefined && { estimatedPrice }),
        ...(ingredients && {
          ingredients: {
            create: ingredients.map((ing: { foodId: string; amount: number; unit: string }) => ({
              foodId: ing.foodId,
              amount: ing.amount,
              unit: ing.unit,
            })),
          },
        }),
      },
      include: { ingredients: { include: { food: true } } },
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.recipe.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    await prisma.recipe.delete({ where: { id: existing.id } });
    res.json({ message: 'Deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
