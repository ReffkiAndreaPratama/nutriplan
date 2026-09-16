import { Router, Response } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import type { FoodCategory } from '../lib/enums';
import { FOOD_CATEGORIES } from '../lib/enums';
import { prisma } from '../db';

const router = Router();

const foodSchema = z.object({
  name: z.string().min(1),
  category: z.enum(FOOD_CATEGORIES),
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
  fiber: z.number().min(0),
  servingSize: z.string().min(1),
  estimatedPrice: z.number().min(0),
  ingredients: z.array(z.string()).default([]),
  isLocal: z.boolean().default(false),
});

router.get('/', async (req, res: Response) => {
  try {
    const { search, category, maxPrice } = req.query;

    const where: Prisma.FoodWhereInput = {};

    if (search && typeof search === 'string') {
      where.name = { contains: search };
    }

    if (category && typeof category === 'string') {
      where.category = category as FoodCategory;
    }

    if (maxPrice && typeof maxPrice === 'string') {
      const price = parseFloat(maxPrice);
      if (!isNaN(price)) {
        where.estimatedPrice = { lte: price };
      }
    }

    const foods = await prisma.food.findMany({ where });
    return res.json({ foods });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res: Response) => {
  try {
    const food = await prisma.food.findUnique({ where: { id: req.params.id } });
    if (!food) {
      return res.status(404).json({ error: 'Food not found' });
    }
    return res.json({ food });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res: Response) => {
  try {
    const body = foodSchema.parse(req.body);
    const { ingredients, ...rest } = body;
    const food = await prisma.food.create({
      data: { ...rest, ingredients: JSON.stringify(ingredients) },
    });
    return res.status(201).json({ food });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req, res: Response) => {
  try {
    const body = foodSchema.partial().parse(req.body);
    const { ingredients, ...rest } = body;
    const food = await prisma.food.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(ingredients !== undefined && { ingredients: JSON.stringify(ingredients) }),
      },
    });
    return res.json({ food });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    return res.status(404).json({ error: 'Food not found' });
  }
});

router.delete('/:id', async (req, res: Response) => {
  try {
    await prisma.food.delete({ where: { id: req.params.id } });
    return res.json({ message: 'Food deleted' });
  } catch {
    return res.status(404).json({ error: 'Food not found' });
  }
});

export default router;
