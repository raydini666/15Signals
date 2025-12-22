import { db } from "./db";
import { 
  userBusinessProfiles,
  linkedinAccounts,
  linkedinConnections,
  linkedinFollowers,
  researchBriefings,
  postAnalytics,
  engagementLeaderboard,
  sidekickTopics,
  sidekickProfileCriteria,
  topicEngagement,
  dailyInspiration,
  contentDrafts,
  userOnboardingProgress,
  monitoredPosts,
  connectionEngagementPatterns,
  profileClassifications,
} from "@shared/schema";
import { eq, desc, sql, and, gte, count } from "drizzle-orm";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

export interface UserContext {
  userId: number;
  
  profile: {
    businessName?: string;
    businessDescription?: string;
    industry?: string;
    targetAudience?: string;
    valueProposition?: string;
    keyProducts?: string[];
    signatureTopics?: string[];
    communicationStyle?: string;
    currentGoal?: string;
    suggestedSegments?: Array<{ name: string; description: string; enabled?: boolean }>;
    icpSource?: string;
  } | null;
  
  sidekickConfig: {
    definedTopics: Array<{ name: string; keywords: string[]; priority: number }>;
    profileCriteria: Array<{ name: string; titleKeywords: string[]; industryKeywords: string[] }>;
  };
  
  linkedinStats: {
    isConnected: boolean;
    username?: string;
    connectionsCount: number;
    followersCount: number;
    topEngagers: Array<{
      name: string;
      headline?: string;
      engagementScore: number;
    }>;
    funnelDistribution: {
      cold: number;
      warm: number;
      hot: number;
      customer: number;
    };
  };
  
  contentPerformance: {
    totalPosts: number;
    avgReactions: number;
    avgComments: number;
    avgImpressions: number;
    topPerformingTopics: string[];
    recentPostTopics: string[];
  };
  
  researchHistory: {
    totalBriefings: number;
    recentTopics: string[];
    usedContentIdeas: number;
    savedInspirationCount: number;
    lastResearchAt?: Date;
  };
  
  engagementPatterns: {
    topEngagedTopics: string[];
    connectionPatterns: Array<{
      connectionName: string;
      engagementVelocity: string;
      topTopics: string[];
    }>;
  };
  
  onboardingStatus: {
    linkedinConnected: boolean;
    profileAnalyzed: boolean;
    icpCompleted: boolean;
    contentDiscovered: boolean;
    firstEngagement: boolean;
    completionPercentage: number;
  };
}

export interface TopicSuggestion {
  topic: string;
  reasoning: string;
  urgency: "high" | "medium" | "low";
  source: "trending" | "icp_gap" | "engagement_pattern" | "competitor" | "audience_interest";
  relatedTopics?: string[];
  confidence: number;
}

export interface ContentGap {
  area: string;
  description: string;
  suggestedTopics: string[];
  priority: "high" | "medium" | "low";
  icpRelevance: string;
}

export interface ResearchRecommendation {
  type: "deep_dive" | "quick_scan" | "monitor";
  topic: string;
  reasoning: string;
  suggestedSources: string[];
  timing: "urgent" | "this_week" | "when_convenient";
  estimatedTime: string;
}

function getOpenAI(): ChatOpenAI {
  return new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7,
  });
}

export async function buildUserContext(userId: number): Promise<UserContext> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    businessProfile,
    linkedinAccount,
    sidekickTopicsList,
    profileCriteriaList,
    topEngagers,
    recentPosts,
    postStats,
    briefings,
    topicEngagements,
    onboardingProgress,
    savedInspiration,
    usedDrafts,
    connectionPatterns,
  ] = await Promise.all([
    db.select().from(userBusinessProfiles).where(eq(userBusinessProfiles.userId, userId)).limit(1),
    db.select().from(linkedinAccounts).where(eq(linkedinAccounts.userId, userId)).limit(1),
    db.select().from(sidekickTopics).where(and(eq(sidekickTopics.userId, userId), eq(sidekickTopics.isActive, true))),
    db.select().from(sidekickProfileCriteria).where(and(eq(sidekickProfileCriteria.userId, userId), eq(sidekickProfileCriteria.isActive, true))),
    db.select({
      name: engagementLeaderboard.connectionName,
      headline: engagementLeaderboard.connectionHeadline,
      engagementScore: engagementLeaderboard.engagementScore,
    }).from(engagementLeaderboard)
      .innerJoin(linkedinAccounts, eq(engagementLeaderboard.linkedinAccountId, linkedinAccounts.id))
      .where(eq(linkedinAccounts.userId, userId))
      .orderBy(desc(engagementLeaderboard.engagementScore))
      .limit(10),
    db.select().from(monitoredPosts)
      .where(eq(monitoredPosts.userId, userId))
      .orderBy(desc(monitoredPosts.postedAt))
      .limit(20),
    db.select({
      avgReactions: sql<number>`COALESCE(AVG(reactions), 0)`,
      avgComments: sql<number>`COALESCE(AVG(comments), 0)`,
      avgImpressions: sql<number>`COALESCE(AVG(impressions), 0)`,
      totalPosts: sql<number>`count(*)`,
    }).from(postAnalytics)
      .innerJoin(linkedinAccounts, eq(postAnalytics.linkedinAccountId, linkedinAccounts.id))
      .where(eq(linkedinAccounts.userId, userId)),
    db.select().from(researchBriefings)
      .where(eq(researchBriefings.userId, userId))
      .orderBy(desc(researchBriefings.createdAt))
      .limit(10),
    db.select().from(topicEngagement)
      .where(eq(topicEngagement.userId, userId))
      .orderBy(desc(topicEngagement.engagementCount))
      .limit(10),
    db.select().from(userOnboardingProgress)
      .where(eq(userOnboardingProgress.userId, userId))
      .limit(1),
    db.select({ count: sql<number>`count(*)` }).from(dailyInspiration)
      .where(and(eq(dailyInspiration.userId, userId), eq(dailyInspiration.isSaved, true))),
    db.select({ count: sql<number>`count(*)` }).from(contentDrafts)
      .where(and(eq(contentDrafts.userId, userId), eq(contentDrafts.status, "posted"))),
    db.select().from(connectionEngagementPatterns)
      .innerJoin(linkedinAccounts, eq(connectionEngagementPatterns.linkedinAccountId, linkedinAccounts.id))
      .where(eq(linkedinAccounts.userId, userId))
      .orderBy(desc(connectionEngagementPatterns.engagementScore))
      .limit(5),
  ]);

  let connectionsCount = 0;
  let followersCount = 0;
  let funnelDistribution = { cold: 0, warm: 0, hot: 0, customer: 0 };

  if (linkedinAccount[0]) {
    const accountId = linkedinAccount[0].id;
    
    const [connCount, follCount, funnelStats] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(linkedinConnections)
        .where(eq(linkedinConnections.linkedinAccountId, accountId)),
      db.select({ count: sql<number>`count(*)` }).from(linkedinFollowers)
        .where(eq(linkedinFollowers.linkedinAccountId, accountId)),
      db.select({
        stage: linkedinConnections.funnelStage,
        count: sql<number>`count(*)`,
      }).from(linkedinConnections)
        .where(eq(linkedinConnections.linkedinAccountId, accountId))
        .groupBy(linkedinConnections.funnelStage),
    ]);

    connectionsCount = connCount[0]?.count || 0;
    followersCount = follCount[0]?.count || 0;
    
    funnelStats.forEach(s => {
      if (s.stage === "cold") funnelDistribution.cold = Number(s.count);
      if (s.stage === "warm") funnelDistribution.warm = Number(s.count);
      if (s.stage === "hot") funnelDistribution.hot = Number(s.count);
      if (s.stage === "customer") funnelDistribution.customer = Number(s.count);
    });
  }

  const profile = businessProfile[0] || null;
  const linkedin = linkedinAccount[0] || null;
  const progress = onboardingProgress[0] || null;

  const allPostTopics = recentPosts.flatMap(p => p.topics || []);
  const topicCounts: Record<string, number> = {};
  allPostTopics.forEach(t => { topicCounts[t] = (topicCounts[t] || 0) + 1; });
  const sortedTopics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);

  const completedSteps = [
    progress?.linkedInConnectedAt,
    progress?.profileAnalyzedAt,
    progress?.icpCompletedAt,
    progress?.contentDiscoveredAt,
    progress?.firstEngagementAt,
  ].filter(Boolean).length;

  return {
    userId,
    profile: profile ? {
      businessName: profile.businessName || undefined,
      businessDescription: profile.businessDescription || undefined,
      industry: profile.industry || undefined,
      targetAudience: profile.targetAudience || undefined,
      valueProposition: profile.valueProposition || undefined,
      keyProducts: profile.keyProducts || [],
      signatureTopics: profile.signatureTopics || [],
      communicationStyle: profile.communicationStyle || undefined,
      currentGoal: profile.currentGoal || undefined,
      suggestedSegments: (profile.suggestedSegments as any[]) || [],
      icpSource: profile.icpSource || undefined,
    } : null,
    sidekickConfig: {
      definedTopics: sidekickTopicsList.map(t => ({
        name: t.name,
        keywords: t.keywords || [],
        priority: t.priority,
      })),
      profileCriteria: profileCriteriaList.map(c => ({
        name: c.name,
        titleKeywords: c.titleKeywords || [],
        industryKeywords: c.industryKeywords || [],
      })),
    },
    linkedinStats: {
      isConnected: !!linkedin,
      username: linkedin?.linkedinUsername,
      connectionsCount,
      followersCount,
      topEngagers: topEngagers.map(e => ({
        name: e.name || "Unknown",
        headline: e.headline || undefined,
        engagementScore: e.engagementScore,
      })),
      funnelDistribution,
    },
    contentPerformance: {
      totalPosts: Number(postStats[0]?.totalPosts) || 0,
      avgReactions: Math.round(Number(postStats[0]?.avgReactions) || 0),
      avgComments: Math.round(Number(postStats[0]?.avgComments) || 0),
      avgImpressions: Math.round(Number(postStats[0]?.avgImpressions) || 0),
      topPerformingTopics: sortedTopics.slice(0, 5).map(([t]) => t),
      recentPostTopics: recentPosts.slice(0, 5).flatMap(p => p.topics || []),
    },
    researchHistory: {
      totalBriefings: briefings.length,
      recentTopics: briefings.flatMap(b => b.topics || []).slice(0, 10),
      usedContentIdeas: usedDrafts[0]?.count || 0,
      savedInspirationCount: savedInspiration[0]?.count || 0,
      lastResearchAt: briefings[0]?.createdAt,
    },
    engagementPatterns: {
      topEngagedTopics: topicEngagements.map(t => t.topic),
      connectionPatterns: connectionPatterns.map(p => ({
        connectionName: p.connection_engagement_patterns.memberUrn || "Unknown",
        engagementVelocity: p.connection_engagement_patterns.engagementFrequency || "stable",
        topTopics: p.connection_engagement_patterns.topics || [],
      })),
    },
    onboardingStatus: {
      linkedinConnected: !!progress?.linkedInConnectedAt,
      profileAnalyzed: !!progress?.profileAnalyzedAt,
      icpCompleted: !!progress?.icpCompletedAt,
      contentDiscovered: !!progress?.contentDiscoveredAt,
      firstEngagement: !!progress?.firstEngagementAt,
      completionPercentage: Math.round((completedSteps / 5) * 100),
    },
  };
}

export async function generateTopicSuggestions(context: UserContext): Promise<TopicSuggestion[]> {
  const model = getOpenAI();

  const icpSegments = context.profile?.suggestedSegments?.filter(s => s.enabled !== false) || [];
  
  const contextSummary = `
## User Business Profile
- Business: ${context.profile?.businessName || "Not specified"}
- Industry: ${context.profile?.industry || "Not specified"}
- Target Audience: ${context.profile?.targetAudience || "Not specified"}
- Value Proposition: ${context.profile?.valueProposition || "Not specified"}
- ICP Source: ${context.profile?.icpSource || "none"}

## ICP Segments (Enabled)
${icpSegments.length > 0 ? icpSegments.map(s => `- ${s.name}: ${s.description}`).join("\n") : "No segments defined"}

## Signature Topics & Expertise
- Defined Topics: ${context.profile?.signatureTopics?.join(", ") || "None defined"}
- Sidekick Topics: ${context.sidekickConfig.definedTopics.map(t => t.name).join(", ") || "None"}
- Current Goal: ${context.profile?.currentGoal || "build_authority"}

## Content Performance (Last 30 days)
- Total Posts: ${context.contentPerformance.totalPosts}
- Avg Reactions: ${context.contentPerformance.avgReactions}
- Avg Comments: ${context.contentPerformance.avgComments}
- Top Performing Topics: ${context.contentPerformance.topPerformingTopics.join(", ") || "No data"}
- Recent Post Topics: ${context.contentPerformance.recentPostTopics.join(", ") || "No data"}

## Network & Engagement
- Connections: ${context.linkedinStats.connectionsCount}
- Followers: ${context.linkedinStats.followersCount}
- Funnel: Cold(${context.linkedinStats.funnelDistribution.cold}) → Warm(${context.linkedinStats.funnelDistribution.warm}) → Hot(${context.linkedinStats.funnelDistribution.hot}) → Customer(${context.linkedinStats.funnelDistribution.customer})
- Top Engagers: ${context.linkedinStats.topEngagers.slice(0, 5).map(e => `${e.name} (${e.headline || 'No title'})`).join("; ") || "None tracked"}
- Topics They Engage With: ${context.engagementPatterns.topEngagedTopics.join(", ") || "No data"}

## Research History
- Total Briefings: ${context.researchHistory.totalBriefings}
- Recent Research Topics: ${context.researchHistory.recentTopics.join(", ") || "No research yet"}
- Last Research: ${context.researchHistory.lastResearchAt?.toISOString().split("T")[0] || "Never"}
- Content Ideas Used: ${context.researchHistory.usedContentIdeas}
`;

  const response = await model.invoke([
    new SystemMessage(`You are an expert LinkedIn thought leadership strategist with deep knowledge of B2B content marketing.

Your task is to suggest 5 highly strategic research topics for this user based on their complete profile and activity data.

For each topic, consider:
1. **ICP Alignment**: Does this topic matter to their target audience segments?
2. **Content Gaps**: Are they missing coverage in areas their audience cares about?
3. **Trending Relevance**: Is this topic gaining momentum in their industry?
4. **Engagement Potential**: Will this resonate with their top engagers?
5. **Goal Alignment**: Does it support their current goal (${context.profile?.currentGoal || "build_authority"})?

Source categories:
- trending: Hot topic gaining momentum now
- icp_gap: Their ICP cares about this but they don't post about it
- engagement_pattern: Their top engagers show interest in this
- competitor: Differentiating topic from others in their space
- audience_interest: Clear signal from their audience

Respond with ONLY valid JSON (no markdown, no explanation):
{
  "suggestions": [
    {
      "topic": "specific topic to research",
      "reasoning": "2-3 sentence strategic justification",
      "urgency": "high|medium|low",
      "source": "trending|icp_gap|engagement_pattern|competitor|audience_interest",
      "relatedTopics": ["optional", "related", "topics"],
      "confidence": 0.85
    }
  ]
}`),
    new HumanMessage(contextSummary),
  ]);

  try {
    const content = response.content.toString();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return (parsed.suggestions || []).map((s: any) => ({
        topic: s.topic,
        reasoning: s.reasoning,
        urgency: s.urgency || "medium",
        source: s.source || "audience_interest",
        relatedTopics: s.relatedTopics || [],
        confidence: s.confidence || 0.7,
      }));
    }
  } catch (e) {
    console.error("Failed to parse topic suggestions:", e);
  }

  return [];
}

export async function analyzeContentGaps(context: UserContext): Promise<ContentGap[]> {
  const model = getOpenAI();

  if (!context.profile?.targetAudience && !context.profile?.suggestedSegments?.length) {
    return [{
      area: "ICP Definition Required",
      description: "Complete the 'Define Your Audience' step to unlock content gap analysis. This helps the Sidekick understand what your ideal clients care about.",
      suggestedTopics: [],
      priority: "high",
      icpRelevance: "Cannot analyze without ICP data",
    }];
  }

  const icpSegments = context.profile?.suggestedSegments?.filter(s => s.enabled !== false) || [];

  const contextSummary = `
## Target Audience Definition
- Primary Audience: ${context.profile?.targetAudience}
- Value Proposition: ${context.profile?.valueProposition || "Not specified"}
- Industry: ${context.profile?.industry || "Not specified"}

## ICP Segments
${icpSegments.map(s => `- ${s.name}: ${s.description}`).join("\n") || "No segments defined"}

## Topics User Posts About
${context.contentPerformance.topPerformingTopics.join(", ") || "No posts yet"}

## Topics User Researches
${context.researchHistory.recentTopics.join(", ") || "No research yet"}

## Topics Their Audience Engages With
${context.engagementPatterns.topEngagedTopics.join(", ") || "No engagement data"}

## User's Defined Expertise Areas
${context.profile?.signatureTopics?.join(", ") || "None specified"}
${context.sidekickConfig.definedTopics.map(t => t.name).join(", ") || ""}
`;

  const response = await model.invoke([
    new SystemMessage(`You are a B2B content strategist. Analyze the gap between what this professional posts about versus what their target audience likely cares about.

Identify 3-5 content gaps where the user should be creating content but isn't. Focus on:
1. Topics their ICP segments need but aren't covered
2. Areas where competitors likely have content advantage
3. Trending topics in their industry they're missing

For each gap, explain how it connects to their ICP.

Respond with ONLY valid JSON:
{
  "gaps": [
    {
      "area": "brief name of the content gap",
      "description": "why this gap matters for their audience",
      "suggestedTopics": ["specific", "topics", "to research"],
      "priority": "high|medium|low",
      "icpRelevance": "which ICP segment this serves and how"
    }
  ]
}`),
    new HumanMessage(contextSummary),
  ]);

  try {
    const content = response.content.toString();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return (parsed.gaps || []).map((g: any) => ({
        area: g.area,
        description: g.description,
        suggestedTopics: g.suggestedTopics || [],
        priority: g.priority || "medium",
        icpRelevance: g.icpRelevance || "",
      }));
    }
  } catch (e) {
    console.error("Failed to parse content gaps:", e);
  }

  return [];
}

export async function generateResearchRecommendations(
  context: UserContext,
  trendingTopics?: string[]
): Promise<ResearchRecommendation[]> {
  const model = getOpenAI();

  const daysSinceLastResearch = context.researchHistory.lastResearchAt
    ? Math.floor((Date.now() - context.researchHistory.lastResearchAt.getTime()) / (1000 * 60 * 60 * 24))
    : 999;

  const contextSummary = `
## User's Expertise & Topics
- Signature Topics: ${context.profile?.signatureTopics?.join(", ") || "Not defined"}
- Sidekick Topics: ${context.sidekickConfig.definedTopics.map(t => `${t.name} (priority: ${t.priority})`).join(", ") || "None"}

## Target Audience
- Primary: ${context.profile?.targetAudience || "Not specified"}
- ICP Segments: ${context.profile?.suggestedSegments?.map(s => s.name).join(", ") || "None"}

## Current Goal
${context.profile?.currentGoal || "build_authority"}

## Research Status
- Days Since Last Research: ${daysSinceLastResearch}
- Total Briefings Created: ${context.researchHistory.totalBriefings}
- Recent Research Topics: ${context.researchHistory.recentTopics.slice(0, 5).join(", ") || "None"}
- Content Ideas Actually Used: ${context.researchHistory.usedContentIdeas}
- Saved Inspiration Items: ${context.researchHistory.savedInspirationCount}

## Content Performance
- Top Performing Topics: ${context.contentPerformance.topPerformingTopics.join(", ") || "No data"}
- Avg Reactions: ${context.contentPerformance.avgReactions}
- Avg Comments: ${context.contentPerformance.avgComments}

${trendingTopics?.length ? `## Currently Trending in Their Space\n${trendingTopics.join(", ")}` : ""}
`;

  const response = await model.invoke([
    new SystemMessage(`You are a research strategist for LinkedIn thought leaders. Based on the user's profile, research history, and goals, recommend what they should research next and how deep they should go.

Research Types:
- deep_dive: 15-20 min comprehensive research for authoritative, differentiated content
- quick_scan: 5 min quick look at what's trending for timely posts
- monitor: Just keep an eye on this topic for future opportunities

Timing:
- urgent: Topic is hot right now, research and post within 24-48 hours
- this_week: Good topic to cover this week
- when_convenient: Evergreen topic, no rush

Consider:
1. How long since they last researched (${daysSinceLastResearch} days)
2. What topics drove their best engagement
3. Their current goal (${context.profile?.currentGoal || "build_authority"})
4. What they've already covered vs gaps

Suggest 3-5 research recommendations.

Respond with ONLY valid JSON:
{
  "recommendations": [
    {
      "type": "deep_dive|quick_scan|monitor",
      "topic": "specific topic",
      "reasoning": "why research this now, 2-3 sentences",
      "suggestedSources": ["types of sources to check"],
      "timing": "urgent|this_week|when_convenient",
      "estimatedTime": "5 min|15 min|20 min"
    }
  ]
}`),
    new HumanMessage(contextSummary),
  ]);

  try {
    const content = response.content.toString();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return (parsed.recommendations || []).map((r: any) => ({
        type: r.type || "quick_scan",
        topic: r.topic,
        reasoning: r.reasoning,
        suggestedSources: r.suggestedSources || [],
        timing: r.timing || "this_week",
        estimatedTime: r.estimatedTime || "10 min",
      }));
    }
  } catch (e) {
    console.error("Failed to parse research recommendations:", e);
  }

  return [];
}

export async function getSidekickInsights(userId: number): Promise<{
  context: UserContext;
  topicSuggestions: TopicSuggestion[];
  contentGaps: ContentGap[];
  researchRecommendations: ResearchRecommendation[];
}> {
  console.log(`Building Sidekick insights for user ${userId}...`);
  
  const context = await buildUserContext(userId);
  
  const [topicSuggestions, contentGaps, researchRecommendations] = await Promise.all([
    generateTopicSuggestions(context),
    analyzeContentGaps(context),
    generateResearchRecommendations(context),
  ]);

  console.log(`Generated ${topicSuggestions.length} topic suggestions, ${contentGaps.length} content gaps, ${researchRecommendations.length} research recommendations`);

  return {
    context,
    topicSuggestions,
    contentGaps,
    researchRecommendations,
  };
}
