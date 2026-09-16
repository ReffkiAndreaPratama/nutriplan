import { Gender, ActivityLevel, Goal } from '@prisma/client';
export declare function calculateBMR(weight: number, height: number, age: number, gender: Gender): number;
export declare function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number;
export declare function calculateTargets(tdee: number, goal: Goal, weight: number): {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
};
export declare function calculateNutritionScore(consumed: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}, targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}): number;
//# sourceMappingURL=nutrition.d.ts.map