"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRecommendations = generateRecommendations;
exports.generateWeeklyPlan = generateWeeklyPlan;
exports.calculateMatchScore = calculateMatchScore;
const db_1 = require("../db");
async function generateRecommendations(userId) {
    const user = await db_1.prisma.user.findUnique({
        where: { id: userId },
        include: {
            profile: true,
            foodPreferences: true,
            allergies: true,
            pantryItems: true,
        },
    });
    if (!user?.profile)
        throw new Error('User profile not found');
    const profile = user.profile;
    const preferences = user.foodPreferences;
    const allergies = user.allergies.map((a) => a.allergen.toLowerCase());
    const todayTrackers = await db_1.prisma.foodTracker.findMany({
        where: { userId, date: new Date() },
        include: { food: true },
    });
    const consumedCalories = todayTrackers.reduce((sum, t) => {
        if (t.food)
            return sum + t.food.calories * t.portion;
        return sum;
    }, 0);
    const consumedProtein = todayTrackers.reduce((sum, t) => {
        if (t.food)
            return sum + t.food.protein * t.portion;
        return sum;
    }, 0);
    const remainingBudget = profile.dailyBudget - todayTrackers.reduce((sum, t) => sum + t.price, 0);
    const userProfile = {
        weight: profile.weight,
        goal: profile.goal,
        dailyCalorieTarget: profile.dailyCalorieTarget,
        dailyProteinTarget: profile.dailyProteinTarget,
        dailyBudget: remainingBudget,
        cookingTime: profile.cookingTime,
        mealsPerDay: profile.mealsPerDay,
    };
    const foods = await db_1.prisma.food.findMany();
    const results = [];
    for (const food of foods) {
        const result = calculateMatchScore(food, userProfile, preferences, allergies);
        if (result !== null) {
            results.push({
                foodId: food.id,
                name: food.name,
                matchScore: result.matchScore,
                reasons: result.reasons,
            });
        }
    }
    return results.sort((a, b) => b.matchScore - a.matchScore);
}
async function generateWeeklyPlan(userId) {
    const recommendations = await generateRecommendations(userId);
    const user = await db_1.prisma.user.findUnique({
        where: { id: userId },
        include: { profile: true },
    });
    if (!user?.profile)
        throw new Error('User profile not found');
    const mealsPerDay = user.profile.mealsPerDay;
    const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    const mealTypes = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'].slice(0, mealsPerDay);
    const plan = [];
    const topFoods = recommendations.filter((r) => r.matchScore > 30);
    for (const day of days) {
        const usedFoodIds = new Set();
        for (const mealType of mealTypes) {
            const suitableFood = topFoods.find((f) => !usedFoodIds.has(f.foodId));
            if (suitableFood) {
                usedFoodIds.add(suitableFood.foodId);
                plan.push({ day, mealType, food: suitableFood });
            }
        }
    }
    return plan;
}
function calculateMatchScore(food, userProfile, preferences, allergies) {
    const reasons = [];
    const allergenCheck = allergies.some((a) => food.name.toLowerCase().includes(a) || food.ingredients.some((i) => i.toLowerCase().includes(a)));
    if (allergenCheck)
        return null;
    let score = 0;
    const mealCalorieAvg = userProfile.dailyCalorieTarget / userProfile.mealsPerDay;
    const calorieDeviation = Math.abs(food.calories - mealCalorieAvg) / mealCalorieAvg;
    const calorieScore = Math.max(0, 20 * (1 - calorieDeviation));
    score += calorieScore;
    if (calorieScore > 15)
        reasons.push('Good calorie fit for a meal');
    const mealProteinAvg = userProfile.dailyProteinTarget / userProfile.mealsPerDay;
    const proteinDeviation = Math.abs(food.protein - mealProteinAvg) / mealProteinAvg;
    const proteinScore = Math.max(0, 20 * (1 - proteinDeviation));
    score += proteinScore;
    if (proteinScore > 15)
        reasons.push('Good protein contribution');
    if (food.estimatedPrice <= userProfile.dailyBudget * 0.4) {
        score += 15;
        reasons.push('Within budget');
    }
    else {
        const overRatio = food.estimatedPrice / userProfile.dailyBudget;
        score += Math.max(0, 15 * (1 - overRatio));
    }
    const preference = preferences.find((p) => p.foodName.toLowerCase() === food.name.toLowerCase());
    if (preference) {
        if (preference.type === 'LIKED') {
            score += 15;
            reasons.push('You like this food');
        }
        else if (preference.type === 'DISLIKED') {
            score -= 15;
        }
    }
    if (food.cookingTime && food.cookingTime <= userProfile.cookingTime) {
        score += 10;
        reasons.push('Within your cooking time');
    }
    if (userProfile.goal === 'BUILD_MUSCLE' && food.protein > 15) {
        score += 10;
        reasons.push('High protein for muscle building');
    }
    else if (userProfile.goal === 'LOSE_WEIGHT' && food.calories < mealCalorieAvg) {
        score += 10;
        reasons.push('Lower calorie for weight loss');
    }
    else {
        score += 5;
    }
    return { matchScore: Math.round(Math.max(0, Math.min(100, score))), reasons };
}
//# sourceMappingURL=recommendation.js.map