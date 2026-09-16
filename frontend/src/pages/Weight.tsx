import { useState, useEffect } from 'react';
import { getWeight, addWeight, deleteWeight } from '@/lib/api';
import type { WeightData } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartCard } from '@/components/ui/chart-card';
import { toast } from '@/components/ui/toast';
import { Scale, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';

export default function Weight() {
  const [data, setData] = useState<WeightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weight, setWeight] = useState('');

  const load = () => {
    setLoading(true);
    getWeight()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    const kg = Number(weight);
    if (!kg || kg <= 0 || !date) {
      toast({ title: 'Error', description: 'Enter a valid weight and date', variant: 'destructive' });
      return;
    }
    try {
      await addWeight(date, kg);
      toast({ title: 'Saved', description: 'Weight entry added' });
      setWeight('');
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to save weight', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteWeight(id);
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to delete entry', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-80" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (!data) return null;

  const losing = data.deltaKg < 0;
  const chartData = data.entries.map((e) => ({ ...e, label: e.date.slice(5) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Weight Tracker</h1>
        <p className="text-muted-foreground mt-1">Log your weight weekly to watch the trend</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <ChartCard
          title="Latest Weight"
          value={`${data.latestWeightKg} kg`}
          icon={<Scale className="h-5 w-5 text-emerald-500" />}
        />
        <ChartCard
          title="Starting Weight"
          value={`${data.startWeightKg} kg`}
          icon={<Scale className="h-5 w-5 text-sky-500" />}
        />
        <ChartCard
          title="Change"
          value={`${data.deltaKg > 0 ? '+' : ''}${data.deltaKg} kg`}
          icon={losing ? <TrendingDown className="h-5 w-5 text-emerald-500" /> : <TrendingUp className="h-5 w-5 text-orange-500" />}
          color={losing ? 'green' : 'orange'}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Weight Trend</span>
            {data.latestWeightKg > 0 && data.startWeightKg > 0 && (
              <Badge variant={losing ? 'success' : 'warning'}>
                {losing ? `−${Math.abs(data.deltaKg)} kg so far` : `${data.deltaKg} kg gained`}
              </Badge>
            )}
          </CardTitle>
          <CardDescription>Combined with your profile weight, this tracks progress toward your goal</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length >= 2 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                <Tooltip formatter={(v: number) => `${v} kg`} />
                <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Log at least two entries to see your trend chart.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add Entry</CardTitle>
          <CardDescription>Weigh in the morning for the most consistent numbers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Weight (kg)</Label>
              <Input type="number" step="0.1" placeholder="e.g. 64.5" value={weight} onChange={(e) => setWeight(e.target.value)} className="mt-1 w-36" />
            </div>
            <Button onClick={handleAdd}><Plus className="mr-2 h-4 w-4" /> Save</Button>
          </div>
        </CardContent>
      </Card>

      {data.entries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {[...data.entries].reverse().map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                  <span>{new Date(e.date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  <span className="font-medium">{e.weightKg} kg</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(e.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}