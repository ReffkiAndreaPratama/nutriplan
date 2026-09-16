import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function main() {
  // ── Idempotent cleanup ──────────────────────────────────────────────
  const demoUser = await prisma.user.findUnique({ where: { email: 'demo@nutriplan.id' } });
  if (demoUser) {
    await prisma.favoriteMeal.deleteMany({ where: { userId: demoUser.id } });
    await prisma.mealRating.deleteMany({ where: { userId: demoUser.id } });
    await prisma.notification.deleteMany({ where: { userId: demoUser.id } });
    await prisma.shoppingListItem.deleteMany({ where: { shoppingList: { userId: demoUser.id } } });
    await prisma.shoppingList.deleteMany({ where: { userId: demoUser.id } });
    await prisma.nutritionGoal.deleteMany({ where: { userId: demoUser.id } });
    await prisma.pantryItem.deleteMany({ where: { userId: demoUser.id } });
    await prisma.foodTracker.deleteMany({ where: { userId: demoUser.id } });
    await prisma.mealPlanItem.deleteMany({ where: { mealPlan: { userId: demoUser.id } } });
    await prisma.mealPlan.deleteMany({ where: { userId: demoUser.id } });
    await prisma.foodPreference.deleteMany({ where: { userId: demoUser.id } });
    await prisma.allergy.deleteMany({ where: { userId: demoUser.id } });
    await prisma.nutritionProfile.deleteMany({ where: { userId: demoUser.id } });
    await prisma.waterEntry.deleteMany({ where: { userId: demoUser.id } });
    await prisma.weightEntry.deleteMany({ where: { userId: demoUser.id } });
    await prisma.userBadge.deleteMany({ where: { userId: demoUser.id } });
    await prisma.challengeProgress.deleteMany({ where: { userId: demoUser.id } });
    await prisma.user.delete({ where: { id: demoUser.id } });
    console.log('Cleaned existing demo user and cascade');
  }

  await prisma.recipeIngredient.deleteMany();
  await prisma.mealPlanItem.deleteMany();
  await prisma.mealRating.deleteMany();
  await prisma.favoriteMeal.deleteMany();
  await prisma.foodTracker.deleteMany();
  await prisma.shoppingListItem.deleteMany();
  await prisma.pantryItem.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.food.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.weeklyChallenge.deleteMany();
  await prisma.challengeProgress.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.waterEntry.deleteMany();
  await prisma.weightEntry.deleteMany();
  console.log('Cleaned all foods and recipes');

  // ── Foods ───────────────────────────────────────────────────────────
  const foodData = [
    {
      name: 'Rice', category: 'CARB' as const, calories: 130, protein: 2.7, carbs: 28,
      fat: 0.3, fiber: 0.4, servingSize: '1 cup (150g)', estimatedPrice: 3000,
      ingredients: ['rice'], isLocal: true,
    },
    {
      name: 'Egg', category: 'PROTEIN' as const, calories: 78, protein: 6.3, carbs: 0.6,
      fat: 5.3, fiber: 0, servingSize: '1 medium', estimatedPrice: 2500,
      ingredients: ['egg'], isLocal: false,
    },
    {
      name: 'Chicken Breast', category: 'PROTEIN' as const, calories: 165, protein: 31, carbs: 0,
      fat: 3.6, fiber: 0, servingSize: '100g', estimatedPrice: 12000,
      ingredients: ['chicken breast'], isLocal: false,
    },
    {
      name: 'Tempe', category: 'PROTEIN' as const, calories: 193, protein: 20, carbs: 8,
      fat: 11, fiber: 3, servingSize: '100g', estimatedPrice: 4000,
      ingredients: ['tempe', 'soybean'], isLocal: true,
    },
    {
      name: 'Tofu', category: 'PROTEIN' as const, calories: 76, protein: 8, carbs: 3,
      fat: 4.8, fiber: 0.6, servingSize: '100g', estimatedPrice: 2500,
      ingredients: ['tofu', 'soybean'], isLocal: true,
    },
    {
      name: 'Banana', category: 'FRUIT' as const, calories: 89, protein: 1.1, carbs: 23,
      fat: 0.3, fiber: 2.6, servingSize: '1 medium (118g)', estimatedPrice: 2500,
      ingredients: ['banana'], isLocal: true,
    },
    {
      name: 'Oatmeal', category: 'CARB' as const, calories: 150, protein: 5, carbs: 27,
      fat: 3, fiber: 4, servingSize: '1/2 cup dry (40g)', estimatedPrice: 3500,
      ingredients: ['oats'], isLocal: false,
    },
    {
      name: 'Milk', category: 'DAIRY' as const, calories: 42, protein: 3.4, carbs: 5,
      fat: 1, fiber: 0, servingSize: '1 cup (240ml)', estimatedPrice: 4000,
      ingredients: ['milk'], isLocal: false,
    },
    {
      name: 'Vegetables Mix', category: 'VEGETABLE' as const, calories: 25, protein: 1.2, carbs: 5,
      fat: 0.1, fiber: 2, servingSize: '1 cup (100g)', estimatedPrice: 5000,
      ingredients: ['carrot', 'cabbage', 'spinach'], isLocal: true,
    },
    {
      name: 'Fish/Tuna', category: 'PROTEIN' as const, calories: 132, protein: 28, carbs: 0,
      fat: 1.3, fiber: 0, servingSize: '100g', estimatedPrice: 15000,
      ingredients: ['tuna', 'fish'], isLocal: false,
    },
    {
      name: 'Sweet Potato', category: 'CARB' as const, calories: 86, protein: 1.6, carbs: 20,
      fat: 0.1, fiber: 3, servingSize: '1 medium', estimatedPrice: 3000,
      ingredients: ['sweet potato'], isLocal: true,
    },
    {
      name: 'Avocado', category: 'FAT' as const, calories: 160, protein: 2, carbs: 8.5,
      fat: 14.7, fiber: 6.7, servingSize: '1/2 avocado', estimatedPrice: 8000,
      ingredients: ['avocado'], isLocal: true,
    },
    {
      name: 'Peanut Butter', category: 'FAT' as const, calories: 588, protein: 25, carbs: 20,
      fat: 50, fiber: 6, servingSize: '2 tbsp (32g)', estimatedPrice: 6000,
      ingredients: ['peanut'], isLocal: false,
    },
    {
      name: 'Tomato', category: 'VEGETABLE' as const, calories: 18, protein: 0.9, carbs: 3.9,
      fat: 0.2, fiber: 1.2, servingSize: '1 medium', estimatedPrice: 1000,
      ingredients: ['tomato'], isLocal: true,
    },
    {
      name: 'Potato', category: 'CARB' as const, calories: 77, protein: 2, carbs: 17,
      fat: 0.1, fiber: 2.2, servingSize: '1 medium', estimatedPrice: 2500,
      ingredients: ['potato'], isLocal: true,
    },
  ];

  const foods: Record<string, any> = {};
  for (const f of foodData) {
    const created = await prisma.food.create({
      data: { ...f, ingredients: JSON.stringify(f.ingredients) },
    });
    foods[created.name] = created;
  }
  console.log(`Created ${foodData.length} foods`);

  // ── Recipes ─────────────────────────────────────────────────────────
  const recipeSeeds = [
    {
      name: 'Chicken Rice Bowl',
      cookingTime: 25,
      difficulty: 'EASY' as const,
      servings: 1,
      estimatedPrice: 15000,
      instructions: [
        'Cook rice in rice cooker until fluffy.',
        'Season chicken breast with salt, pepper, and garlic then pan-fry until golden and cooked through.',
        'Steam or stir-fry vegetables mix until tender-crisp.',
        'Slice chicken, assemble bowl with rice, chicken, and vegetables. Serve hot.',
      ],
      ingredients: [
        { foodName: 'Chicken Breast', amount: 1.5, unit: 'serving' },
        { foodName: 'Rice', amount: 1, unit: 'cup' },
        { foodName: 'Vegetables Mix', amount: 1, unit: 'serving' },
      ],
    },
    {
      name: 'Tempe Egg Rice',
      cookingTime: 15,
      difficulty: 'EASY' as const,
      servings: 1,
      estimatedPrice: 12000,
      instructions: [
        'Cook rice in rice cooker.',
        'Slice tempe thinly and pan-fry until golden brown.',
        'Fry or scramble eggs in a separate pan.',
        'Plate rice with tempe and eggs on top. Serve with soy sauce if desired.',
      ],
      ingredients: [
        { foodName: 'Tempe', amount: 1, unit: 'serving' },
        { foodName: 'Egg', amount: 2, unit: 'pcs' },
        { foodName: 'Rice', amount: 1, unit: 'cup' },
      ],
    },
    {
      name: 'Banana Oatmeal',
      cookingTime: 10,
      difficulty: 'EASY' as const,
      servings: 1,
      estimatedPrice: 8000,
      instructions: [
        'Heat milk in a pot over medium heat until warm.',
        'Add oatmeal and stir continuously for 3-4 minutes until creamy.',
        'Slice banana and place on top of oatmeal.',
        'Serve warm as a wholesome breakfast.',
      ],
      ingredients: [
        { foodName: 'Oatmeal', amount: 1, unit: 'serving' },
        { foodName: 'Banana', amount: 1, unit: 'pcs' },
        { foodName: 'Milk', amount: 0.8, unit: 'cup' },
      ],
    },
    {
      name: 'Tofu Vegetable Bowl',
      cookingTime: 20,
      difficulty: 'EASY' as const,
      servings: 1,
      estimatedPrice: 13000,
      instructions: [
        'Cook rice in rice cooker.',
        'Cut tofu into cubes and pan-fry until lightly golden.',
        'Stir-fry vegetables mix with a splash of soy sauce.',
        'Assemble bowl with rice, tofu, and vegetables. Serve.',
      ],
      ingredients: [
        { foodName: 'Tofu', amount: 1.5, unit: 'serving' },
        { foodName: 'Vegetables Mix', amount: 1, unit: 'serving' },
        { foodName: 'Rice', amount: 1, unit: 'cup' },
      ],
    },
    {
      name: 'Egg Fried Rice',
      cookingTime: 15,
      difficulty: 'EASY' as const,
      servings: 1,
      estimatedPrice: 10000,
      instructions: [
        'Heat oil in a pan, scramble eggs and set aside.',
        'Add rice to the pan and stir-fry on high heat.',
        'Dice tomato and add to pan, stir until softened.',
        'Add eggs back, season with salt and pepper. Toss well and serve.',
      ],
      ingredients: [
        { foodName: 'Egg', amount: 2, unit: 'pcs' },
        { foodName: 'Rice', amount: 1, unit: 'cup' },
        { foodName: 'Tomato', amount: 1, unit: 'pcs' },
      ],
    },
  ];

  const recipes: Record<string, any> = {};
  for (const r of recipeSeeds) {
    const { ingredients: ingList, instructions, ...recipeFields } = r;
    const recipe = await prisma.recipe.create({
      data: { ...recipeFields, instructions: JSON.stringify(instructions) },
    });
    for (const ing of ingList) {
      await prisma.recipeIngredient.create({
        data: {
          recipeId: recipe.id,
          foodId: foods[ing.foodName].id,
          amount: ing.amount,
          unit: ing.unit,
        },
      });
    }
    recipes[recipe.name] = recipe;
  }
  console.log(`Created ${recipeSeeds.length} recipes`);

  // ── Demo User ───────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('demo123', 10);
  const user = await prisma.user.create({
    data: {
      email: 'demo@nutriplan.id',
      password: passwordHash,
      name: 'Demo User',
    },
  });
  console.log(`Created demo user: ${user.email}`);

  // ── Nutrition Profile ───────────────────────────────────────────────
  // BMR (Mifflin-St Jeor for male): 10*65 + 6.25*170 - 5*24 + 5 = 1692.5
  // TDEE (MODERATE ~1.55): 1692.5 * 1.55 = 2623.4
  // HEALTHY_EATING: target = TDEE
  const dailyCalorieTarget = 2623;
  const dailyProteinTarget = Math.round(65 * 1.2); // 78g
  const dailyCarbTarget = Math.round((dailyCalorieTarget * 0.5) / 4); // 328g
  const dailyFatTarget = Math.round((dailyCalorieTarget * 0.25) / 9); // 73g

  const profile = await prisma.nutritionProfile.create({
    data: {
      userId: user.id,
      name: 'Demo Profile',
      age: 24,
      gender: 'MALE',
      height: 170,
      weight: 65,
      activityLevel: 'MODERATE',
      goal: 'HEALTHY_EATING',
      dailyCalorieTarget,
      dailyProteinTarget,
      dailyCarbTarget,
      dailyFatTarget,
      dailyBudget: 50000,
      mealsPerDay: 4,
      cookingTime: 30,
      cookingEquipment: JSON.stringify(['stove', 'pan', 'rice cooker']),
    },
  });
  console.log('Created nutrition profile');

  // ── Food Preferences ────────────────────────────────────────────────
  await prisma.foodPreference.createMany({
    data: [
      { userId: user.id, foodName: 'chicken', type: 'LIKED' },
      { userId: user.id, foodName: 'egg', type: 'LIKED' },
      { userId: user.id, foodName: 'tempe', type: 'LIKED' },
      { userId: user.id, foodName: 'durian', type: 'DISLIKED' },
      { userId: user.id, foodName: 'bitter melon', type: 'DISLIKED' },
    ],
  });
  console.log('Created food preferences');

  // ── Allergies ───────────────────────────────────────────────────────
  await prisma.allergy.createMany({
    data: [
      { userId: user.id, allergen: 'peanut' },
      { userId: user.id, allergen: 'seafood shell' },
    ],
  });
  console.log('Created allergies');

  // ── Food Tracker (today + 6 previous days) ──────────────────────────
  const trackerEntries = [
    // Day 0 (today)
    { daysAgo: 0, mealType: 'BREAKFAST', foodName: 'Oatmeal', portion: 1, price: 3500 },
    { daysAgo: 0, mealType: 'LUNCH', recipeName: 'Chicken Rice Bowl', portion: 1, price: 15000 },
    { daysAgo: 0, mealType: 'DINNER', foodName: 'Tempe', portion: 2, price: 8000 },
    // Day 1
    { daysAgo: 1, mealType: 'BREAKFAST', foodName: 'Banana', portion: 2, price: 5000 },
    { daysAgo: 1, mealType: 'LUNCH', recipeName: 'Egg Fried Rice', portion: 1, price: 10000 },
    // Day 2
    { daysAgo: 2, mealType: 'BREAKFAST', foodName: 'Egg', portion: 2, price: 5000 },
    { daysAgo: 2, mealType: 'LUNCH', recipeName: 'Chicken Rice Bowl', portion: 1, price: 15000 },
    { daysAgo: 2, mealType: 'DINNER', foodName: 'Tofu', portion: 2, price: 5000 },
    // Day 3
    { daysAgo: 3, mealType: 'LUNCH', recipeName: 'Tempe Egg Rice', portion: 1, price: 12000 },
    { daysAgo: 3, mealType: 'SNACK', foodName: 'Banana', portion: 1, price: 2500 },
    // Day 4
    { daysAgo: 4, mealType: 'BREAKFAST', recipeName: 'Banana Oatmeal', portion: 1, price: 8000 },
    { daysAgo: 4, mealType: 'LUNCH', foodName: 'Rice', portion: 2, price: 6000 },
    { daysAgo: 4, mealType: 'DINNER', foodName: 'Fish/Tuna', portion: 1, price: 15000 },
    // Day 5
    { daysAgo: 5, mealType: 'BREAKFAST', foodName: 'Egg', portion: 2, price: 5000 },
    { daysAgo: 5, mealType: 'LUNCH', recipeName: 'Tofu Vegetable Bowl', portion: 1, price: 13000 },
    // Day 6
    { daysAgo: 6, mealType: 'LUNCH', recipeName: 'Chicken Rice Bowl', portion: 1, price: 15000 },
    { daysAgo: 6, mealType: 'DINNER', foodName: 'Sweet Potato', portion: 2, price: 6000 },
  ];

  for (const entry of trackerEntries) {
    const data: any = {
      userId: user.id,
      date: daysAgo(entry.daysAgo),
      mealType: entry.mealType,
      portion: entry.portion,
      price: entry.price,
    };
    if (entry.foodName) {
      data.foodId = foods[entry.foodName].id;
    } else if (entry.recipeName) {
      data.recipeId = recipes[entry.recipeName].id;
    }
    await prisma.foodTracker.create({ data });
  }
  console.log(`Created ${trackerEntries.length} food tracker entries`);

  // ── Meal Plans ──────────────────────────────────────────────────────
  const today = daysAgo(0);
  const tomorrow = daysAgo(-1);

  const todayPlan = await prisma.mealPlan.create({
    data: { userId: user.id, date: today, mealType: 'LUNCH' },
  });
  await prisma.mealPlanItem.createMany({
    data: [
      { mealPlanId: todayPlan.id, foodId: foods['Rice'].id, portion: 1 },
      { mealPlanId: todayPlan.id, recipeId: recipes['Chicken Rice Bowl'].id, portion: 1 },
    ],
  });

  const tomorrowPlan = await prisma.mealPlan.create({
    data: { userId: user.id, date: tomorrow, mealType: 'LUNCH' },
  });
  await prisma.mealPlanItem.createMany({
    data: [
      { mealPlanId: tomorrowPlan.id, recipeId: recipes['Tempe Egg Rice'].id, portion: 1 },
      { mealPlanId: tomorrowPlan.id, foodId: foods['Banana'].id, portion: 1 },
    ],
  });

  const tomorrowDinner = await prisma.mealPlan.create({
    data: { userId: user.id, date: tomorrow, mealType: 'DINNER' },
  });
  await prisma.mealPlanItem.createMany({
    data: [
      { mealPlanId: tomorrowDinner.id, recipeId: recipes['Egg Fried Rice'].id, portion: 1 },
    ],
  });
  console.log('Created 3 meal plans with items');

  // ── Pantry Items ────────────────────────────────────────────────────
  await prisma.pantryItem.createMany({
    data: [
      { userId: user.id, foodId: foods['Rice'].id, quantity: 1000, unit: 'g' },
      { userId: user.id, foodId: foods['Egg'].id, quantity: 12, unit: 'pcs' },
      { userId: user.id, foodId: foods['Chicken Breast'].id, quantity: 500, unit: 'g' },
      { userId: user.id, foodId: foods['Tempe'].id, quantity: 200, unit: 'g' },
      { userId: user.id, foodId: foods['Banana'].id, quantity: 6, unit: 'pcs' },
      { userId: user.id, foodId: foods['Vegetables Mix'].id, quantity: 500, unit: 'g' },
    ],
  });
  console.log('Created 6 pantry items');

  // ── Nutrition Goals ─────────────────────────────────────────────────
  const startDate = daysAgo(0);
  const endDate = daysAgo(-29);
  await prisma.nutritionGoal.createMany({
    data: [
      {
        userId: user.id,
        type: 'CALORIE',
        targetValue: 2600,
        currentValue: 1850,
        unit: 'kcal',
        startDate,
        endDate,
      },
      {
        userId: user.id,
        type: 'PROTEIN',
        targetValue: 80,
        currentValue: 62,
        unit: 'g',
        startDate,
        endDate,
      },
      {
        userId: user.id,
        type: 'BUDGET',
        targetValue: 50000,
        currentValue: 38500,
        unit: 'rupiah/day',
        startDate,
        endDate,
      },
      {
        userId: user.id,
        type: 'MEAL_CONSISTENCY',
        targetValue: 100,
        currentValue: 85,
        unit: 'percent',
        startDate,
        endDate,
      },
    ],
  });
  console.log('Created 4 nutrition goals');

  // ── Notifications ───────────────────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        type: 'BUDGET_WARNING',
        title: 'Budget Warning',
        message: 'You have spent 77% of your daily budget. Consider cheaper meal options for dinner.',
      },
      {
        userId: user.id,
        type: 'MEAL_REMINDER',
        title: 'Lunch Reminder',
        message: "It's 12:00 PM — time to prepare your lunch! Check today's meal plan.",
      },
    ],
  });
  console.log('Created 2 notifications');

  // ── Shopping List (from tomorrow's meal plan) ───────────────────────
  const shoppingList = await prisma.shoppingList.create({
    data: {
      userId: user.id,
      name: 'Tomorrow Shopping',
    },
  });

  const tomorrowItems = [
    { foodName: 'Tempe', quantity: 100, unit: 'g' },
    { foodName: 'Egg', quantity: 2, unit: 'pcs' },
    { foodName: 'Rice', quantity: 1, unit: 'cup' },
    { foodName: 'Banana', quantity: 1, unit: 'pcs' },
    { foodName: 'Tomato', quantity: 1, unit: 'pcs' },
  ];

  await prisma.shoppingListItem.createMany({
    data: tomorrowItems.map((item) => ({
      shoppingListId: shoppingList.id,
      foodId: foods[item.foodName].id,
      quantity: item.quantity,
      unit: item.unit,
    })),
  });
  console.log(`Created shopping list with ${tomorrowItems.length} items`);

  // ── Badges ─────────────────────────────────────────────────────────
  await prisma.badge.createMany({
    data: [
      { code: 'FIRST_MEAL', name: 'First Bite', description: 'Log your first meal in the tracker', icon: '🍽️', color: 'emerald', xpReward: 20 },
      { code: 'TRACK_10', name: 'Ten Tracker', description: 'Log 10 meals in the tracker', icon: '📋', color: 'sky', xpReward: 40 },
      { code: 'TRACK_30', name: 'Tracking Machine', description: 'Log 30 meals in the tracker', icon: '🤖', color: 'violet', xpReward: 80 },
      { code: 'STREAK_3', name: 'On a Roll', description: 'Reach a 3-day streak', icon: '🔥', color: 'orange', xpReward: 30 },
      { code: 'STREAK_7', name: 'Week Warrior', description: 'Reach a 7-day streak', icon: '⚡', color: 'amber', xpReward: 60 },
      { code: 'BUDGET_HERO', name: 'Budget Hero', description: 'Stay under budget 4 days', icon: '💰', color: 'green', xpReward: 50 },
      { code: 'WATER_DAY', name: 'Hydrated', description: 'Hit your daily water target once', icon: '💧', color: 'blue', xpReward: 30 },
      { code: 'LOCAL_FOODIE', name: 'Local Foodie', description: 'Eat 5 local foods', icon: '🌱', color: 'lime', xpReward: 40 },
      { code: 'CHALLENGE_1', name: 'Challenge Ace', description: 'Complete a weekly challenge', icon: '🏆', color: 'purple', xpReward: 60 },
      { code: 'PROFILE_PRO', name: 'Profile Pro', description: 'Complete your nutrition profile', icon: '🧬', color: 'teal', xpReward: 30 },
    ],
  });
  const badges = await prisma.badge.findMany();

  // ── Weekly Challenges ──────────────────────────────────────────────
  await prisma.weeklyChallenge.createMany({
    data: [
      { code: 'CHALL_TRACK', title: 'Track 10 Meals', description: 'Log at least 10 meals this week', metric: 'MEALS_TRACKED', targetValue: 10, xpReward: 50, icon: '🍴', color: 'emerald' },
      { code: 'CHALL_BUDGET', title: 'Thrifty Week', description: 'Stay within your daily budget for 5 days', metric: 'BUDGET_UNDER', targetValue: 5, xpReward: 60, icon: '💰', color: 'green' },
      { code: 'CHALL_WATER', title: 'Stay Hydrated', description: 'Hit your water target for 6 days', metric: 'WATER_GOAL', targetValue: 6, xpReward: 50, icon: '💧', color: 'blue' },
      { code: 'CHALL_LOCAL', title: 'Go Local', description: 'Eat 8 meals made of local ingredients', metric: 'LOCAL_FOODS', targetValue: 8, xpReward: 60, icon: '🌾', color: 'amber' },
    ],
  });
  const challengeByCode = new Map((await prisma.weeklyChallenge.findMany()).map((c) => [c.code, c]));

  // ── Water entries (past 5 days) ────────────────────────────────────
  const waterSeeds = [
    { daysAgo: 0, amountMl: 2000 },
    { daysAgo: 1, amountMl: 2750 },
    { daysAgo: 2, amountMl: 2500 },
    { daysAgo: 3, amountMl: 1500 },
    { daysAgo: 4, amountMl: 1200 },
  ];
  for (const w of waterSeeds) {
    await prisma.waterEntry.create({
      data: { userId: user.id, date: daysAgo(w.daysAgo), amountMl: w.amountMl },
    });
  }
  console.log(`Created ${waterSeeds.length} water entries`);

  // ── Weight entries (trending down over ~1 month) ───────────────────
  const weightSeeds = [
    { daysAgo: 28, weightKg: 67.4 },
    { daysAgo: 21, weightKg: 66.9 },
    { daysAgo: 14, weightKg: 66.2 },
    { daysAgo: 7, weightKg: 65.7 },
    { daysAgo: 0, weightKg: 65.0 },
  ];
  for (const w of weightSeeds) {
    await prisma.weightEntry.create({
      data: { userId: user.id, date: daysAgo(w.daysAgo), weightKg: w.weightKg },
    });
  }
  console.log(`Created ${weightSeeds.length} weight entries`);

  // ── Gamification: xp, streaks, earned badges, challenge progress ──
  const badgeByCode = new Map(badges.map((b) => [b.code, b]));
  const earnedBadgeCodes = ['FIRST_MEAL', 'TRACK_10', 'STREAK_3', 'WATER_DAY', 'LOCAL_FOODIE', 'PROFILE_PRO', 'BUDGET_HERO'];
  for (const code of earnedBadgeCodes) {
    const badge = badgeByCode.get(code);
    if (badge) {
      await prisma.userBadge.create({ data: { userId: user.id, badgeId: badge.id } });
    }
  }

  const monday = daysAgo(0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const trackChallenge = challengeByCode.get('CHALL_TRACK');
  if (trackChallenge) {
    await prisma.challengeProgress.create({
      data: { userId: user.id, challengeId: trackChallenge.id, weekStart: monday, progress: 6, completed: false },
    });
  }

  const yesterday = daysAgo(1);
  yesterday.setHours(0, 0, 0, 0);
  await prisma.user.update({
    where: { id: user.id },
    data: { xp: 485, level: 4, currentStreak: 2, bestStreak: 6, lastActiveDate: yesterday },
  });
  console.log('Created gamification data (xp, badges, challenges)');

  // ── Summary ─────────────────────────────────────────────────────────
  const counts = {
    users: await prisma.user.count(),
    foods: await prisma.food.count(),
    recipes: await prisma.recipe.count(),
    foodTrackers: await prisma.foodTracker.count(),
    mealPlans: await prisma.mealPlan.count(),
    mealPlanItems: await prisma.mealPlanItem.count(),
    pantryItems: await prisma.pantryItem.count(),
    nutritionGoals: await prisma.nutritionGoal.count(),
    notifications: await prisma.notification.count(),
    shoppingLists: await prisma.shoppingList.count(),
    shoppingListItems: await prisma.shoppingListItem.count(),
    waterEntries: await prisma.waterEntry.count(),
    weightEntries: await prisma.weightEntry.count(),
    badges: await prisma.badge.count(),
    weeklyChallenges: await prisma.weeklyChallenge.count(),
    userBadges: await prisma.userBadge.count(),
    challengeProgress: await prisma.challengeProgress.count(),
  };
  console.log('\nSeed complete — counts:', counts);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
