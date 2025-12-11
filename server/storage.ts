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

  // LinkedIn Followers
  getFollowersByAccountId(linkedinAccountId: number, limit?: number, offset?: number): Promise<LinkedinFollower[]>;
  getFollowersCount(linkedinAccountId: number): Promise<number>;
  upsertFollowers(followers: InsertLinkedinFollower[]): Promise<void>;
  markFollowersInactive(linkedinAccountId: number, activeUrns: string[]): Promise<void>;

  // Sync State
  getSyncState(linkedinAccountId: number): Promise<LinkedinSyncState | undefined>;
  upsertSyncState(syncState: InsertLinkedinSyncState): Promise<LinkedinSyncState>;
  updateSyncState(linkedinAccountId: number, updates: Partial<LinkedinSyncState>): Promise<void>;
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
}

export const storage = new DatabaseStorage();
