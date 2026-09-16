"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateBMR = calculateBMR;
exports.calculateTDEE = calculateTDEE;
exports.calculateTargets = calculateTargets;
exports.calculateNutritionScore = calculateNutritionScore;
const client_1 = require("@prisma/client");
function calculateBMR(weight, height, age, gender) {
    const base = 10 * weight + 6.25 * height - 5 * age;
    return gender === client_1.Gender.MALE ? base + 5 : base - 161;
}
function calculateTDEE(bmr, activityLevel) {
    const multipliers = {
        SEDENTARY: 1.2,
        LIGHT: 1.375,
        MODERATE: 1.55,
        ACTIVE: 1.725,
        VERY_ACTIVE: 1.9,
    };
    return bmr * multipliers[activityLevel];
}
function calculateTargets(tdee, goal, weight) {
    let calories;
    let protein;
    let fatRatio;
    switch (goal) {
        case client_1.Goal.LOSE_WEIGHT:
            calories = tdee - 500;
            protein = weight * 1.6;
            fatRatio = 0.25;
            break;
        case client_1.Goal.GAIN_WEIGHT:
            calories = tdee + 300;
            protein = weight * 1.6;
            fatRatio = 0.25;
            break;
        case client_1.Goal.BUILD_MUSCLE:
            calories = tdee + 200;
            protein = weight * 2.0;
            fatRatio = 0.25;
            break;
        case client_1.Goal.MAINTAIN_WEIGHT:
        case client_1.Goal.HEALTHY_EATING:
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
function calculateNutritionScore(consumed, targets) {
    const calorieScore = Math.max(0, 100 - Math.abs(consumed.calories - targets.calories) / targets.calories * 100);
    const proteinScore = Math.max(0, 100 - Math.abs(consumed.protein - targets.protein) / targets.protein * 100);
    const carbsScore = Math.max(0, 100 - Math.abs(consumed.carbs - targets.carbs) / targets.carbs * 100);
    const fatScore = Math.max(0, 100 - Math.abs(consumed.fat - targets.fat) / targets.fat * 100);
    return Math.round((calorieScore * 0.4 + proteinScore * 0.3 + carbsScore * 0.15 + fatScore * 0.15));
}
//# sourceMappingURL=nutrition.js.map