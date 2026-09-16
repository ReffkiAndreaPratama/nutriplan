import type { Gender, ActivityLevel, Goal } from './enums';

export function calculateBMR(weight: number, height: number, age: number, gender: Gender): number {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return gender === 'MALE' ? base + 5 : base - 161;
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  const multipliers: Record<ActivityLevel, number> = {
    SEDENTARY: 1.2,
    LIGHT: 1.375,
    MODERATE: 1.55,
    ACTIVE: 1.725,
    VERY_ACTIVE: 1.9,
  };
  return bmr * multipliers[activityLevel];
}

export function calculateTargets(tdee: number, goal: Goal, weight: number) {
  let calories: number;
  let protein: number;
  let fatRatio: number;

  switch (goal) {
    case 'LOSE_WEIGHT':
      calories = tdee - 500;
      protein = weight * 1.6;
      fatRatio = 0.25;
      break;
    case 'GAIN_WEIGHT':
      calories = tdee + 300;
      protein = weight * 1.6;
      fatRatio = 0.25;
      break;
    case 'BUILD_MUSCLE':
      calories = tdee + 200;
      protein = weight * 2.0;
      fatRatio = 0.25;
      break;
    case 'MAINTAIN_WEIGHT':
    case 'HEALTHY_EATING':
    default:
      calories = tdee;
      protein = weight * 1.2;
      fatRatio = 0.3;
      break;
  }

  const fat = (calories * fatRatio) / 9;
  const carbs = (calories - protein * 4 - fat * 9) / 4;

  return {
    calories: Math.round(calories),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
  };
}

export function calculateNutritionScore(
  consumed: { calories: number; protein: number; carbs: number; fat: number },
  targets: { calories: number; protein: number; carbs: number; fat: number },
): number {
  const calorieScore = Math.max(0, 100 - Math.abs(consumed.calories - targets.calories) / targets.calories * 100);
  const proteinScore = Math.max(0, 100 - Math.abs(consumed.protein - targets.protein) / targets.protein * 100);
  const carbsScore = Math.max(0, 100 - Math.abs(consumed.carbs - targets.carbs) / targets.carbs * 100);
  const fatScore = Math.max(0, 100 - Math.abs(consumed.fat - targets.fat) / targets.fat * 100);

  return Math.round((calorieScore * 0.4 + proteinScore * 0.3 + carbsScore * 0.15 + fatScore * 0.15));
}
