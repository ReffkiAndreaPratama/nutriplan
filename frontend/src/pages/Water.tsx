import { useState, useEffect, useCallback } from 'react';
import { getWater, addWater, deleteWater, getGamification } from '@/lib/api';
import type { WaterData } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Droplets, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const GLASS_ML = 250;

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function formatDay(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
}

export default function Water() {
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [data, setData] = useState<WaterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [customMl, setCustomMl] = useState('');
  const [userLevel, setUserLevel] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    getWater(date)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [date]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    getGamification().then((g) => setUserLevel(g.level)).catch(() => {});
  }, []);

  const handleAdd = async (amountMl: number) => {
    try {
      const res = await addWater(date, amountMl);
      if (res.targetReached && res.xpAwarded > 0) {
        toast({ title: 'Water target reached!', description: `+${res.xpAwarded} XP earned`, variant: 'success' });
      }
      toast({ title: 'Added', description: `${amountMl} ml logged` });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to log water', variant: 'destructive' });
    }
  };

  const handleCustom = () => {
    const ml = Number(customMl);
    if (!ml || ml <= 0) {
      toast({ title: 'Error', description: 'Enter a valid amount', variant: 'destructive' });
      return;
    }
    handleAdd(ml);
    setCustomMl('');
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteWater(id);
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to delete entry', variant: 'destructive' });
    }
  };

  const shiftDay = (dir: 1 | -1) => {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + dir);
    setDate(toISODate(d));
  };

  const pct = data && data.targetMl > 0 ? Math.min(100, (data.consumedMl / data.targetMl) * 100) : 0;
  const remaining = data ? Math.max(0, data.targetMl - data.consumedMl) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Water Tracker</h1>
          <p className="text-muted-foreground mt-1">Stay hydrated — target is usually 2–3 liters a day</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => shiftDay(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-9 rounded-md border bg-background px-2 text-sm"
          />
          <Button variant="outline" size="icon" onClick={() => shiftDay(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : data ? (
        <>
          <Card className="bg-gradient-to-br from-sky-50 to-blue-50 border-sky-200">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="text-center sm:text-left flex-1">
                  <p className="text-sm font-medium text-muted-foreground">{formatDay(data.date)}</p>
                  <div className="mt-1 flex items-end gap-2">
                    <Droplets className="h-8 w-8 text-sky-500" />
                    <span className="text-5xl font-bold text-sky-700">
                      {Math.round(data.consumedMl / 100) / 10}
                      <span className="text-2xl text-muted-foreground">L</span>
                    </span>
                    <span className="text-sm text-muted-foreground mb-2">/ {(data.targetMl / 1000).toFixed(1)}L target</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {data.servings} glass(es) · {remaining > 0 ? `${Math.round((remaining / GLASS_ML))} glass(es) to go` : 'Target reached! 🎉'}
                  </p>
                </div>
                <div className="w-full sm:w-1/2">
                  <Progress value={pct} className="h-4" />
                  <p className="text-xs text-muted-foreground mt-2">{Math.round(pct)}% of daily target</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Button onClick={() => handleAdd(GLASS_ML)}>
                  <Plus className="mr-2 h-4 w-4" /> Add 250 ml
                </Button>
                <Button onClick={() => handleAdd(500)} variant="outline">+500 ml</Button>
                <div className="flex items-center gap-2 ml-auto">
                  <Label htmlFor="custom" className="sr-only">Custom amount</Label>
                  <Input
                    id="custom"
                    type="number"
                    placeholder="Custom ml"
                    value={customMl}
                    onChange={(e) => setCustomMl(e.target.value)}
                    className="w-28"
                  />
                  <Button variant="outline" onClick={handleCustom}>Add</Button>
                </div>
              </div>

              {data.entries.length > 0 && (
                <div className="mt-4 space-y-1">
                  {data.entries.map((e) => (
                    <div key={e.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm bg-white/60">
                      <span className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-sky-500" />
                        {e.amountMl} ml
                      </span>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(e.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Last 7 Days</CardTitle>
              <CardDescription>Daily water intake vs your target</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.weekly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="consumedMl" name="Water (ml)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Tip: drinking water also counts toward your weekly hydration challenge ({userLevel >= 2 ? 'keep it up!' : 'level up to see more tips'})
      </p>
    </div>
  );
}