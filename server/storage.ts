import {
  users,
  linkedinAccounts,
  monitoredPosts,
  podMembers,
  podRequests,
  podEngagements,
  userPerformance,
  linkedinConnections,
  linkedinFollowers,
  linkedinSyncState,
  sidekickTopics,
  sidekickProfileCriteria,
  sidekickProfileExamples,
  sidekickPostExamples,
  profileClassifications,
  contentSnapshots,
  topicMetrics,
  agentRuns,
  connectionComments,
  connectionEngagementPatterns,
  engagementAnalysisRuns,
  profileViewers,
  postEngagementTracking,
  engagementLeaderboard,
  postAnalytics,
  growthMetrics,
  contentDrafts,
  type User,
  type InsertUser,
  type LinkedinAccount,
  type InsertLinkedinAccount,
  type MonitoredPost,
  type InsertMonitoredPost,
  type PodMember,
  type InsertPodMember,
  type PodRequest,
  type InsertPodRequest,
  type PodEngagement,
  type InsertPodEngagement,
  type UserPerformance,
  type InsertUserPerformance,
  type LinkedinConnection,
  type InsertLinkedinConnection,
  type LinkedinFollower,
  type InsertLinkedinFollower,
  type LinkedinSyncState,
  type InsertLinkedinSyncState,
  type SidekickTopic,
  type InsertSidekickTopic,
  type SidekickProfileCriteria,
  type InsertSidekickProfileCriteria,
  type SidekickProfileExample,
  type InsertSidekickProfileExample,
  type SidekickPostExample,
  type InsertSidekickPostExample,
  type ProfileClassification,
  type InsertProfileClassification,
  type ContentSnapshot,
  type InsertContentSnapshot,
  type TopicMetric,
  type InsertTopicMetric,
  type AgentRun,
  type InsertAgentRun,
  type ConnectionComment,
  type InsertConnectionComment,
  type ConnectionEngagementPattern,
  type InsertConnectionEngagementPattern,
  type EngagementAnalysisRun,
  type InsertEngagementAnalysisRun,
  type ProfileViewer,
  type InsertProfileViewer,
  type EngagementLeaderboard,
  type InsertEngagementLeaderboard,
  type GrowthMetrics,
  type InsertGrowthMetrics,
  type ContentDraft,
  type InsertContentDraft,
  automationLogs,
  type AutomationLog,
  type InsertAutomationLog,
  scraperSettings,
  type ScraperSettings,
  type InsertScraperSettings,
  discoveryItems,
  type DiscoveryItem,
  type InsertDiscoveryItem,
  userOnboardingProgress,
  type UserOnboardingProgress,
  type InsertUserOnboardingProgress,
  type OnboardingStepId,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getLinkedinAccountsByUserId(userId: number): Promise<LinkedinAccount[]>;
  getLinkedinAccountByUnipileId(unipileAccountId: string): Promise<LinkedinAccount | undefined>;
  createLinkedinAccount(account: InsertLinkedinAccount): Promise<LinkedinAccount>;
  upsertLinkedinAccount(account: InsertLinkedinAccount): Promise<{ account: LinkedinAccount; replaced: LinkedinAccount | null }>;
  updateLinkedinAccountStatus(id: number, status: string): Promise<void>;
  deleteLinkedinAccount(id: number): Promise<void>;
  
  getMonitoredPostsByUserId(userId: number, limit?: number): Promise<MonitoredPost[]>;
  createMonitoredPost(post: InsertMonitoredPost): Promise<MonitoredPost>;
  
  getPodMembers(): Promise<PodMember[]>;
  getPodMemberByUserId(userId: number): Promise<PodMember | undefined>;
  createPodMember(member: InsertPodMember): Promise<PodMember>;
  updatePodMemberScore(id: number, scoreIncrement: number): Promise<void>;
  
  getPodRequests(limit?: number): Promise<Array<PodRequest & { author: PodMember }>>;
  createPodRequest(request: InsertPodRequest): Promise<PodRequest>;
  
  createPodEngagement(engagement: InsertPodEngagement): Promise<PodEngagement>;
  incrementPodRequestEngagement(requestId: number): Promise<void>;
  
  getUserPerformance(userId: number): Promise<UserPerformance | undefined>;
  createUserPerformance(performance: InsertUserPerformance): Promise<UserPerformance>;
  updateUserPerformance(userId: number, updates: Partial<UserPerformance>): Promise<void>;
  addXp(userId: number, xp: number): Promise<void>;

  // LinkedIn Connections
  getConnectionsByAccountId(linkedinAccountId: number, limit?: number, offset?: number): Promise<LinkedinConnection[]>;
  getConnectionsCount(linkedinAccountId: number): Promise<number>;
  upsertConnections(connections: InsertLinkedinConnection[]): Promise<void>;
  markConnectionsInactive(linkedinAccountId: number, activeUrns: string[]): Promise<void>;
  isConnection(linkedinAccountId: number, memberUrn: string, publicIdentifier?: string): Promise<boolean>;

  // LinkedIn Followers
  getFollowersByAccountId(linkedinAccountId: number, limit?: number, offset?: number): Promise<LinkedinFollower[]>;
  getFollowersCount(linkedinAccountId: number): Promise<number>;
  upsertFollowers(followers: InsertLinkedinFollower[]): Promise<void>;
  markFollowersInactive(linkedinAccountId: number, activeUrns: string[]): Promise<void>;
  isFollower(linkedinAccountId: number, memberUrn: string): Promise<boolean>;

  // Sync State
  getSyncState(linkedinAccountId: number): Promise<LinkedinSyncState | undefined>;
  upsertSyncState(syncState: InsertLinkedinSyncState): Promise<LinkedinSyncState>;
  updateSyncState(linkedinAccountId: number, updates: Partial<LinkedinSyncState>): Promise<void>;

  // AI Sidekick - Topics
  getTopicsByUserId(userId: number): Promise<SidekickTopic[]>;
  createTopic(topic: InsertSidekickTopic): Promise<SidekickTopic>;
  updateTopic(id: number, updates: Partial<SidekickTopic>): Promise<void>;
  deleteTopic(id: number): Promise<void>;

  // AI Sidekick - Profile Criteria
  getProfileCriteriaByUserId(userId: number): Promise<SidekickProfileCriteria[]>;
  createProfileCriteria(criteria: InsertSidekickProfileCriteria): Promise<SidekickProfileCriteria>;
  updateProfileCriteria(id: number, updates: Partial<SidekickProfileCriteria>): Promise<void>;
  deleteProfileCriteria(id: number): Promise<void>;

  // AI Sidekick - Profile Examples
  getProfileExamplesByUserId(userId: number): Promise<SidekickProfileExample[]>;
  createProfileExample(example: InsertSidekickProfileExample): Promise<SidekickProfileExample>;
  deleteProfileExample(id: number): Promise<void>;

  // AI Sidekick - Post Examples
  getPostExamplesByUserId(userId: number): Promise<SidekickPostExample[]>;
  createPostExample(example: InsertSidekickPostExample): Promise<SidekickPostExample>;
  deletePostExample(id: number): Promise<void>;

  // Connection Comments
  getConnectionComments(linkedinAccountId: number, memberUrn: string): Promise<ConnectionComment[]>;
  upsertConnectionComments(comments: InsertConnectionComment[]): Promise<void>;
  getConnectionsWithComments(linkedinAccountId: number): Promise<string[]>;

  // Engagement Patterns
  getEngagementPattern(linkedinAccountId: number, memberUrn: string): Promise<ConnectionEngagementPattern | undefined>;
  getEngagementPatterns(linkedinAccountId: number, limit?: number): Promise<ConnectionEngagementPattern[]>;
  upsertEngagementPattern(pattern: InsertConnectionEngagementPattern): Promise<ConnectionEngagementPattern>;

  // Engagement Analysis Runs
  getLatestAnalysisRun(linkedinAccountId: number): Promise<EngagementAnalysisRun | undefined>;
  createAnalysisRun(run: InsertEngagementAnalysisRun): Promise<EngagementAnalysisRun>;
  updateAnalysisRun(id: number, updates: Partial<EngagementAnalysisRun>): Promise<void>;

  // Profile Viewers
  getProfileViewers(linkedinAccountId: number, limit?: number): Promise<ProfileViewer[]>;
  upsertProfileViewer(viewer: InsertProfileViewer): Promise<ProfileViewer>;

  // Engagement Leaderboard
  getEngagementLeaderboard(linkedinAccountId: number, limit?: number): Promise<EngagementLeaderboard[]>;
  upsertEngagementLeaderboard(entry: InsertEngagementLeaderboard): Promise<EngagementLeaderboard>;

  // Growth Metrics
  getGrowthMetrics(linkedinAccountId: number, days?: number): Promise<GrowthMetrics[]>;
  upsertGrowthMetrics(metrics: InsertGrowthMetrics): Promise<GrowthMetrics>;

  // Content Drafts
  getDraftsByUserId(userId: number): Promise<ContentDraft[]>;
  getDraftById(id: number): Promise<ContentDraft | undefined>;
  createDraft(draft: InsertContentDraft): Promise<ContentDraft>;
  updateDraft(id: number, updates: Partial<ContentDraft>): Promise<void>;
  deleteDraft(id: number): Promise<void>;

  // Automation Logs
  getAutomationLogs(userId: number, limit?: number, provider?: string): Promise<AutomationLog[]>;
  createAutomationLog(log: InsertAutomationLog): Promise<AutomationLog>;
  updateAutomationLog(id: number, updates: Partial<AutomationLog>): Promise<void>;

  // Discovery Items Cache
  getDiscoveryItems(userId: number, platform?: string, limit?: number): Promise<DiscoveryItem[]>;
  upsertDiscoveryItems(items: InsertDiscoveryItem[]): Promise<void>;
  getDiscoveryItemsFreshness(userId: number, platform: string): Promise<Date | null>;

  // Onboarding Progress
  getOnboardingProgress(userId: number): Promise<UserOnboardingProgress | undefined>;
  createOrGetOnboardingProgress(userId: number): Promise<UserOnboardingProgress>;
  markOnboardingStepComplete(userId: number, stepId: OnboardingStepId): Promise<UserOnboardingProgress>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getLinkedinAccountsByUserId(userId: number): Promise<LinkedinAccount[]> {
    return await db.select().from(linkedinAccounts).where(eq(linkedinAccounts.userId, userId));
  }

  async getLinkedinAccountByUnipileId(unipileAccountId: string): Promise<LinkedinAccount | undefined> {
    const [account] = await db
      .select()
      .from(linkedinAccounts)
      .where(eq(linkedinAccounts.unipileAccountId, unipileAccountId));
    return account || undefined;
  }

  async createLinkedinAccount(account: InsertLinkedinAccount): Promise<LinkedinAccount> {
    const [newAccount] = await db.insert(linkedinAccounts).values(account).returning();
    return newAccount;
  }

  async upsertLinkedinAccount(account: InsertLinkedinAccount): Promise<{ account: LinkedinAccount; replaced: LinkedinAccount | null }> {
    // First, get any existing account to return as 'replaced' (for disconnecting from Unipile later)
    const existing = await this.getLinkedinAccountsByUserId(account.userId);
    const replaced = existing.length > 0 ? existing[0] : null;
    
    // Use PostgreSQL ON CONFLICT for atomic upsert (race-condition safe)
    const [result] = await db
      .insert(linkedinAccounts)
      .values(account)
      .onConflictDoUpdate({
        target: linkedinAccounts.userId,
        set: {
          unipileAccountId: account.unipileAccountId,
          linkedinUsername: account.linkedinUsername,
          profileUrl: account.profileUrl,
          avatar: account.avatar,
          status: account.status || 'OK',
          connectedAt: new Date(),
        },
      })
      .returning();
    
    return { account: result, replaced };
  }

  async updateLinkedinAccountStatus(id: number, status: string): Promise<void> {
    await db.update(linkedinAccounts).set({ status }).where(eq(linkedinAccounts.id, id));
  }

  async deleteLinkedinAccount(id: number): Promise<void> {
    await db.delete(linkedinAccounts).where(eq(linkedinAccounts.id, id));
  }

  async getMonitoredPostsByUserId(userId: number, limit: number = 50): Promise<MonitoredPost[]> {
    return await db
      .select()
      .from(monitoredPosts)
      .where(eq(monitoredPosts.userId, userId))
      .orderBy(desc(monitoredPosts.postedAt))
      .limit(limit);
  }

  async createMonitoredPost(post: InsertMonitoredPost): Promise<MonitoredPost> {
    const [newPost] = await db.insert(monitoredPosts).values(post).returning();
    return newPost;
  }

  async getPodMembers(): Promise<PodMember[]> {
    return await db.select().from(podMembers).orderBy(desc(podMembers.score));
  }

  async getPodMemberByUserId(userId: number): Promise<PodMember | undefined> {
    const [member] = await db.select().from(podMembers).where(eq(podMembers.userId, userId));
    return member || undefined;
  }

  async createPodMember(member: InsertPodMember): Promise<PodMember> {
    const [newMember] = await db.insert(podMembers).values(member).returning();
    return newMember;
  }

  async updatePodMemberScore(id: number, scoreIncrement: number): Promise<void> {
    const [member] = await db.select().from(podMembers).where(eq(podMembers.id, id));
    if (member) {
      await db
        .update(podMembers)
        .set({ score: member.score + scoreIncrement })
        .where(eq(podMembers.id, id));
    }
  }

  async getPodRequests(limit: number = 20): Promise<Array<PodRequest & { author: PodMember }>> {
    const requests = await db
      .select({
        request: podRequests,
        author: podMembers,
      })
      .from(podRequests)
      .leftJoin(podMembers, eq(podRequests.authorId, podMembers.id))
      .orderBy(desc(podRequests.postedAt))
      .limit(limit);

    return requests.map((r) => ({
      ...r.request,
      author: r.author!,
    }));
  }

  async createPodRequest(request: InsertPodRequest): Promise<PodRequest> {
    const [newRequest] = await db.insert(podRequests).values(request).returning();
    return newRequest;
  }

  async createPodEngagement(engagement: InsertPodEngagement): Promise<PodEngagement> {
    const [newEngagement] = await db.insert(podEngagements).values(engagement).returning();
    return newEngagement;
  }

  async incrementPodRequestEngagement(requestId: number): Promise<void> {
    const [request] = await db.select().from(podRequests).where(eq(podRequests.id, requestId));
    if (request) {
      await db
        .update(podRequests)
        .set({ currentEngagements: request.currentEngagements + 1 })
        .where(eq(podRequests.id, requestId));
    }
  }

  async getUserPerformance(userId: number): Promise<UserPerformance | undefined> {
    const [performance] = await db
      .select()
      .from(userPerformance)
      .where(eq(userPerformance.userId, userId));
    return performance || undefined;
  }

  async createUserPerformance(performance: InsertUserPerformance): Promise<UserPerformance> {
    const [newPerformance] = await db.insert(userPerformance).values(performance).returning();
    return newPerformance;
  }

  async updateUserPerformance(userId: number, updates: Partial<UserPerformance>): Promise<void> {
    await db.update(userPerformance).set(updates).where(eq(userPerformance.userId, userId));
  }

  async addXp(userId: number, xp: number): Promise<void> {
    const [performance] = await db
      .select()
      .from(userPerformance)
      .where(eq(userPerformance.userId, userId));
    
    if (performance) {
      const newTotalXp = performance.totalXp + xp;
      const newLevel = Math.floor(newTotalXp / 1000) + 1;
      
      await db
        .update(userPerformance)
        .set({ 
          totalXp: newTotalXp, 
          level: newLevel,
          lastActivityAt: new Date(),
        })
        .where(eq(userPerformance.userId, userId));
    }
  }

  // LinkedIn Connections
  async getConnectionsByAccountId(linkedinAccountId: number, limit: number = 50, offset: number = 0): Promise<LinkedinConnection[]> {
    return await db
      .select()
      .from(linkedinConnections)
      .where(and(
        eq(linkedinConnections.linkedinAccountId, linkedinAccountId),
        eq(linkedinConnections.isActive, true)
      ))
      .orderBy(desc(linkedinConnections.connectedAt))
      .limit(limit)
      .offset(offset);
  }

  async getConnectionsCount(linkedinAccountId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(linkedinConnections)
      .where(and(
        eq(linkedinConnections.linkedinAccountId, linkedinAccountId),
        eq(linkedinConnections.isActive, true)
      ));
    return result[0]?.count || 0;
  }

  async upsertConnections(connections: InsertLinkedinConnection[]): Promise<void> {
    if (connections.length === 0) return;
    
    for (const connection of connections) {
      await db
        .insert(linkedinConnections)
        .values(connection)
        .onConflictDoUpdate({
          target: [linkedinConnections.linkedinAccountId, linkedinConnections.memberUrn],
          set: {
            firstName: connection.firstName,
            lastName: connection.lastName,
            headline: connection.headline,
            profilePictureUrl: connection.profilePictureUrl,
            publicIdentifier: connection.publicIdentifier,
            publicProfileUrl: connection.publicProfileUrl,
            location: connection.location,
            isActive: true,
            lastSeenAt: new Date(),
            updatedAt: new Date(),
          },
        });
    }
  }

  async markConnectionsInactive(linkedinAccountId: number, activeUrns: string[]): Promise<void> {
    if (activeUrns.length === 0) return;
    
    await db
      .update(linkedinConnections)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(linkedinConnections.linkedinAccountId, linkedinAccountId),
        sql`${linkedinConnections.memberUrn} NOT IN (${sql.join(activeUrns.map(u => sql`${u}`), sql`, `)})`
      ));
  }

  async isConnection(linkedinAccountId: number, memberUrn: string, publicIdentifier?: string): Promise<boolean> {
    if (!memberUrn && !publicIdentifier) return false;
    
    const conditions = [
      eq(linkedinConnections.linkedinAccountId, linkedinAccountId),
      eq(linkedinConnections.isActive, true),
    ];
    
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(linkedinConnections)
      .where(and(
        ...conditions,
        memberUrn 
          ? eq(linkedinConnections.memberUrn, memberUrn)
          : publicIdentifier 
            ? eq(linkedinConnections.publicIdentifier, publicIdentifier)
            : sql`1=0`
      ));
    
    return (result[0]?.count ?? 0) > 0;
  }

  // LinkedIn Followers
  async getFollowersByAccountId(linkedinAccountId: number, limit: number = 50, offset: number = 0): Promise<LinkedinFollower[]> {
    return await db
      .select()
      .from(linkedinFollowers)
      .where(and(
        eq(linkedinFollowers.linkedinAccountId, linkedinAccountId),
        eq(linkedinFollowers.isActive, true)
      ))
      .orderBy(desc(linkedinFollowers.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getFollowersCount(linkedinAccountId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(linkedinFollowers)
      .where(and(
        eq(linkedinFollowers.linkedinAccountId, linkedinAccountId),
        eq(linkedinFollowers.isActive, true)
      ));
    return result[0]?.count || 0;
  }

  async upsertFollowers(followers: InsertLinkedinFollower[]): Promise<void> {
    if (followers.length === 0) return;
    
    for (const follower of followers) {
      await db
        .insert(linkedinFollowers)
        .values(follower)
        .onConflictDoUpdate({
          target: [linkedinFollowers.linkedinAccountId, linkedinFollowers.memberUrn],
          set: {
            name: follower.name,
            headline: follower.headline,
            profilePictureUrl: follower.profilePictureUrl,
            profileUrl: follower.profileUrl,
            isActive: true,
            lastSeenAt: new Date(),
            updatedAt: new Date(),
          },
        });
    }
  }

  async markFollowersInactive(linkedinAccountId: number, activeUrns: string[]): Promise<void> {
    if (activeUrns.length === 0) return;
    
    await db
      .update(linkedinFollowers)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(linkedinFollowers.linkedinAccountId, linkedinAccountId),
        sql`${linkedinFollowers.memberUrn} NOT IN (${sql.join(activeUrns.map(u => sql`${u}`), sql`, `)})`
      ));
  }

  async isFollower(linkedinAccountId: number, memberUrn: string): Promise<boolean> {
    if (!memberUrn) return false;
    
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(linkedinFollowers)
      .where(and(
        eq(linkedinFollowers.linkedinAccountId, linkedinAccountId),
        eq(linkedinFollowers.isActive, true),
        eq(linkedinFollowers.memberUrn, memberUrn)
      ));
    
    return (result[0]?.count ?? 0) > 0;
  }

  // Sync State
  async getSyncState(linkedinAccountId: number): Promise<LinkedinSyncState | undefined> {
    const [state] = await db
      .select()
      .from(linkedinSyncState)
      .where(eq(linkedinSyncState.linkedinAccountId, linkedinAccountId));
    return state || undefined;
  }

  async upsertSyncState(syncState: InsertLinkedinSyncState): Promise<LinkedinSyncState> {
    const [result] = await db
      .insert(linkedinSyncState)
      .values(syncState)
      .onConflictDoUpdate({
        target: [linkedinSyncState.linkedinAccountId],
        set: {
          ...syncState,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  async updateSyncState(linkedinAccountId: number, updates: Partial<LinkedinSyncState>): Promise<void> {
    await db
      .update(linkedinSyncState)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(linkedinSyncState.linkedinAccountId, linkedinAccountId));
  }

  // AI Sidekick - Topics
  async getTopicsByUserId(userId: number): Promise<SidekickTopic[]> {
    return await db
      .select()
      .from(sidekickTopics)
      .where(eq(sidekickTopics.userId, userId))
      .orderBy(desc(sidekickTopics.priority));
  }

  async createTopic(topic: InsertSidekickTopic): Promise<SidekickTopic> {
    const [newTopic] = await db.insert(sidekickTopics).values(topic).returning();
    return newTopic;
  }

  async updateTopic(id: number, updates: Partial<SidekickTopic>): Promise<void> {
    await db
      .update(sidekickTopics)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(sidekickTopics.id, id));
  }

  async deleteTopic(id: number): Promise<void> {
    await db.delete(sidekickTopics).where(eq(sidekickTopics.id, id));
  }

  // AI Sidekick - Profile Criteria
  async getProfileCriteriaByUserId(userId: number): Promise<SidekickProfileCriteria[]> {
    return await db
      .select()
      .from(sidekickProfileCriteria)
      .where(eq(sidekickProfileCriteria.userId, userId))
      .orderBy(desc(sidekickProfileCriteria.weight));
  }

  async createProfileCriteria(criteria: InsertSidekickProfileCriteria): Promise<SidekickProfileCriteria> {
    const [newCriteria] = await db.insert(sidekickProfileCriteria).values(criteria).returning();
    return newCriteria;
  }

  async updateProfileCriteria(id: number, updates: Partial<SidekickProfileCriteria>): Promise<void> {
    await db
      .update(sidekickProfileCriteria)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(sidekickProfileCriteria.id, id));
  }

  async deleteProfileCriteria(id: number): Promise<void> {
    await db.delete(sidekickProfileCriteria).where(eq(sidekickProfileCriteria.id, id));
  }

  // AI Sidekick - Profile Examples
  async getProfileExamplesByUserId(userId: number): Promise<SidekickProfileExample[]> {
    return await db
      .select()
      .from(sidekickProfileExamples)
      .where(eq(sidekickProfileExamples.userId, userId))
      .orderBy(desc(sidekickProfileExamples.createdAt));
  }

  async createProfileExample(example: InsertSidekickProfileExample): Promise<SidekickProfileExample> {
    const [newExample] = await db.insert(sidekickProfileExamples).values(example).returning();
    return newExample;
  }

  async deleteProfileExample(id: number): Promise<void> {
    await db.delete(sidekickProfileExamples).where(eq(sidekickProfileExamples.id, id));
  }

  // AI Sidekick - Post Examples
  async getPostExamplesByUserId(userId: number): Promise<SidekickPostExample[]> {
    return await db
      .select()
      .from(sidekickPostExamples)
      .where(eq(sidekickPostExamples.userId, userId))
      .orderBy(desc(sidekickPostExamples.createdAt));
  }

  async createPostExample(example: InsertSidekickPostExample): Promise<SidekickPostExample> {
    const [newExample] = await db.insert(sidekickPostExamples).values(example).returning();
    return newExample;
  }

  async deletePostExample(id: number): Promise<void> {
    await db.delete(sidekickPostExamples).where(eq(sidekickPostExamples.id, id));
  }

  // Connection Comments
  async getConnectionComments(linkedinAccountId: number, memberUrn: string): Promise<ConnectionComment[]> {
    return await db
      .select()
      .from(connectionComments)
      .where(and(
        eq(connectionComments.linkedinAccountId, linkedinAccountId),
        eq(connectionComments.memberUrn, memberUrn)
      ))
      .orderBy(desc(connectionComments.commentedAt));
  }

  async upsertConnectionComments(comments: InsertConnectionComment[]): Promise<void> {
    if (comments.length === 0) return;
    
    for (const comment of comments) {
      await db
        .insert(connectionComments)
        .values(comment)
        .onConflictDoUpdate({
          target: [connectionComments.linkedinAccountId, connectionComments.memberUrn, connectionComments.commentId],
          set: {
            postContent: comment.postContent,
            postAuthorName: comment.postAuthorName,
            commentText: comment.commentText,
            fetchedAt: new Date(),
          },
        });
    }
  }

  async getConnectionsWithComments(linkedinAccountId: number): Promise<string[]> {
    const result = await db
      .selectDistinct({ memberUrn: connectionComments.memberUrn })
      .from(connectionComments)
      .where(eq(connectionComments.linkedinAccountId, linkedinAccountId));
    return result.map(r => r.memberUrn);
  }

  // Engagement Patterns
  async getEngagementPattern(linkedinAccountId: number, memberUrn: string): Promise<ConnectionEngagementPattern | undefined> {
    const [pattern] = await db
      .select()
      .from(connectionEngagementPatterns)
      .where(and(
        eq(connectionEngagementPatterns.linkedinAccountId, linkedinAccountId),
        eq(connectionEngagementPatterns.memberUrn, memberUrn)
      ));
    return pattern || undefined;
  }

  async getEngagementPatterns(linkedinAccountId: number, limit: number = 50): Promise<ConnectionEngagementPattern[]> {
    return await db
      .select()
      .from(connectionEngagementPatterns)
      .where(eq(connectionEngagementPatterns.linkedinAccountId, linkedinAccountId))
      .orderBy(desc(connectionEngagementPatterns.engagementScore))
      .limit(limit);
  }

  async upsertEngagementPattern(pattern: InsertConnectionEngagementPattern): Promise<ConnectionEngagementPattern> {
    const [result] = await db
      .insert(connectionEngagementPatterns)
      .values(pattern)
      .onConflictDoUpdate({
        target: [connectionEngagementPatterns.linkedinAccountId, connectionEngagementPatterns.memberUrn],
        set: {
          topics: pattern.topics,
          industries: pattern.industries,
          contentTypes: pattern.contentTypes,
          engagementFrequency: pattern.engagementFrequency,
          avgCommentLength: pattern.avgCommentLength,
          commentCount: pattern.commentCount,
          engagementScore: pattern.engagementScore,
          summary: pattern.summary,
          lastAnalyzedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // Engagement Analysis Runs
  async getLatestAnalysisRun(linkedinAccountId: number): Promise<EngagementAnalysisRun | undefined> {
    const [run] = await db
      .select()
      .from(engagementAnalysisRuns)
      .where(eq(engagementAnalysisRuns.linkedinAccountId, linkedinAccountId))
      .orderBy(desc(engagementAnalysisRuns.startedAt))
      .limit(1);
    return run || undefined;
  }

  async createAnalysisRun(run: InsertEngagementAnalysisRun): Promise<EngagementAnalysisRun> {
    const [newRun] = await db.insert(engagementAnalysisRuns).values(run).returning();
    return newRun;
  }

  async updateAnalysisRun(id: number, updates: Partial<EngagementAnalysisRun>): Promise<void> {
    await db
      .update(engagementAnalysisRuns)
      .set(updates)
      .where(eq(engagementAnalysisRuns.id, id));
  }

  // Profile Viewers
  async getProfileViewers(linkedinAccountId: number, limit: number = 50): Promise<ProfileViewer[]> {
    return await db
      .select()
      .from(profileViewers)
      .where(eq(profileViewers.linkedinAccountId, linkedinAccountId))
      .orderBy(desc(profileViewers.viewedAt))
      .limit(limit);
  }

  async upsertProfileViewer(viewer: InsertProfileViewer): Promise<ProfileViewer> {
    const [result] = await db
      .insert(profileViewers)
      .values(viewer)
      .onConflictDoUpdate({
        target: [profileViewers.linkedinAccountId, profileViewers.viewerUrn],
        set: {
          viewerName: viewer.viewerName,
          viewerHeadline: viewer.viewerHeadline,
          viewerProfileUrl: viewer.viewerProfileUrl,
          viewerAvatar: viewer.viewerAvatar,
          viewerCompany: viewer.viewerCompany,
          viewedAt: viewer.viewedAt || new Date(),
        },
      })
      .returning();
    return result;
  }

  // Engagement Leaderboard
  async getEngagementLeaderboard(linkedinAccountId: number, limit: number = 20): Promise<EngagementLeaderboard[]> {
    return await db
      .select()
      .from(engagementLeaderboard)
      .where(eq(engagementLeaderboard.linkedinAccountId, linkedinAccountId))
      .orderBy(desc(engagementLeaderboard.engagementScore))
      .limit(limit);
  }

  async upsertEngagementLeaderboard(entry: InsertEngagementLeaderboard): Promise<EngagementLeaderboard> {
    const [result] = await db
      .insert(engagementLeaderboard)
      .values(entry)
      .onConflictDoUpdate({
        target: [engagementLeaderboard.linkedinAccountId, engagementLeaderboard.connectionUrn],
        set: {
          connectionName: entry.connectionName,
          connectionHeadline: entry.connectionHeadline,
          connectionAvatar: entry.connectionAvatar,
          likesGiven: sql`${engagementLeaderboard.likesGiven} + ${entry.likesGiven || 0}`,
          commentsGiven: sql`${engagementLeaderboard.commentsGiven} + ${entry.commentsGiven || 0}`,
          sharesGiven: sql`${engagementLeaderboard.sharesGiven} + ${entry.sharesGiven || 0}`,
          totalEngagements: sql`${engagementLeaderboard.totalEngagements} + ${entry.totalEngagements || 0}`,
          engagementScore: sql`${engagementLeaderboard.engagementScore} + ${entry.engagementScore || 0}`,
          lastEngagedAt: entry.lastEngagedAt || new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // Growth Metrics
  async getGrowthMetrics(linkedinAccountId: number, days: number = 30): Promise<GrowthMetrics[]> {
    return await db
      .select()
      .from(growthMetrics)
      .where(eq(growthMetrics.linkedinAccountId, linkedinAccountId))
      .orderBy(desc(growthMetrics.date))
      .limit(days);
  }

  async upsertGrowthMetrics(metrics: InsertGrowthMetrics): Promise<GrowthMetrics> {
    const [result] = await db
      .insert(growthMetrics)
      .values(metrics)
      .onConflictDoUpdate({
        target: [growthMetrics.linkedinAccountId, growthMetrics.date],
        set: {
          followers: metrics.followers,
          connections: metrics.connections,
          profileViews: metrics.profileViews,
          searchAppearances: metrics.searchAppearances,
          postImpressions: metrics.postImpressions,
        },
      })
      .returning();
    return result;
  }

  // Content Drafts
  async getDraftsByUserId(userId: number): Promise<ContentDraft[]> {
    return await db
      .select()
      .from(contentDrafts)
      .where(eq(contentDrafts.userId, userId))
      .orderBy(desc(contentDrafts.createdAt));
  }

  async getDraftById(id: number): Promise<ContentDraft | undefined> {
    const [draft] = await db
      .select()
      .from(contentDrafts)
      .where(eq(contentDrafts.id, id));
    return draft;
  }

  async createDraft(draft: InsertContentDraft): Promise<ContentDraft> {
    const [result] = await db.insert(contentDrafts).values(draft).returning();
    return result;
  }

  async updateDraft(id: number, updates: Partial<ContentDraft>): Promise<void> {
    await db
      .update(contentDrafts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(contentDrafts.id, id));
  }

  async deleteDraft(id: number): Promise<void> {
    await db.delete(contentDrafts).where(eq(contentDrafts.id, id));
  }

  // Automation Logs
  async getAutomationLogs(userId: number, limit: number = 50, provider?: string): Promise<AutomationLog[]> {
    if (provider) {
      return await db
        .select()
        .from(automationLogs)
        .where(and(eq(automationLogs.userId, userId), eq(automationLogs.provider, provider)))
        .orderBy(desc(automationLogs.startedAt))
        .limit(limit);
    }
    return await db
      .select()
      .from(automationLogs)
      .where(eq(automationLogs.userId, userId))
      .orderBy(desc(automationLogs.startedAt))
      .limit(limit);
  }

  async createAutomationLog(log: InsertAutomationLog): Promise<AutomationLog> {
    const [result] = await db.insert(automationLogs).values(log).returning();
    return result;
  }

  async updateAutomationLog(id: number, updates: Partial<AutomationLog>): Promise<void> {
    await db
      .update(automationLogs)
      .set(updates)
      .where(eq(automationLogs.id, id));
  }

  // Scraper Settings
  async getScraperSettings(userId: number): Promise<ScraperSettings | undefined> {
    const [settings] = await db
      .select()
      .from(scraperSettings)
      .where(eq(scraperSettings.userId, userId));
    return settings;
  }

  async upsertScraperSettings(userId: number, updates: Partial<InsertScraperSettings>): Promise<ScraperSettings> {
    const [result] = await db
      .insert(scraperSettings)
      .values({ userId, ...updates })
      .onConflictDoUpdate({
        target: scraperSettings.userId,
        set: { ...updates, updatedAt: new Date() },
      })
      .returning();
    return result;
  }

  // Discovery Items Cache
  async getDiscoveryItems(userId: number, platform?: string, limit: number = 100): Promise<DiscoveryItem[]> {
    if (platform) {
      return await db
        .select()
        .from(discoveryItems)
        .where(and(eq(discoveryItems.userId, userId), eq(discoveryItems.platform, platform)))
        .orderBy(desc(discoveryItems.fetchedAt))
        .limit(limit);
    }
    return await db
      .select()
      .from(discoveryItems)
      .where(eq(discoveryItems.userId, userId))
      .orderBy(desc(discoveryItems.fetchedAt))
      .limit(limit);
  }

  async upsertDiscoveryItems(items: InsertDiscoveryItem[]): Promise<void> {
    if (items.length === 0) return;
    
    for (const item of items) {
      await db
        .insert(discoveryItems)
        .values(item)
        .onConflictDoUpdate({
          target: [discoveryItems.userId, discoveryItems.externalId, discoveryItems.platform],
          set: {
            title: item.title,
            content: item.content,
            authorName: item.authorName,
            thumbnailUrl: item.thumbnailUrl,
            reactionCount: item.reactionCount,
            commentCount: item.commentCount,
            matchedTopics: item.matchedTopics,
            matchedKeywords: item.matchedKeywords,
            relevanceScore: item.relevanceScore,
            fetchedAt: new Date(),
          },
        });
    }
  }

  async getDiscoveryItemsFreshness(userId: number, platform: string): Promise<Date | null> {
    const [latest] = await db
      .select({ fetchedAt: discoveryItems.fetchedAt })
      .from(discoveryItems)
      .where(and(eq(discoveryItems.userId, userId), eq(discoveryItems.platform, platform)))
      .orderBy(desc(discoveryItems.fetchedAt))
      .limit(1);
    return latest?.fetchedAt || null;
  }

  async getOnboardingProgress(userId: number): Promise<UserOnboardingProgress | undefined> {
    const [progress] = await db
      .select()
      .from(userOnboardingProgress)
      .where(eq(userOnboardingProgress.userId, userId));
    return progress;
  }

  async createOrGetOnboardingProgress(userId: number): Promise<UserOnboardingProgress> {
    const existing = await this.getOnboardingProgress(userId);
    if (existing) return existing;
    
    const [created] = await db
      .insert(userOnboardingProgress)
      .values({ userId })
      .returning();
    return created;
  }

  async markOnboardingStepComplete(userId: number, stepId: OnboardingStepId): Promise<UserOnboardingProgress> {
    const progress = await this.createOrGetOnboardingProgress(userId);
    
    const stepFieldMap: Record<OnboardingStepId, keyof UserOnboardingProgress> = {
      connect_linkedin: "linkedInConnectedAt",
      analyze_profile: "profileAnalyzedAt",
      complete_icp: "icpCompletedAt",
      discover_content: "contentDiscoveredAt",
      first_engagement: "firstEngagementAt",
    };
    
    const fieldToUpdate = stepFieldMap[stepId];
    if (!fieldToUpdate || progress[fieldToUpdate]) {
      return progress;
    }
    
    const [updated] = await db
      .update(userOnboardingProgress)
      .set({ 
        [fieldToUpdate]: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userOnboardingProgress.userId, userId))
      .returning();
    
    return updated;
  }
}

export const storage = new DatabaseStorage();
