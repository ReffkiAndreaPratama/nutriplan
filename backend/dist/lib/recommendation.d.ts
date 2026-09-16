import { Goal } from '@prisma/client';
export interface FoodRecommendation {
    foodId: string;
    name: string;
    matchScore: number;
    reasons: string[];
}
interface UserProfile {
    weight: number;
    goal: Goal;
    dailyCalorieTarget: number;
    dailyProteinTarget: number;
    dailyBudget: number;
    cookingTime: number;
    mealsPerDay: number;
}
export declare function generateRecommendations(userId: string): Promise<FoodRecommendation[]>;
export declare function generateWeeklyPlan(userId: string): Promise<{
    day: string;
    mealType: string;
    food: FoodRecommendation;
}[]>;
export declare function calculateMatchScore(food: {
    id: string;
    name: string;
    calories: number;
    protein: number;
    estimatedPrice: number;
    cookingTime?: number;
    ingredients: string[];
}, userProfile: UserProfile, preferences: Array<{
    foodName: string;
    type: string;
}>, allergies: string[]): {
    matchScore: number;
    reasons: string[];
} | null;
export {};
//# sourceMappingURL=recommendation.d.ts.map