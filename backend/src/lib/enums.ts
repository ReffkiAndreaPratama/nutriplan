export const GENDERS = ['MALE', 'FEMALE'] as const;
export type Gender = (typeof GENDERS)[number];

export const ACTIVITY_LEVELS = [
  'SEDENTARY',
  'LIGHT',
  'MODERATE',
  'ACTIVE',
  'VERY_ACTIVE',
] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const GOALS = [
  'LOSE_WEIGHT',
  'MAINTAIN_WEIGHT',
  'GAIN_WEIGHT',
  'BUILD_MUSCLE',
  'HEALTHY_EATING',
] as const;
export type Goal = (typeof GOALS)[number];

export const PREFERENCE_TYPES = ['LIKED', 'DISLIKED', 'NEUTRAL'] as const;
export type PreferenceType = (typeof PREFERENCE_TYPES)[number];

export const FOOD_CATEGORIES = [
  'PROTEIN',
  'CARB',
  'FAT',
  'VEGETABLE',
  'FRUIT',
  'DAIRY',
  'BEVERAGE',
  'SNACK',
  'CONDIMENT',
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const NUTRITION_GOAL_TYPES = [
  'CALORIE',
  'PROTEIN',
  'WEIGHT',
  'BUDGET',
  'MEAL_CONSISTENCY',
] as const;
export type NutritionGoalType = (typeof NUTRITION_GOAL_TYPES)[number];

export const NOTIFICATION_TYPES = [
  'MEAL_REMINDER',
  'BUDGET_WARNING',
  'WEEKLY_PLAN',
  'GOAL_REMINDER',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];