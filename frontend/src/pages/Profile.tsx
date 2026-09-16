import { useState, useEffect } from 'react';
import {
  getProfile,
  createProfile,
  updateProfile,
  addPreference,
  deletePreference,
  addAllergy,
  deleteAllergy,
} from '@/lib/api';
import type { ProfileWithExtras, ProfileInput, PreferenceType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Flame, Beef, Wheat, Droplets, User, Activity, Heart, Loader2, X, Plus, Check } from 'lucide-react';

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

const PREF_TYPE_OPTIONS = [
  { value: 'LIKED', label: 'Liked' },
  { value: 'DISLIKED', label: 'Disliked' },
  { value: 'NEUTRAL', label: 'Neutral' },
];

export default function Profile() {
  const [extras, setExtras] = useState<ProfileWithExtras | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [age, setAge] = useState(25);
  const [gender, setGender] = useState('MALE');
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(65);
  const [activityLevel, setActivityLevel] = useState('MODERATE');
  const [goal, setGoal] = useState('HEALTHY_EATING');
  const [mealsPerDay, setMealsPerDay] = useState(3);
  const [dailyBudget, setDailyBudget] = useState(50000);
  const [cookingTime, setCookingTime] = useState(30);
  const [cookingEquipment, setCookingEquipment] = useState('');

  const [prefName, setPrefName] = useState('');
  const [prefType, setPrefType] = useState('LIKED');
  const [allergenInput, setAllergenInput] = useState('');

  const [preferences, setPreferences] = useState<{ foodName: string; type: string }[]>([]);
  const [allergies, setAllergies] = useState<{ id: string; allergen: string }[]>([]);

  const load = async () => {
    try {
      const data = await getProfile();
      setExtras(data);
      if (data.profile) {
        const p = data.profile;
        setName(p.name ?? '');
        setAge(p.age);
        setGender(p.gender);
        setHeight(p.height);
        setWeight(p.weight);
        setActivityLevel(p.activityLevel);
        setGoal(p.goal);
        setMealsPerDay(p.mealsPerDay);
        setDailyBudget(p.dailyBudget);
        setCookingTime(p.cookingTime);
        setCookingEquipment(p.cookingEquipment?.join(', ') ?? '');
      }
      setPreferences(data.preferences.map((p) => ({ foodName: p.foodName, type: p.type })));
      setAllergies(data.allergies);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const input: ProfileInput = {
        name,
        age,
        gender: gender as any,
        height,
        weight,
        activityLevel: activityLevel as any,
        goal: goal as any,
        mealsPerDay,
        dailyBudget,
        cookingTime,
        cookingEquipment: cookingEquipment.split(',').map((s) => s.trim()).filter(Boolean),
        preferences: preferences.map((p) => ({ foodName: p.foodName, type: p.type as any })),
        allergies: allergies.map((a) => ({ allergen: a.allergen })),
      };
      if (extras?.profile) {
        await updateProfile(input);
      } else {
        await createProfile(input);
      }
      toast({ title: 'Profile saved', description: 'Your nutrition profile has been updated', variant: 'success' });
      await load();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddPreference = async () => {
    if (!prefName.trim()) return;
    try {
      const res = await addPreference(prefName.trim(), prefType as PreferenceType);
      setPreferences((prev) => [...prev, { foodName: res.preference.foodName, type: res.preference.type }]);
      setPrefName('');
      toast({ title: 'Preference added', variant: 'success' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'error' });
    }
  };

  const handleDeletePreference = async (idx: number) => {
    try {
      const pref = extras?.preferences[idx];
      if (pref) {
        await deletePreference(pref.id);
      }
      setPreferences((prev) => prev.filter((_, i) => i !== idx));
      toast({ title: 'Preference removed', variant: 'success' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'error' });
    }
  };

  const handleAddAllergy = async () => {
    if (!allergenInput.trim()) return;
    try {
      const res = await addAllergy(allergenInput.trim());
      setAllergies((prev) => [...prev, { id: res.allergy.id, allergen: res.allergy.allergen }]);
      setAllergenInput('');
      toast({ title: 'Allergy added', variant: 'success' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'error' });
    }
  };

  const handleDeleteAllergy = async (idx: number) => {
    try {
      const allergy = extras?.allergies[idx] ?? allergies[idx];
      if (allergy?.id) {
        await deleteAllergy(allergy.id);
      }
      setAllergies((prev) => prev.filter((_, i) => i !== idx));
      toast({ title: 'Allergy removed', variant: 'success' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-40 rounded-lg" />)}
        </div>
      </div>
    );
  }

  const hasProfile = !!extras?.profile;

  return (
    <div className="min-h-screen bg-gray-50 p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nutrition Profile</h1>
        <p className="text-muted-foreground mt-1">Set your details to unlock personalized nutrition plans</p>
      </div>

      {!hasProfile && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4 flex items-center gap-3">
            <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
            <p className="text-sm text-green-800">Complete your profile to get your personalized daily targets</p>
          </CardContent>
        </Card>
      )}

      {/* Personal Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4" /> Personal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Age</Label>
              <Input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Gender</Label>
              <Select value={gender} onChange={setGender} options={GENDER_OPTIONS} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Activity className="h-4 w-4" /> Body Measurements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Height (cm)</Label>
              <Input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Weight (kg)</Label>
              <Input type="number" value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Activity Level</Label>
              <Select value={activityLevel} onChange={setActivityLevel} options={ACTIVITY_OPTIONS} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Goals & Preferences */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Heart className="h-4 w-4" /> Goals & Eating</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Goal</Label>
              <Select value={goal} onChange={setGoal} options={GOAL_OPTIONS} />
            </div>
            <div className="space-y-1">
              <Label>Meals per day</Label>
              <Input type="number" min={1} max={6} value={mealsPerDay} onChange={(e) => setMealsPerDay(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Daily Budget (Rp)</Label>
              <Input type="number" value={dailyBudget} onChange={(e) => setDailyBudget(Number(e.target.value))} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Flame className="h-4 w-4" /> Cooking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Cooking Time (minutes)</Label>
              <Input type="number" value={cookingTime} onChange={(e) => setCookingTime(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Cooking Equipment</Label>
              <Input
                value={cookingEquipment}
                onChange={(e) => setCookingEquipment(e.target.value)}
                placeholder="stove, pan, rice cooker"
              />
              <p className="text-xs text-muted-foreground">Comma-separated list</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Food Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Food Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {preferences.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {preferences.map((p, i) => (
                <Badge key={i} variant={p.type === 'LIKED' ? 'success' : p.type === 'DISLIKED' ? 'destructive' : 'outline'}>
                  {p.foodName}
                  <button onClick={() => handleDeletePreference(i)} className="ml-1.5 hover:opacity-70">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          <div className="flex gap-2 items-end">
            <div className="flex-1 space-y-1">
              <Label>Food name</Label>
              <Input value={prefName} onChange={(e) => setPrefName(e.target.value)} placeholder="e.g. tempeh" />
            </div>
            <div className="w-36 space-y-1">
              <Label>Type</Label>
              <Select value={prefType} onChange={setPrefType} options={PREF_TYPE_OPTIONS} />
            </div>
            <Button onClick={handleAddPreference} size="sm"><Plus className="h-4 w-4" /></Button>
          </div>
        </CardContent>
      </Card>

      {/* Allergies */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Allergies</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {allergies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {allergies.map((a, i) => (
                <Badge key={a.id ?? i} variant="destructive">
                  {a.allergen}
                  <button onClick={() => handleDeleteAllergy(i)} className="ml-1.5 hover:opacity-70">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input
              value={allergenInput}
              onChange={(e) => setAllergenInput(e.target.value)}
              placeholder="e.g. peanuts"
              onKeyDown={(e) => e.key === 'Enter' && handleAddAllergy()}
            />
            <Button onClick={handleAddAllergy} size="sm"><Plus className="h-4 w-4" /></Button>
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button onClick={handleSave} size="lg" disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </div>

      {/* Targets */}
      {hasProfile && extras?.profile && (
        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
          <CardHeader>
            <CardTitle className="text-base">Your Daily Targets</CardTitle>
            <CardDescription>Computed from your profile</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" />
                <p className="text-2xl font-bold">{Math.round(extras.profile.dailyCalorieTarget)}</p>
                <p className="text-xs text-muted-foreground">kcal / day</p>
              </div>
              <div className="text-center">
                <Beef className="h-5 w-5 text-red-500 mx-auto mb-1" />
                <p className="text-2xl font-bold">{Math.round(extras.profile.dailyProteinTarget)}g</p>
                <p className="text-xs text-muted-foreground">protein / day</p>
              </div>
              <div className="text-center">
                <Wheat className="h-5 w-5 text-yellow-500 mx-auto mb-1" />
                <p className="text-2xl font-bold">{Math.round(extras.profile.dailyCarbTarget)}g</p>
                <p className="text-xs text-muted-foreground">carbs / day</p>
              </div>
              <div className="text-center">
                <Droplets className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                <p className="text-2xl font-bold">{Math.round(extras.profile.dailyFatTarget)}g</p>
                <p className="text-xs text-muted-foreground">fat / day</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
