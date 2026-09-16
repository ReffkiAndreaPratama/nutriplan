import { useState, useEffect } from 'react';
import { getGoals, createGoal, updateGoal, deleteGoal } from '@/lib/api';
import type { GoalWithProgress } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Target, Plus, CheckCircle2, Trash2 } from 'lucide-react';

const GOAL_TYPES = [
  { value: 'CALORIE', label: 'Calorie Goal' },
  { value: 'PROTEIN', label: 'Protein Goal' },
  { value: 'WEIGHT', label: 'Weight Goal' },
  { value: 'BUDGET', label: 'Food Budget Goal' },
  { value: 'MEAL_CONSISTENCY', label: 'Meal Consistency' },
];

const STATUS_BADGE: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
  achieved: 'success',
  on_track: 'default',
  behind: 'warning',
  expired: 'destructive',
};

const STATUS_LABEL: Record<string, string> = {
  achieved: 'Achieved',
  on_track: 'On Track',
  behind: 'Behind',
  expired: 'Expired',
};

const TYPE_LABEL: Record<string, string> = {
  CALORIE: 'Calorie',
  PROTEIN: 'Protein',
  WEIGHT: 'Weight',
  BUDGET: 'Budget',
  MEAL_CONSISTENCY: 'Consistency',
};

export default function Goals() {
  const [goals, setGoals] = useState<GoalWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState('CALORIE');
  const [targetValue, setTargetValue] = useState(0);
  const [unit, setUnit] = useState('kcal');
  const [endDate, setEndDate] = useState('');
  const [updateValues, setUpdateValues] = useState<Record<string, number>>({});

  const load = () => {
    setLoading(true);
    getGoals()
      .then(setGoals)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!targetValue || !endDate) {
      toast({ title: 'Error', description: 'Fill in all fields', variant: 'destructive' });
      return;
    }
    try {
      await createGoal({ type: type as any, targetValue: Number(targetValue), unit, endDate });
      toast({ title: 'Created', description: 'Goal created' });
      setModalOpen(false);
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to create goal', variant: 'destructive' });
    }
  };

  const handleUpdate = async (id: string) => {
    const val = updateValues[id];
    if (val === undefined) return;
    try {
      await updateGoal(id, { currentValue: Number(val) });
      toast({ title: 'Updated', description: 'Goal updated' });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to update goal', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteGoal(id);
      toast({ title: 'Deleted', description: 'Goal removed' });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to delete goal', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nutrition Goals</h1>
          <p className="text-muted-foreground mt-1">Set and track your nutrition targets</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> New Goal
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-12 w-12" />}
          title="No goals yet"
          description="Create your first nutrition goal to start tracking"
          action={<Button onClick={() => setModalOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Goal</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => (
            <Card key={goal.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{TYPE_LABEL[goal.type] ?? goal.type}</CardTitle>
                  <Badge variant={STATUS_BADGE[goal.status]}>{STATUS_LABEL[goal.status]}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                <p className="text-sm text-muted-foreground">
                  {goal.currentValue} {goal.unit} / {goal.targetValue} {goal.unit}
                </p>
                <Progress value={Math.min(goal.progress, 100)} />
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    placeholder="Update value"
                    value={updateValues[goal.id] ?? ''}
                    onChange={(e) => setUpdateValues({ ...updateValues, [goal.id]: Number(e.target.value) })}
                    className="h-8"
                  />
                  <Button size="icon" variant="outline" onClick={() => handleUpdate(goal.id)}>
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Button variant="ghost" size="icon" onClick={() => handleDelete(goal.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Goal">
        <div className="space-y-4">
          <Select label="Goal Type" value={type} onChange={setType} options={GOAL_TYPES} />
          <div>
            <Label>Target Value</Label>
            <Input type="number" value={targetValue} onChange={(e) => setTargetValue(Number(e.target.value))} />
          </div>
          <div>
            <Label>Unit</Label>
            <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. kcal, g, kg" />
          </div>
          <div>
            <Label>End Date</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
