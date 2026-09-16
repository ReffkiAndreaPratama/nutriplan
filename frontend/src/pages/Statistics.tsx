import { useState, useEffect } from 'react';
import { getStats } from '@/lib/api';
import type { StatSummary } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartCard } from '@/components/ui/chart-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Flame, Beef, Target, Wallet } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

const formatIDR = (n: number) => 'Rp' + Math.round(n ?? 0).toLocaleString('id-ID');

const RANGES = [
  { value: '7', label: '7 Days' },
  { value: '30', label: '30 Days' },
  { value: '90', label: '90 Days' },
];

export default function Statistics() {
  const [range, setRange] = useState('7');
  const [stats, setStats] = useState<StatSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getStats(range)
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Nutrition Statistics</h1>
        <p className="text-muted-foreground mt-1">Track your nutrition trends over time</p>
      </div>

      <div className="flex gap-2">
        {RANGES.map((r) => (
          <Button
            key={r.value}
            variant={range === r.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRange(r.value)}
          >
            {r.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ChartCard
              title="Average Calories"
              value={`${Math.round(stats.averageCalories)} kcal`}
              icon={<Flame className="h-5 w-5" />}
            />
            <ChartCard
              title="Average Protein"
              value={`${Math.round(stats.avgProtein)} g`}
              icon={<Beef className="h-5 w-5" />}
            />
            <ChartCard
              title="Average Carbs"
              value={`${Math.round(stats.avgCarbs)} g`}
              icon={<Beef className="h-5 w-5" />}
            />
            <ChartCard
              title="Average Fat"
              value={`${Math.round(stats.avgFat)} g`}
              icon={<Beef className="h-5 w-5" />}
            />
            <ChartCard
              title="Average Spending"
              value={formatIDR(stats.avgSpending)}
              icon={<Wallet className="h-5 w-5" />}
            />
            <ChartCard
              title="Goal Adherence"
              value={`${Math.round(stats.goalAdherence)}%`}
              icon={<Target className="h-5 w-5" />}
              progress={Math.round(stats.goalAdherence)}
              progressValue={`${Math.round(stats.goalAdherence)}% of goal`}
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Calorie Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={stats.dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="calories"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Protein Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={stats.dailyData}>
                    <defs>
                      <linearGradient id="proteinGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="protein"
                      stroke="#10b981"
                      fill="url(#proteinGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Macro Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Protein', value: stats.macroDistribution.protein },
                        { name: 'Carbs', value: stats.macroDistribution.carbs },
                        { name: 'Fat', value: stats.macroDistribution.fat },
                      ]}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#f59e0b" />
                      <Cell fill="#6366f1" />
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Food Spending</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={stats.dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis />
                    <Tooltip formatter={(v: number) => formatIDR(v)} />
                    <Bar dataKey="spending" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
