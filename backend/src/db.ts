import { PrismaClient } from '@prisma/client';

function parseList(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const prisma = new PrismaClient().$extends({
  result: {
    food: {
      ingredients: {
        needs: { ingredients: true },
        compute(food) {
          return parseList(food.ingredients);
        },
      },
    },
    recipe: {
      instructions: {
        needs: { instructions: true },
        compute(recipe) {
          return parseList(recipe.instructions);
        },
      },
    },
    nutritionProfile: {
      cookingEquipment: {
        needs: { cookingEquipment: true },
        compute(profile) {
          return parseList(profile.cookingEquipment);
        },
      },
    },
  },
});

export async function connectDB() {
  try {
    await prisma.$connect();
    console.log('Database connected');
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
}