export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
export type Goal =
  | 'LOSE_WEIGHT'
  | 'GAIN_WEIGHT'
  | 'MAINTAIN_WEIGHT'
  | 'BUILD_MUSCLE'
  | 'HEALTHY_EATING';
export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE' | 'VERY_ACTIVE';
export type Gender = 'MALE' | 'FEMALE';
export type PreferenceType = 'LIKED' | 'DISLIKED' | 'NEUTRAL';
export type FoodCategory =
  | 'PROTEIN'
  | 'CARB'
  | 'FAT'
  | 'VEGETABLE'
  | 'FRUIT'
  | 'DAIRY'
  | 'BEVERAGE'
  | 'SNACK'
  | 'CONDIMENT';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type NotificationType = 'MEAL_REMINDER' | 'BUDGET_WARNING' | 'WEEKLY_PLAN' | 'GOAL_REMINDER';
export type GoalType = 'CALORIE' | 'PROTEIN' | 'WEIGHT' | 'BUDGET' | 'MEAL_CONSISTENCY';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface NutritionProfile {
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  dailyCalorieTarget: number;
  dailyProteinTarget: number;
  dailyCarbTarget: number;
  dailyFatTarget: number;
  dailyBudget: number;
  mealsPerDay: number;
  cookingTime: number;
  cookingEquipment: string[];
}

export interface Food {
  id: string;
  name: string;
  category: FoodCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  servingSize: string;
  estimatedPrice: number;
  ingredients: string[];
  imageUrl?: string;
  isLocal: boolean;
}

export interface RecipeIngredient {
  id: string;
  amount: number;
  unit: string;
  food: Food;
}

export interface Recipe {
  id: string;
  name: string;
  instructions: string[];
  cookingTime: number;
  difficulty: Difficulty;
  servings: number;
  estimatedPrice: number;
  ingredients: RecipeIngredient[];
  nutritionPerServing?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  imageUrl?: string;
}

export interface MealPlanItem {
  id: string;
  portion: number;
  foodId?: string;
  recipeId?: string;
  food?: Food;
  recipe?: Recipe;
}

export interface MealPlan {
  id: string;
  mealType: MealType;
  date: string;
  items: MealPlanItem[];
}

export interface TrackerEntry {
  id: string;
  mealType: MealType;
  date: string;
  portion: number;
  price: number;
  notes?: string;
  foodId?: string;
  recipeId?: string;
  food?: Food;
  recipe?: Recipe;
}

export interface PantryItem {
  id: string;
  quantity: number;
  unit: string;
  food: Food;
}

export interface NutritionGoal {
  id: string;
  type: GoalType;
  targetValue: number;
  currentValue: number;
  unit: string;
  startDate: string;
  endDate: string;
  isCompleted: boolean;
}

export interface ShoppingListItem {
  id: string;
  quantity: number;
  unit: string;
  isBought: boolean;
  food: Food;
}

export interface ShoppingList {
  id: string;
  name: string;
  isCompleted: boolean;
  items: ShoppingListItem[];
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface FoodRanking {
  foodId: string;
  name: string;
  matchScore: number;
  reasons: string[];
}

export interface StatSummary {
  averageCalories: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  avgSpending: number;
  goalAdherence: number;
  dailyData: {
    date: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    spending: number;
  }[];
  macroDistribution: {
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface FavoriteMeal {
  id: string;
  food: Food;
}

export interface Insight {
  type: 'positive' | 'warning' | 'info';
  title: string;
  message: string;
}

export interface FoodPreference {
  id: string;
  foodName: string;
  type: PreferenceType;
}

export interface Allergy {
  id: string;
  allergen: string;
}

export interface ProfileWithExtras {
  profile: NutritionProfile | null;
  preferences: FoodPreference[];
  allergies: Allergy[];
}

export interface ProfileInput {
  name: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  mealsPerDay: number;
  dailyBudget: number;
  cookingTime: number;
  cookingEquipment: string[];
  preferences: { foodName: string; type: PreferenceType }[];
  allergies: { allergen: string }[];
}

export interface TrackerSummary {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  price: number;
}

export interface PantryMeals {
  recipes: Recipe[];
  foods: Food[];
}

export interface GoalWithProgress extends NutritionGoal {
  progress: number;
  status: 'on_track' | 'achieved' | 'behind' | 'expired';
}

export interface FavoritesResponse {
  favorites: FavoriteMeal[];
  recentlyEaten: Food[];
  recentlyRecommended: Food[];
}

export interface BadgeWithState {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  xpReward: number;
  progress: number;
  target: number;
  earned: boolean;
  earnedAt: string | null;
}

export interface Gamification {
  xp: number;
  level: number;
  levelProgress: number;
  xpToNext: number;
  streak: number;
  bestStreak: number;
  badges: BadgeWithState[];
}

export interface WaterEntry {
  id: string;
  date: string;
  amountMl: number;
}

export interface WaterData {
  date: string;
  entries: WaterEntry[];
  consumedMl: number;
  targetMl: number;
  servings: number;
  weekly: { date: string; consumedMl: number }[];
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
}

export interface WeightData {
  entries: WeightEntry[];
  latestWeightKg: number;
  startWeightKg: number;
  deltaKg: number;
}

export interface WeeklyChallenge {
  id: string;
  code: string;
  title: string;
  description: string;
  metric: string;
  targetValue: number;
  xpReward: number;
  icon: string;
  color: string;
  progress: number;
  completed: boolean;
  completedAt: string | null;
}

export interface ChallengesData {
  weekStart: string;
  weekEnd: string;
  challenges: WeeklyChallenge[];
}