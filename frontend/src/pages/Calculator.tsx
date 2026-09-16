import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartCard } from '@/components/ui/chart-card';
import { Info, Flame, Beef, Wheat, Droplets, Calculator as CalcIcon, ArrowRight } from 'lucide-react';

const ACTIVITY_OPTIONS = [
  { value: 'SEDENTARY', label: 'Sedentary' },
  { value: 'LIGHT', label: 'Lightly Active' },
  { value: 'MODERATE', label: 'Moderately Active' },
  { value: 'ACTIVE', label: 'Very Active' },
  { value: 'VERY_ACTIVE', label: 'Extremely Active' },
];

const GOAL_OPTIONS = [
  { value: 'LOSE_WEIGHT', label: 'Lose Weight' },
  { value: 'MAINTAIN_WEIGHT', label: 'Maintain Weight' },
  { value: 'GAIN_WEIGHT', label: 'Gain Weight' },
  { value: 'BUILD_MUSCLE', label: 'Build Muscle' },
  { value: 'HEALTHY_EATING', label: 'Healthy Eating' },
];

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

const multipliers: Record<string, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

function computeTargets(age: number, gender: string, height: number, weight: number, activityLevel: string, goal: string) {
  const bmr = gender === 'MALE'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
  const tdee = bmr * (multipliers[activityLevel] ?? 1.55);

  let calories: number;
  let protein: number;
  switch (goal) {
    case 'LOSE_WEIGHT':
      calories = tdee - 500;
      protein = weight * 1.6;
      break;
    case 'GAIN_WEIGHT':
      calories = tdee + 300;
      protein = weight * 1.6;
      break;
    case 'BUILD_MUSCLE':
      calories = tdee + 200;
      protein = weight * 2.0;
      break;
    default:
      calories = tdee;
      protein = weight * 1.2;
  }

  const fat = (calories * 0.25) / 9;
  const carbs = (calories - protein * 4 - fat * 9) / 4;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calories: Math.round(calories),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
  };
}

export default function Calculator() {
  const [age, setAge] = useState(24);
  const [gender, setGender] = useState('MALE');
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(65);
  const [activityLevel, setActivityLevel] = useState('MODERATE');
  const [goal, setGoal] = useState('HEALTHY_EATING');
  const navigate = useNavigate();

  const results = computeTargets(age, gender, height, weight, activityLevel, goal);

  return (
    <div className="min-h-screen bg-gray-50 p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nutrition Calculator</h1>
        <p className="text-muted-foreground mt-1">Estimate your daily nutrition targets</p>
      </div>

      {/* Form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-1">
          <label className="text-sm font-medium">Age</label>
          <input
            type="number"
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="flex h-9 w-full rounded-md border bg-white px-3 py-1 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Gender</label>
          <Select value={gender} onChange={setGender} options={GENDER_OPTIONS} />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Height (cm)</label>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
            className="flex h-9 w-full rounded-md border bg-white px-3 py-1 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Weight (kg)</label>
          <input
            type="number"
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
            className="flex h-9 w-full rounded-md border bg-white px-3 py-1 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Activity Level</label>
          <Select value={activityLevel} onChange={setActivityLevel} options={ACTIVITY_OPTIONS} />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Goal</label>
          <Select value={goal} onChange={setGoal} options={GOAL_OPTIONS} />
        </div>
      </div>

      {/* Results */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Estimated Daily Targets</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ChartCard
            title="BMR"
            value={results.bmr}
            icon={<Flame className="h-5 w-5 text-gray-500" />}
            sub="Basal Metabolic Rate (kcal)"
            color="gray"
          />
          <ChartCard
            title="TDEE"
            value={results.tdee}
            icon={<CalcIcon className="h-5 w-5 text-purple-500" />}
            sub="Total Daily Energy Expenditure (kcal)"
            color="purple"
          />
          <ChartCard
            title="Target Calories"
            value={`${results.calories} kcal`}
            icon={<Flame className="h-5 w-5 text-orange-500" />}
            sub="Adjusted for your goal"
            color="orange"
          />
          <ChartCard
            title="Protein"
            value={`${results.protein}g`}
            icon={<Beef className="h-5 w-5 text-red-500" />}
            sub={`${Math.round(results.protein * 4)} kcal`}
            color="red"
          />
          <ChartCard
            title="Carbs"
            value={`${results.carbs}g`}
            icon={<Wheat className="h-5 w-5 text-yellow-500" />}
            sub={`${Math.round(results.carbs * 4)} kcal`}
            color="yellow"
          />
          <ChartCard
            title="Fat"
            value={`${results.fat}g`}
            icon={<Droplets className="h-5 w-5 text-blue-500" />}
            sub={`${Math.round(results.fat * 9)} kcal`}
            color="blue"
          />
        </div>
      </div>

      {/* Disclaimer */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-blue-800">
            These numbers are estimates based on standard formulas. They are not a medical diagnosis or treatment tool.
            Consult a healthcare professional or registered nutritionist for medical conditions, pregnancy, or complex allergies.
          </p>
        </CardContent>
      </Card>

      {/* Action */}
      <div className="flex justify-end">
        <Button onClick={() => navigate('/profile')}>
          Use these targets in your profile <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
