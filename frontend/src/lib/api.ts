const API = '/api';
const TOKEN_KEY = 'nutriplan_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API}${path}`, { ...options, headers });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `Request failed with status ${res.status}`);
  }

  return res.json();
}

// Auth
export const login = (email: string, password: string) =>
  api<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const register = (name: string, email: string, password: string) =>
  api<{ token: string; user: User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });

export const me = () => api<User>('/auth/me');

// Profile
export const getProfile = () => api<ProfileWithExtras>('/profile');

export const createProfile = (data: ProfileInput) =>
  api<{ profile: NutritionProfile }>('/profile', { method: 'POST', body: JSON.stringify(data) });

export const updateProfile = (data: ProfileInput) =>
  api<{ profile: NutritionProfile }>('/profile', { method: 'PUT', body: JSON.stringify(data) });

export const addPreference = (foodName: string, type: PreferenceType) =>
  api<{ preference: FoodPreference }>('/profile/preferences', {
    method: 'POST',
    body: JSON.stringify({ foodName, type }),
  });

export const deletePreference = (id: string) => api(`/profile/preferences/${id}`, { method: 'DELETE' });

export const addAllergy = (allergen: string) =>
  api<{ allergy: Allergy }>('/profile/allergies', { method: 'POST', body: JSON.stringify({ allergen }) });

export const deleteAllergy = (id: string) => api(`/profile/allergies/${id}`, { method: 'DELETE' });

// Foods
export const getFoods = async (params?: Record<string, string>) => {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  const res = await api<{ foods: Food[] }>(`/foods${query}`);
  return res.foods;
};

export const getFood = async (id: string) => {
  const res = await api<{ food: Food }>(`/foods/${id}`);
  return res.food;
};

export const createFood = async (data: Partial<Food>) => {
  const res = await api<{ food: Food }>('/foods', { method: 'POST', body: JSON.stringify(data) });
  return res.food;
};

export const updateFood = async (id: string, data: Partial<Food>) => {
  const res = await api<{ food: Food }>(`/foods/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  return res.food;
};

export const deleteFood = (id: string) => api(`/foods/${id}`, { method: 'DELETE' });

// Recipes
export const getRecipes = () => api<Recipe[]>('/recipes');

export const getRecipe = (id: string) => api<Recipe>(`/recipes/${id}`);

export const createRecipe = (data: Partial<Recipe>) =>
  api<Recipe>('/recipes', { method: 'POST', body: JSON.stringify(data) });

export const updateRecipe = (id: string, data: Partial<Recipe>) =>
  api<Recipe>(`/recipes/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteRecipe = (id: string) => api(`/recipes/${id}`, { method: 'DELETE' });

// Recommendations
export const getRecommendations = () => api<FoodRanking[]>('/recommendations');

export const mealsYouCanMakeFromRecommendations = () =>
  api<PantryMeals>('/recommendations/meals-you-can-make');

// Meals
export const getMealPlans = (date?: string) => {
  const query = date ? `?date=${date}` : '';
  return api<Record<MealType, MealPlan[]>>(`/meals${query}`);
};

export const createMealPlan = (data: {
  date: string;
  mealType: MealType;
  items: { foodId?: string; recipeId?: string; portion: number }[];
}) => api<MealPlan>('/meals', { method: 'POST', body: JSON.stringify(data) });

export const updateMealPlan = (id: string, data: { mealType?: MealType; date?: string; items?: { foodId?: string; recipeId?: string; portion: number }[] }) =>
  api<MealPlan>(`/meals/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteMealPlan = (id: string) => api(`/meals/${id}`, { method: 'DELETE' });

export const addMealItem = (planId: string, data: { foodId?: string; recipeId?: string; portion: number }) =>
  api<MealPlanItem>(`/meals/${planId}/items`, { method: 'POST', body: JSON.stringify(data) });

export const deleteMealItem = (itemId: string) => api(`/meals/items/${itemId}`, { method: 'DELETE' });

export const generateShoppingList = (startDate: string, endDate: string) =>
  api<ShoppingList>('/meals/shopping-list', {
    method: 'POST',
    body: JSON.stringify({ startDate, endDate }),
  });

// Tracker
export const getTracker = (date?: string) => {
  const query = date ? `?date=${date}` : '';
  return api<TrackerEntry[]>(`/tracker${query}`);
};

export const getSummary = (date: string) => api<TrackerSummary>(`/tracker/summary/${date}`);

export const logMeal = (data: {
  date: string;
  mealType: MealType;
  foodId?: string;
  recipeId?: string;
  portion: number;
  price?: number;
  notes?: string;
}) => api<TrackerEntry>('/tracker', { method: 'POST', body: JSON.stringify(data) });

export const updateTracker = (id: string, data: Partial<TrackerEntry>) =>
  api<TrackerEntry>(`/tracker/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteTracker = (id: string) => api(`/tracker/${id}`, { method: 'DELETE' });

// Pantry
export const getPantry = () => api<PantryItem[]>('/pantry');

export const addPantry = (data: { foodId: string; quantity: number; unit: string }) =>
  api<PantryItem>('/pantry', { method: 'POST', body: JSON.stringify(data) });

export const updatePantry = (id: string, data: Partial<PantryItem>) =>
  api<PantryItem>(`/pantry/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deletePantry = (id: string) => api(`/pantry/${id}`, { method: 'DELETE' });

export const mealsYouCanMake = () => api<PantryMeals>('/pantry/meals-you-can-make');

// Shopping
export const getShoppingLists = () => api<ShoppingList[]>('/shopping');

export const createShoppingList = (data: { name: string; items?: { foodId: string; quantity: number; unit: string }[] }) =>
  api<ShoppingList>('/shopping', { method: 'POST', body: JSON.stringify(data) });

export const toggleShoppingItem = (id: string) =>
  api<ShoppingListItem>(`/shopping/item/${id}`, { method: 'PUT' });

export const deleteShoppingList = (id: string) => api(`/shopping/${id}`, { method: 'DELETE' });

export const generateWeeklyShoppingList = (id: string) =>
  api<ShoppingList>(`/shopping/${id}/generate`, { method: 'POST' });

// Stats
export const getStats = (range: string) => api<StatSummary>(`/statistics?range=${range}`);

// Goals
export const getGoals = () => api<GoalWithProgress[]>('/goals');

export const createGoal = (data: { type: GoalType; targetValue: number; unit: string; endDate: string }) =>
  api<NutritionGoal>('/goals', { method: 'POST', body: JSON.stringify(data) });

export const updateGoal = (id: string, data: { currentValue?: number; targetValue?: number }) =>
  api<NutritionGoal>(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteGoal = (id: string) => api(`/goals/${id}`, { method: 'DELETE' });

// Notifications
export const getNotifications = () => api<Notification[]>('/notifications');

export const markRead = (id: string) => api<Notification>(`/notifications/${id}/read`, { method: 'PUT' });

export const markAllRead = () => api('/notifications/read-all', { method: 'PUT' });

export const checkNotifications = () => api<Notification[]>('/notifications/check', { method: 'POST' });

export const deleteNotification = (id: string) => api(`/notifications/${id}`, { method: 'DELETE' });

// Insights
export const getInsights = () => api<Insight[]>('/insights');

// Favorites
export const getFavorites = () => api<FavoritesResponse>('/favorites');

export const addFavorite = (foodId: string) =>
  api<FavoriteMeal>('/favorites', { method: 'POST', body: JSON.stringify({ foodId }) });

export const removeFavorite = (id: string) => api(`/favorites/${id}`, { method: 'DELETE' });

// Gamification
export const getGamification = () => api<Gamification>('/gamification');

// Water
export const getWater = (date: string) => api<WaterData>(`/water?date=${date}`);

export const addWater = (date: string, amountMl: number) =>
  api<{ entry: WaterEntry; consumedMl: number; targetMl: number; servings: number; targetReached: boolean; xpAwarded: number }>('/water', {
    method: 'POST',
    body: JSON.stringify({ date, amountMl }),
  });

export const deleteWater = (id: string) => api(`/water/${id}`, { method: 'DELETE' });

// Weight
export const getWeight = () => api<WeightData>('/weight');

export const addWeight = (date: string, weightKg: number) =>
  api<{ entry: WeightEntry }>('/weight', { method: 'POST', body: JSON.stringify({ date, weightKg }) });

export const deleteWeight = (id: string) => api(`/weight/${id}`, { method: 'DELETE' });

// Challenges
export const getChallenges = () => api<ChallengesData>('/challenges');

// Auth deps keep tree-shakeable
export type { User, NutritionProfile, Food, Recipe, MealPlan, MealPlanItem, TrackerEntry, PantryItem, NutritionGoal, ShoppingList, ShoppingListItem, Notification, FoodRanking, StatSummary, FavoriteMeal, Insight, Gamification, WaterData, WaterEntry, WeightData, WeightEntry, ChallengesData } from './types';

import type {
  User,
  NutritionProfile,
  Food,
  Recipe,
  MealPlan,
  MealPlanItem,
  TrackerEntry,
  PantryItem,
  NutritionGoal,
  ShoppingList,
  ShoppingListItem,
  Notification,
  FoodRanking,
  StatSummary,
  FavoriteMeal,
  Insight,
  Gamification,
  WaterData,
  WaterEntry,
  WeightData,
  WeightEntry,
  ChallengesData,
  MealType,
  PreferenceType,
  GoalType,
} from './types';
import type { ProfileWithExtras, ProfileInput, FoodPreference, Allergy, TrackerSummary, PantryMeals, GoalWithProgress, FavoritesResponse } from './types';