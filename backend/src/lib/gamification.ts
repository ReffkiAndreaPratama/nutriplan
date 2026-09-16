import { prisma } from '../db';

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 50)) + 1;
}

export function xpForLevel(level: number): number {
  return 50 * level * level;
}

export function levelProgress(xp: number, level: number): number {
  const prevThreshold = xpForLevel(level - 1);
  const nextThreshold = xpForLevel(level);
  const range = nextThreshold - prevThreshold;
  return range > 0 ? Math.min(100, Math.round(((xp - prevThreshold) / range) * 100)) : 100;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function daysBetween(a: Date, b: Date): number {
  const msDay = 86400000;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / msDay);
}

export function startOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function currentWeekStart(now: Date): Date {
  const d = startOfDay(now);
  const day = d.getDay();
  const diff = (day + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - diff);
  return d;
}

export async function updateStreak(userId: string, date: Date): Promise<{ streakInc: boolean; streak: number }> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const today = startOfDay(date);

  if (user.lastActiveDate) {
    const last = startOfDay(user.lastActiveDate);
    const diff = daysBetween(last, today);
    if (diff === 0) return { streakInc: false, streak: user.currentStreak };
    if (diff === 1) {
      const streak = user.currentStreak + 1;
      await prisma.user.update({
        where: { id: userId },
        data: { currentStreak: streak, bestStreak: Math.max(user.bestStreak, streak), lastActiveDate: today },
      });
      return { streakInc: true, streak };
    }
    await prisma.user.update({
      where: { id: userId },
      data: { currentStreak: 1, bestStreak: user.bestStreak, lastActiveDate: today },
    });
    return { streakInc: true, streak: 1 };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { currentStreak: 1, bestStreak: Math.max(user.bestStreak, 1), lastActiveDate: today },
  });
  return { streakInc: true, streak: 1 };
}

async function computeBadgeCounts(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const profile = await prisma.nutritionProfile.findUnique({ where: { userId } });

  const trackerCount = await prisma.foodTracker.count({ where: { userId } });

  const localTrackers = await prisma.foodTracker.findMany({
    where: { userId, foodId: { not: null } },
    include: { food: true },
  });
  const localCount = localTrackers.filter((t) => t.food?.isLocal).length;

  // Days under budget
  const trackerDays = await prisma.foodTracker.groupBy({
    by: ['date'],
    _sum: { price: true },
    where: { userId },
  });
  const underBudgetDays = trackerDays.filter((d) => {
    const price = d._sum.price ?? 0;
    return profile ? price <= profile.dailyBudget : true;
  }).length;

  // Days water target reached
  const waterDays = await prisma.waterEntry.groupBy({
    by: ['date'],
    _sum: { amountMl: true },
    where: { userId },
  });
  const waterTarget = profile?.dailyWaterTarget ?? 2500;
  const waterTargetDays = waterDays.filter((d) => (d._sum.amountMl ?? 0) >= waterTarget).length;

  const completedChallenges = await prisma.challengeProgress.count({
    where: { userId, completed: true },
  });

  return {
    trackerCount,
    localCount,
    underBudgetDays,
    bestStreak: user.bestStreak,
    waterTargetDays,
    completedChallenges,
    profileComplete: !!profile,
  };
}

type BadgeInfo = {
  code: string;
  progress: number;
  target: number;
  earned: boolean;
};

const BADGE_CHECKS: Array<{ code: string; getProgress: (c: Awaited<ReturnType<typeof computeBadgeCounts>>) => number; target: number }> = [
  { code: 'FIRST_MEAL', getProgress: (c) => c.trackerCount, target: 1 },
  { code: 'TRACK_10', getProgress: (c) => c.trackerCount, target: 10 },
  { code: 'TRACK_30', getProgress: (c) => c.trackerCount, target: 30 },
  { code: 'STREAK_3', getProgress: (c) => c.bestStreak, target: 3 },
  { code: 'STREAK_7', getProgress: (c) => c.bestStreak, target: 7 },
  { code: 'BUDGET_HERO', getProgress: (c) => c.underBudgetDays, target: 4 },
  { code: 'WATER_DAY', getProgress: (c) => c.waterTargetDays, target: 1 },
  { code: 'LOCAL_FOODIE', getProgress: (c) => c.localCount, target: 5 },
  { code: 'CHALLENGE_1', getProgress: (c) => c.completedChallenges, target: 1 },
  { code: 'PROFILE_PRO', getProgress: (c) => (c.profileComplete ? 1 : 0), target: 1 },
];

export async function grantXp(
  userId: string,
  amount: number,
  opts?: { streakDate?: Date; skipBadges?: boolean },
): Promise<{ xp: number; levelBefore: number; levelAfter: number; levelUp: boolean; earnedBadges: string[] }> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const xpBefore = user.xp;
  const levelBefore = user.level;

  const newXp = xpBefore + amount;
  const newLevel = levelFromXp(newXp);
  await prisma.user.update({
    where: { id: userId },
    data: { xp: newXp, level: newLevel },
  });

  const earnedBadges: string[] = [];

  if (!opts?.skipBadges) {
    const counts = await computeBadgeCounts(userId);
    const badges = await prisma.badge.findMany();
    const badgeMap = new Map(badges.map((b) => [b.code, b]));

    for (const check of BADGE_CHECKS) {
      const badge = badgeMap.get(check.code);
      if (!badge) continue;
      const existing = await prisma.userBadge.findFirst({
        where: { userId, badgeId: badge.id },
      });
      if (existing) continue;

      const progress = check.getProgress(counts);
      if (progress >= check.target) {
        await prisma.userBadge.create({ data: { userId, badgeId: badge.id } });
        earnedBadges.push(check.code);

        const badgeUser = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
        const badgeXp = badgeUser.xp + badge.xpReward;
        await prisma.user.update({
          where: { id: userId },
          data: { xp: badgeXp, level: levelFromXp(badgeXp) },
        });
      }
    }
  }

  return {
    xp: amount,
    levelBefore,
    levelAfter: newLevel,
    levelUp: newLevel > levelBefore,
    earnedBadges,
  };
}

export interface BadgeWithState {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  xpReward: number;
  progress: number;
  target: number;
  earned: boolean;
  earnedAt?: Date | string | null;
}

export async function getBadgeStates(userId: string): Promise<BadgeWithState[]> {
  const badges = await prisma.badge.findMany({ orderBy: { code: 'asc' } });
  const earnedList = await prisma.userBadge.findMany({
    where: { userId },
    include: { badge: true },
  });
  const earnedMap = new Map(earnedList.map((e) => [e.badge.code, e]));
  const counts = await computeBadgeCounts(userId);

  return badges.map((b) => {
    const check = BADGE_CHECKS.find((c) => c.code === b.code);
    const progress = check ? check.getProgress(counts) : 0;
    const target = check?.target ?? 1;
    const earned = earnedMap.has(b.code);
    const earnedAt = earnedMap.get(b.code)?.earnedAt ?? null;
    return { ...b, progress, target, earned, earnedAt };
  });
}
