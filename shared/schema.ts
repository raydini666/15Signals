import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb, serial, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const linkedinAccounts = pgTable("linkedin_accounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  unipileAccountId: text("unipile_account_id").notNull().unique(),
  linkedinUsername: text("linkedin_username").notNull(),
  profileUrl: text("profile_url"),
  avatar: text("avatar"),
  status: text("status").notNull().default("OK"),
  connectedAt: timestamp("connected_at").defaultNow().notNull(),
});

export const monitoredPosts = pgTable("monitored_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  postUrl: text("post_url").notNull(),
  authorName: text("author_name").notNull(),
  authorTitle: text("author_title"),
  content: text("content").notNull(),
  strategicFit: integer("strategic_fit").notNull(),
  discProfile: text("disc_profile").notNull(),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  likes: integer("likes").notNull().default(0),
  comments: integer("comments").notNull().default(0),
  shares: integer("shares").notNull().default(0),
  postedAt: timestamp("posted_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const podMembers = pgTable("pod_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  avatar: text("avatar"),
  score: integer("score").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  expertise: text("expertise").array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const podRequests = pgTable("pod_requests", {
  id: serial("id").primaryKey(),
  authorId: integer("author_id").notNull().references(() => podMembers.id, { onDelete: "cascade" }),
  postUrl: text("post_url").notNull(),
  content: text("content").notNull(),
  engagementGoal: text("engagement_goal").notNull(),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  maxEngagements: integer("max_engagements").notNull().default(10),
  currentEngagements: integer("current_engagements").notNull().default(0),
  postedAt: timestamp("posted_at").defaultNow().notNull(),
});

export const podEngagements = pgTable("pod_engagements", {
  id: serial("id").primaryKey(),
  requestId: integer("request_id").notNull().references(() => podRequests.id, { onDelete: "cascade" }),
  memberId: integer("member_id").notNull().references(() => podMembers.id, { onDelete: "cascade" }),
  engagementType: text("engagement_type").notNull(),
  xpEarned: integer("xp_earned").notNull().default(50),
  engagedAt: timestamp("engaged_at").defaultNow().notNull(),
});

export const userPerformance = pgTable("user_performance", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  totalXp: integer("total_xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  badges: jsonb("badges").notNull().default(sql`'[]'::jsonb`),
  postsAnalyzed: integer("posts_analyzed").notNull().default(0),
  engagementsGiven: integer("engagements_given").notNull().default(0),
  engagementsReceived: integer("engagements_received").notNull().default(0),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastActivityAt: timestamp("last_activity_at"),
});

export const linkedinConnections = pgTable("linkedin_connections", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn").notNull(),
  memberId: text("member_id"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  headline: text("headline"),
  profilePictureUrl: text("profile_picture_url"),
  publicIdentifier: text("public_identifier"),
  publicProfileUrl: text("public_profile_url"),
  location: text("location"),
  connectionUrn: text("connection_urn"),
  connectedAt: timestamp("connected_at"),
  isActive: boolean("is_active").notNull().default(true),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("linkedin_connections_account_member_idx").on(table.linkedinAccountId, table.memberUrn),
]);

export const linkedinFollowers = pgTable("linkedin_followers", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn").notNull(),
  memberId: text("member_id"),
  name: text("name"),
  headline: text("headline"),
  profilePictureUrl: text("profile_picture_url"),
  profileUrl: text("profile_url"),
  isActive: boolean("is_active").notNull().default(true),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("linkedin_followers_account_member_idx").on(table.linkedinAccountId, table.memberUrn),
]);

export const linkedinSyncState = pgTable("linkedin_sync_state", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }).unique(),
  connectionsCursor: text("connections_cursor"),
  followersCursor: text("followers_cursor"),
  connectionsLastFullSync: timestamp("connections_last_full_sync"),
  followersLastFullSync: timestamp("followers_last_full_sync"),
  connectionsCount: integer("connections_count").default(0),
  followersCount: integer("followers_count").default(0),
  syncInProgress: boolean("sync_in_progress").default(false),
  lastSyncStartedAt: timestamp("last_sync_started_at"),
  lastSyncCompletedAt: timestamp("last_sync_completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  linkedinAccounts: many(linkedinAccounts),
  monitoredPosts: many(monitoredPosts),
  performance: one(userPerformance),
}));

export const linkedinAccountsRelations = relations(linkedinAccounts, ({ one, many }) => ({
  user: one(users, {
    fields: [linkedinAccounts.userId],
    references: [users.id],
  }),
  monitoredPosts: many(monitoredPosts),
  connections: many(linkedinConnections),
  followers: many(linkedinFollowers),
  syncState: one(linkedinSyncState),
}));

export const linkedinConnectionsRelations = relations(linkedinConnections, ({ one }) => ({
  linkedinAccount: one(linkedinAccounts, {
    fields: [linkedinConnections.linkedinAccountId],
    references: [linkedinAccounts.id],
  }),
}));

export const linkedinFollowersRelations = relations(linkedinFollowers, ({ one }) => ({
  linkedinAccount: one(linkedinAccounts, {
    fields: [linkedinFollowers.linkedinAccountId],
    references: [linkedinAccounts.id],
  }),
}));

export const linkedinSyncStateRelations = relations(linkedinSyncState, ({ one }) => ({
  linkedinAccount: one(linkedinAccounts, {
    fields: [linkedinSyncState.linkedinAccountId],
    references: [linkedinAccounts.id],
  }),
}));

export const monitoredPostsRelations = relations(monitoredPosts, ({ one }) => ({
  user: one(users, {
    fields: [monitoredPosts.userId],
    references: [users.id],
  }),
  linkedinAccount: one(linkedinAccounts, {
    fields: [monitoredPosts.linkedinAccountId],
    references: [linkedinAccounts.id],
  }),
}));

export const podMembersRelations = relations(podMembers, ({ one, many }) => ({
  user: one(users, {
    fields: [podMembers.userId],
    references: [users.id],
  }),
  requests: many(podRequests),
  engagements: many(podEngagements),
}));

export const podRequestsRelations = relations(podRequests, ({ one, many }) => ({
  author: one(podMembers, {
    fields: [podRequests.authorId],
    references: [podMembers.id],
  }),
  engagements: many(podEngagements),
}));

export const podEngagementsRelations = relations(podEngagements, ({ one }) => ({
  request: one(podRequests, {
    fields: [podEngagements.requestId],
    references: [podRequests.id],
  }),
  member: one(podMembers, {
    fields: [podEngagements.memberId],
    references: [podMembers.id],
  }),
}));

export const userPerformanceRelations = relations(userPerformance, ({ one }) => ({
  user: one(users, {
    fields: [userPerformance.userId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertLinkedinAccountSchema = createInsertSchema(linkedinAccounts).omit({ id: true, connectedAt: true });
export const insertMonitoredPostSchema = createInsertSchema(monitoredPosts).omit({ id: true, createdAt: true });
export const insertPodMemberSchema = createInsertSchema(podMembers).omit({ id: true, createdAt: true });
export const insertPodRequestSchema = createInsertSchema(podRequests).omit({ id: true, postedAt: true });
export const insertPodEngagementSchema = createInsertSchema(podEngagements).omit({ id: true, engagedAt: true });
export const insertUserPerformanceSchema = createInsertSchema(userPerformance).omit({ id: true });
export const insertLinkedinConnectionSchema = createInsertSchema(linkedinConnections).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLinkedinFollowerSchema = createInsertSchema(linkedinFollowers).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLinkedinSyncStateSchema = createInsertSchema(linkedinSyncState).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertLinkedinAccount = z.infer<typeof insertLinkedinAccountSchema>;
export type LinkedinAccount = typeof linkedinAccounts.$inferSelect;
export type InsertMonitoredPost = z.infer<typeof insertMonitoredPostSchema>;
export type MonitoredPost = typeof monitoredPosts.$inferSelect;
export type InsertPodMember = z.infer<typeof insertPodMemberSchema>;
export type PodMember = typeof podMembers.$inferSelect;
export type InsertPodRequest = z.infer<typeof insertPodRequestSchema>;
export type PodRequest = typeof podRequests.$inferSelect;
export type InsertPodEngagement = z.infer<typeof insertPodEngagementSchema>;
export type PodEngagement = typeof podEngagements.$inferSelect;
export type InsertUserPerformance = z.infer<typeof insertUserPerformanceSchema>;
export type UserPerformance = typeof userPerformance.$inferSelect;
export type InsertLinkedinConnection = z.infer<typeof insertLinkedinConnectionSchema>;
export type LinkedinConnection = typeof linkedinConnections.$inferSelect;
export type InsertLinkedinFollower = z.infer<typeof insertLinkedinFollowerSchema>;
export type LinkedinFollower = typeof linkedinFollowers.$inferSelect;
export type InsertLinkedinSyncState = z.infer<typeof insertLinkedinSyncStateSchema>;
export type LinkedinSyncState = typeof linkedinSyncState.$inferSelect;
