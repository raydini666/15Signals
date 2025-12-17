import { db } from "./db";
import { apiUsageTracking } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { getLimit, isApproachingLimit, isOverLimit, getAllLimits, getOptimizationTips } from "./provider-limits";

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}

export async function trackApiUsage(linkedinAccountId: number, action: string, incrementBy: number = 1): Promise<void> {
  const today = getTodayDate();
  
  await db
    .insert(apiUsageTracking)
    .values({
      linkedinAccountId,
      action,
      count: incrementBy,
      date: today,
    })
    .onConflictDoUpdate({
      target: [apiUsageTracking.linkedinAccountId, apiUsageTracking.action, apiUsageTracking.date],
      set: {
        count: sql`${apiUsageTracking.count} + ${incrementBy}`,
        updatedAt: new Date(),
      },
    });
}

export async function getUsageForToday(linkedinAccountId: number, action?: string): Promise<{ action: string; count: number; limit: number; percentage: number }[]> {
  const today = getTodayDate();
  const limits = getAllLimits();
  
  const conditions = action
    ? and(
        eq(apiUsageTracking.linkedinAccountId, linkedinAccountId),
        eq(apiUsageTracking.date, today),
        eq(apiUsageTracking.action, action)
      )
    : and(
        eq(apiUsageTracking.linkedinAccountId, linkedinAccountId),
        eq(apiUsageTracking.date, today)
      );
  
  const usage = await db
    .select()
    .from(apiUsageTracking)
    .where(conditions);
  
  const usageMap = new Map(usage.map(u => [u.action, u.count]));
  
  return limits.limits.map(limit => {
    const count = usageMap.get(limit.action) || 0;
    const dailyLimit = limit.dailyLimit;
    return {
      action: limit.action,
      count,
      limit: dailyLimit,
      percentage: Math.min(100, Math.round((count / dailyLimit) * 100)),
    };
  });
}

export async function checkLimitBeforeAction(linkedinAccountId: number, action: string): Promise<{
  allowed: boolean;
  currentUsage: number;
  limit: number;
  warning?: string;
}> {
  const today = getTodayDate();
  
  const [usage] = await db
    .select()
    .from(apiUsageTracking)
    .where(and(
      eq(apiUsageTracking.linkedinAccountId, linkedinAccountId),
      eq(apiUsageTracking.action, action),
      eq(apiUsageTracking.date, today)
    ));
  
  const currentUsage = usage?.count || 0;
  const limitConfig = getLimit(action);
  const limit = limitConfig?.dailyLimit || 100;
  
  const overLimit = isOverLimit(currentUsage, action);
  const approaching = isApproachingLimit(currentUsage, action);
  
  let warning: string | undefined;
  if (overLimit) {
    warning = `Daily limit reached for ${action}. Consider spacing your actions and trying again tomorrow.`;
  } else if (approaching) {
    warning = `Approaching daily limit for ${action} (${currentUsage}/${limit}). Consider pacing your usage.`;
  }
  
  return {
    allowed: !overLimit,
    currentUsage,
    limit,
    warning,
  };
}

export interface UsageSummary {
  totalActionsToday: number;
  actionsApproachingLimit: string[];
  actionsAtLimit: string[];
  usage: { action: string; count: number; limit: number; percentage: number }[];
  recommendations: string[];
  generalTips: string[];
}

export async function getUsageSummary(linkedinAccountId: number): Promise<UsageSummary> {
  const usage = await getUsageForToday(linkedinAccountId);
  const limits = getAllLimits();
  
  const totalActionsToday = usage.reduce((sum, u) => sum + u.count, 0);
  const actionsApproachingLimit = usage.filter(u => u.percentage >= 80 && u.percentage < 100).map(u => u.action);
  const actionsAtLimit = usage.filter(u => u.percentage >= 100).map(u => u.action);
  
  const recommendations: string[] = [];
  
  if (actionsAtLimit.length > 0) {
    recommendations.push(`You've reached the daily limit for: ${actionsAtLimit.join(', ')}. Wait until tomorrow to continue these actions.`);
  }
  
  if (actionsApproachingLimit.length > 0) {
    recommendations.push(`You're approaching limits for: ${actionsApproachingLimit.join(', ')}. Consider spacing out your remaining actions.`);
  }
  
  const highUsageActions = usage.filter(u => u.percentage >= 50);
  for (const action of highUsageActions) {
    const tips = getOptimizationTips(action.action);
    if (tips.length > 0) {
      recommendations.push(...tips.slice(0, 2));
    }
  }
  
  return {
    totalActionsToday,
    actionsApproachingLimit,
    actionsAtLimit,
    usage,
    recommendations: Array.from(new Set(recommendations)).slice(0, 5),
    generalTips: limits.generalRecommendations,
  };
}

export async function getHistoricalUsage(linkedinAccountId: number, days: number = 7): Promise<{
  date: string;
  actions: { action: string; count: number }[];
}[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startDateStr = startDate.toISOString().split('T')[0];
  
  const usage = await db
    .select()
    .from(apiUsageTracking)
    .where(and(
      eq(apiUsageTracking.linkedinAccountId, linkedinAccountId),
      sql`${apiUsageTracking.date} >= ${startDateStr}`
    ))
    .orderBy(apiUsageTracking.date);
  
  const byDate = new Map<string, { action: string; count: number }[]>();
  
  for (const u of usage) {
    if (!byDate.has(u.date)) {
      byDate.set(u.date, []);
    }
    byDate.get(u.date)!.push({ action: u.action, count: u.count });
  }
  
  return Array.from(byDate.entries()).map(([date, actions]) => ({ date, actions }));
}
