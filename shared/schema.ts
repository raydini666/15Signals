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
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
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
  funnelStage: text("funnel_stage").notNull().default("cold"),
  engagementCount: integer("engagement_count").notNull().default(0),
  lastEngagedAt: timestamp("last_engaged_at"),
  notes: text("notes"),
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
  publicIdentifier: text("public_identifier"),
  isActive: boolean("is_active").notNull().default(true),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  funnelStage: text("funnel_stage").notNull().default("cold"),
  engagementCount: integer("engagement_count").notNull().default(0),
  lastEngagedAt: timestamp("last_engaged_at"),
  notes: text("notes"),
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

// AI Sidekick - Training & Classification Tables

// Training topics - What topics/themes the user cares about
export const sidekickTopics = pgTable("sidekick_topics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  keywords: text("keywords").array().notNull().default(sql`'{}'::text[]`),
  description: text("description"),
  priority: integer("priority").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Profile criteria - What makes someone a good fit
export const sidekickProfileCriteria = pgTable("sidekick_profile_criteria", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  titleKeywords: text("title_keywords").array().notNull().default(sql`'{}'::text[]`),
  industryKeywords: text("industry_keywords").array().notNull().default(sql`'{}'::text[]`),
  companyKeywords: text("company_keywords").array().notNull().default(sql`'{}'::text[]`),
  headlineKeywords: text("headline_keywords").array().notNull().default(sql`'{}'::text[]`),
  excludeKeywords: text("exclude_keywords").array().notNull().default(sql`'{}'::text[]`),
  weight: integer("weight").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Example profiles - Positive/negative training samples
export const sidekickProfileExamples = pgTable("sidekick_profile_examples", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn"),
  name: text("name").notNull(),
  headline: text("headline"),
  isPositive: boolean("is_positive").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Example posts - Positive/negative content training samples
export const sidekickPostExamples = pgTable("sidekick_post_examples", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  postUrl: text("post_url"),
  content: text("content").notNull(),
  authorName: text("author_name"),
  isPositive: boolean("is_positive").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Profile classifications - AI analysis results for each profile
export const profileClassifications = pgTable("profile_classifications", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn").notNull(),
  fitScore: integer("fit_score").notNull().default(0),
  opportunityScore: integer("opportunity_score").notNull().default(0),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  rationale: text("rationale"),
  suggestedActions: text("suggested_actions").array().notNull().default(sql`'{}'::text[]`),
  isManualOverride: boolean("is_manual_override").notNull().default(false),
  classifiedAt: timestamp("classified_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("profile_classifications_account_member_idx").on(table.linkedinAccountId, table.memberUrn),
]);

// Content snapshots - Posts from connections for analysis
export const contentSnapshots = pgTable("content_snapshots", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn").notNull(),
  postId: text("post_id").notNull(),
  postUrl: text("post_url"),
  content: text("content").notNull(),
  likes: integer("likes").notNull().default(0),
  comments: integer("comments").notNull().default(0),
  shares: integer("shares").notNull().default(0),
  postedAt: timestamp("posted_at"),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  relevanceScore: integer("relevance_score"),
  isOpportunity: boolean("is_opportunity").notNull().default(false),
  opportunityReason: text("opportunity_reason"),
  fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("content_snapshots_post_idx").on(table.linkedinAccountId, table.postId),
]);

// Topic metrics - Trending topic tracking
export const topicMetrics = pgTable("topic_metrics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  topicName: text("topic_name").notNull(),
  postCount7d: integer("post_count_7d").notNull().default(0),
  postCount30d: integer("post_count_30d").notNull().default(0),
  engagementTotal7d: integer("engagement_total_7d").notNull().default(0),
  engagementTotal30d: integer("engagement_total_30d").notNull().default(0),
  trendDirection: text("trend_direction").notNull().default("stable"),
  isEmerging: boolean("is_emerging").notNull().default(false),
  lastCalculatedAt: timestamp("last_calculated_at").defaultNow().notNull(),
});

// AI agent runs - Audit trail for AI operations
export const agentRuns = pgTable("agent_runs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  runType: text("run_type").notNull(),
  itemsProcessed: integer("items_processed").notNull().default(0),
  tokensUsed: integer("tokens_used").notNull().default(0),
  modelUsed: text("model_used"),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// Connection comments - Cached comments made by connections on other posts
export const connectionComments = pgTable("connection_comments", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn").notNull(),
  commentId: text("comment_id").notNull(),
  postId: text("post_id"),
  postAuthorName: text("post_author_name"),
  postContent: text("post_content"),
  commentText: text("comment_text").notNull(),
  commentedAt: timestamp("commented_at"),
  fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("connection_comments_idx").on(table.linkedinAccountId, table.memberUrn, table.commentId),
]);

// Connection engagement patterns - AI-analyzed patterns for each connection
export const connectionEngagementPatterns = pgTable("connection_engagement_patterns", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  memberUrn: text("member_urn").notNull(),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  industries: text("industries").array().notNull().default(sql`'{}'::text[]`),
  contentTypes: text("content_types").array().notNull().default(sql`'{}'::text[]`),
  engagementFrequency: text("engagement_frequency"),
  avgCommentLength: integer("avg_comment_length"),
  commentCount: integer("comment_count").notNull().default(0),
  engagementScore: integer("engagement_score").notNull().default(0),
  summary: text("summary"),
  lastAnalyzedAt: timestamp("last_analyzed_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("connection_engagement_patterns_idx").on(table.linkedinAccountId, table.memberUrn),
]);

// Engagement analysis runs - Track batch analysis progress
export const engagementAnalysisRuns = pgTable("engagement_analysis_runs", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  totalConnections: integer("total_connections").notNull().default(0),
  processedConnections: integer("processed_connections").notNull().default(0),
  failedConnections: integer("failed_connections").notNull().default(0),
  currentMemberUrn: text("current_member_urn"),
  error: text("error"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// Profile enrichment tracking - Track monthly enrichment usage (500/month limit)
export const profileEnrichments = pgTable("profile_enrichments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  targetMemberUrn: text("target_member_urn").notNull(),
  targetName: text("target_name"),
  enrichedData: text("enriched_data"),
  engagementTimeline: text("engagement_timeline"), // Stores reactions/engagements from Apify
  status: text("status").notNull().default("pending"),
  enrichedAt: timestamp("enriched_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("profile_enrichments_idx").on(table.linkedinAccountId, table.targetMemberUrn),
]);

export const usersRelations = relations(users, ({ one, many }) => ({
  linkedinAccounts: many(linkedinAccounts),
  monitoredPosts: many(monitoredPosts),
  performance: one(userPerformance),
  sidekickTopics: many(sidekickTopics),
  sidekickProfileCriteria: many(sidekickProfileCriteria),
  sidekickProfileExamples: many(sidekickProfileExamples),
  sidekickPostExamples: many(sidekickPostExamples),
  topicMetrics: many(topicMetrics),
  agentRuns: many(agentRuns),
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

// API Usage Tracking for Unipile/LinkedIn limits
export const apiUsageTracking = pgTable("api_usage_tracking", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  count: integer("count").notNull().default(1),
  date: text("date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("api_usage_account_action_date_idx").on(table.linkedinAccountId, table.action, table.date),
]);

export const insertApiUsageTrackingSchema = createInsertSchema(apiUsageTracking).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertApiUsageTracking = z.infer<typeof insertApiUsageTrackingSchema>;
export type ApiUsageTracking = typeof apiUsageTracking.$inferSelect;

// Profile Viewers - who viewed my LinkedIn profile
export const profileViewers = pgTable("profile_viewers", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  viewerUrn: text("viewer_urn").notNull(),
  viewerName: text("viewer_name"),
  viewerHeadline: text("viewer_headline"),
  viewerProfileUrl: text("viewer_profile_url"),
  viewerAvatar: text("viewer_avatar"),
  viewerCompany: text("viewer_company"),
  viewedAt: timestamp("viewed_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("profile_viewers_account_viewer_idx").on(table.linkedinAccountId, table.viewerUrn),
]);

// Engagement Tracking - track who engages with your posts
export const postEngagementTracking = pgTable("post_engagement_tracking", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  postId: text("post_id").notNull(),
  engagerUrn: text("engager_urn").notNull(),
  engagerName: text("engager_name"),
  engagerHeadline: text("engager_headline"),
  engagerAvatar: text("engager_avatar"),
  engagementType: text("engagement_type").notNull(),
  engagedAt: timestamp("engaged_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Engagement Leaderboard - aggregated engagement scores per connection
export const engagementLeaderboard = pgTable("engagement_leaderboard", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  connectionUrn: text("connection_urn").notNull(),
  connectionName: text("connection_name"),
  connectionHeadline: text("connection_headline"),
  connectionAvatar: text("connection_avatar"),
  likesGiven: integer("likes_given").notNull().default(0),
  commentsGiven: integer("comments_given").notNull().default(0),
  sharesGiven: integer("shares_given").notNull().default(0),
  totalEngagements: integer("total_engagements").notNull().default(0),
  engagementScore: integer("engagement_score").notNull().default(0),
  lastEngagedAt: timestamp("last_engaged_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("engagement_leaderboard_account_connection_idx").on(table.linkedinAccountId, table.connectionUrn),
]);

// Post Analytics - detailed analytics for each post
export const postAnalytics = pgTable("post_analytics", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  postId: text("post_id").notNull(),
  postUrl: text("post_url"),
  postContent: text("post_content"),
  postType: text("post_type"),
  impressions: integer("impressions").notNull().default(0),
  uniqueViews: integer("unique_views").notNull().default(0),
  reactions: integer("reactions").notNull().default(0),
  comments: integer("comments").notNull().default(0),
  shares: integer("shares").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  engagementRate: text("engagement_rate"),
  postedAt: timestamp("posted_at"),
  fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("post_analytics_account_post_idx").on(table.linkedinAccountId, table.postId),
]);

// Growth Metrics - daily snapshots of account growth
export const growthMetrics = pgTable("growth_metrics", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  followers: integer("followers").notNull().default(0),
  connections: integer("connections").notNull().default(0),
  profileViews: integer("profile_views").notNull().default(0),
  searchAppearances: integer("search_appearances").notNull().default(0),
  postImpressions: integer("post_impressions").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("growth_metrics_account_date_idx").on(table.linkedinAccountId, table.date),
]);

export const insertProfileViewerSchema = createInsertSchema(profileViewers).omit({ id: true, createdAt: true });
export const insertPostEngagementTrackingSchema = createInsertSchema(postEngagementTracking).omit({ id: true, createdAt: true });
export const insertEngagementLeaderboardSchema = createInsertSchema(engagementLeaderboard).omit({ id: true, updatedAt: true });
export const insertPostAnalyticsSchema = createInsertSchema(postAnalytics).omit({ id: true, fetchedAt: true });
export const insertGrowthMetricsSchema = createInsertSchema(growthMetrics).omit({ id: true, createdAt: true });

export type InsertProfileViewer = z.infer<typeof insertProfileViewerSchema>;
export type ProfileViewer = typeof profileViewers.$inferSelect;
export type InsertPostEngagementTracking = z.infer<typeof insertPostEngagementTrackingSchema>;
export type PostEngagementTracking = typeof postEngagementTracking.$inferSelect;
export type InsertEngagementLeaderboard = z.infer<typeof insertEngagementLeaderboardSchema>;
export type EngagementLeaderboard = typeof engagementLeaderboard.$inferSelect;
export type InsertPostAnalytics = z.infer<typeof insertPostAnalyticsSchema>;
export type PostAnalytics = typeof postAnalytics.$inferSelect;
export type InsertGrowthMetrics = z.infer<typeof insertGrowthMetricsSchema>;
export type GrowthMetrics = typeof growthMetrics.$inferSelect;

// Trending Content - discovered content from web search, social, and newsletters
export const trendingContent = pgTable("trending_content", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  source: text("source").notNull(), // 'web_search', 'linkedin', 'reddit', 'quora', 'newsletter'
  sourceUrl: text("source_url"),
  title: text("title"),
  content: text("content").notNull(),
  authorName: text("author_name"),
  authorUrl: text("author_url"),
  thumbnailUrl: text("thumbnail_url"),
  publishedAt: timestamp("published_at"),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  relevanceScore: integer("relevance_score").notNull().default(0),
  engagementScore: integer("engagement_score").notNull().default(0),
  likes: integer("likes").notNull().default(0),
  comments: integer("comments").notNull().default(0),
  shares: integer("shares").notNull().default(0),
  velocity: text("velocity"), // 'rising', 'stable', 'declining'
  clusterId: text("cluster_id"), // for grouping similar topics
  isRead: boolean("is_read").notNull().default(false),
  isSaved: boolean("is_saved").notNull().default(false),
  fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
});

export const insertTrendingContentSchema = createInsertSchema(trendingContent).omit({ id: true, fetchedAt: true });
export type InsertTrendingContent = z.infer<typeof insertTrendingContentSchema>;
export type TrendingContent = typeof trendingContent.$inferSelect;

// Content drafts for AI-generated posts based on discovered articles
export const contentDrafts = pgTable("content_drafts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sourceContentId: integer("source_content_id").references(() => trendingContent.id, { onDelete: "set null" }),
  sourceUrl: text("source_url"),
  sourceTitle: text("source_title"),
  channel: text("channel").notNull(), // 'linkedin', 'twitter', 'threads'
  draftContent: text("draft_content").notNull(),
  tone: text("tone"), // 'professional', 'casual', 'thought_leader'
  status: text("status").notNull().default("draft"), // 'draft', 'scheduled', 'posted'
  isBookmarked: boolean("is_bookmarked").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertContentDraftSchema = createInsertSchema(contentDrafts).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertContentDraft = z.infer<typeof insertContentDraftSchema>;
export type ContentDraft = typeof contentDrafts.$inferSelect;

// AI Sidekick schemas and types
export const insertSidekickTopicSchema = createInsertSchema(sidekickTopics).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSidekickProfileCriteriaSchema = createInsertSchema(sidekickProfileCriteria).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSidekickProfileExampleSchema = createInsertSchema(sidekickProfileExamples).omit({ id: true, createdAt: true });
export const insertSidekickPostExampleSchema = createInsertSchema(sidekickPostExamples).omit({ id: true, createdAt: true });
export const insertProfileClassificationSchema = createInsertSchema(profileClassifications).omit({ id: true, classifiedAt: true, updatedAt: true });
export const insertContentSnapshotSchema = createInsertSchema(contentSnapshots).omit({ id: true, fetchedAt: true });
export const insertTopicMetricSchema = createInsertSchema(topicMetrics).omit({ id: true, lastCalculatedAt: true });
export const insertAgentRunSchema = createInsertSchema(agentRuns).omit({ id: true, startedAt: true });
export const insertConnectionCommentSchema = createInsertSchema(connectionComments).omit({ id: true, fetchedAt: true });
export const insertConnectionEngagementPatternSchema = createInsertSchema(connectionEngagementPatterns).omit({ id: true, lastAnalyzedAt: true });
export const insertEngagementAnalysisRunSchema = createInsertSchema(engagementAnalysisRuns).omit({ id: true, startedAt: true });

export type InsertSidekickTopic = z.infer<typeof insertSidekickTopicSchema>;
export type SidekickTopic = typeof sidekickTopics.$inferSelect;
export type InsertSidekickProfileCriteria = z.infer<typeof insertSidekickProfileCriteriaSchema>;
export type SidekickProfileCriteria = typeof sidekickProfileCriteria.$inferSelect;
export type InsertSidekickProfileExample = z.infer<typeof insertSidekickProfileExampleSchema>;
export type SidekickProfileExample = typeof sidekickProfileExamples.$inferSelect;
export type InsertSidekickPostExample = z.infer<typeof insertSidekickPostExampleSchema>;
export type SidekickPostExample = typeof sidekickPostExamples.$inferSelect;
export type InsertProfileClassification = z.infer<typeof insertProfileClassificationSchema>;
export type ProfileClassification = typeof profileClassifications.$inferSelect;
export type InsertContentSnapshot = z.infer<typeof insertContentSnapshotSchema>;
export type ContentSnapshot = typeof contentSnapshots.$inferSelect;
export type InsertTopicMetric = z.infer<typeof insertTopicMetricSchema>;
export type TopicMetric = typeof topicMetrics.$inferSelect;
export type InsertAgentRun = z.infer<typeof insertAgentRunSchema>;
export type AgentRun = typeof agentRuns.$inferSelect;
export type InsertConnectionComment = z.infer<typeof insertConnectionCommentSchema>;
export type ConnectionComment = typeof connectionComments.$inferSelect;
export type InsertConnectionEngagementPattern = z.infer<typeof insertConnectionEngagementPatternSchema>;
export type ConnectionEngagementPattern = typeof connectionEngagementPatterns.$inferSelect;
export type InsertEngagementAnalysisRun = z.infer<typeof insertEngagementAnalysisRunSchema>;
export type EngagementAnalysisRun = typeof engagementAnalysisRuns.$inferSelect;

// Deep Research - Research briefings generated by LangChain agent
export const researchBriefings = pgTable("research_briefings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  keyInsights: jsonb("key_insights").notNull().default(sql`'[]'::jsonb`), // Array of insight objects
  sources: jsonb("sources").notNull().default(sql`'[]'::jsonb`), // Array of source objects with url, title, snippet
  contentIdeas: jsonb("content_ideas").notNull().default(sql`'[]'::jsonb`), // Array of content idea strings
  searchIterations: integer("search_iterations").notNull().default(1), // How many reflection loops
  qualityScore: integer("quality_score"), // AI self-assessed quality 1-10
  status: text("status").notNull().default("completed"), // 'in_progress', 'completed', 'failed'
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertResearchBriefingSchema = createInsertSchema(researchBriefings).omit({ id: true, createdAt: true });
export type InsertResearchBriefing = z.infer<typeof insertResearchBriefingSchema>;
export type ResearchBriefing = typeof researchBriefings.$inferSelect;

// Topic engagement tracking - what topics does user engage with most
export const topicEngagement = pgTable("topic_engagement", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  topic: text("topic").notNull(),
  engagementCount: integer("engagement_count").notNull().default(1),
  lastEngagedAt: timestamp("last_engaged_at").defaultNow().notNull(),
  source: text("source"), // 'click', 'save', 'search', 'sidekick'
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("topic_engagement_user_topic_idx").on(table.userId, table.topic),
]);

export const insertTopicEngagementSchema = createInsertSchema(topicEngagement).omit({ id: true, createdAt: true });
export type InsertTopicEngagement = z.infer<typeof insertTopicEngagementSchema>;
export type TopicEngagement = typeof topicEngagement.$inferSelect;

// Daily inspiration items - curated content for Discovery feed
export const dailyInspiration = pgTable("daily_inspiration", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  briefingId: integer("briefing_id").references(() => researchBriefings.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  sourceUrl: text("source_url"),
  sourceName: text("source_name"),
  topic: text("topic"),
  contentIdea: text("content_idea"), // AI-generated content suggestion
  relevanceScore: integer("relevance_score").notNull().default(0),
  isRead: boolean("is_read").notNull().default(false),
  isSaved: boolean("is_saved").notNull().default(false),
  expiresAt: timestamp("expires_at"), // Auto-expire old inspiration
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDailyInspirationSchema = createInsertSchema(dailyInspiration).omit({ id: true, createdAt: true });
export type InsertDailyInspiration = z.infer<typeof insertDailyInspirationSchema>;
export type DailyInspiration = typeof dailyInspiration.$inferSelect;

// Research schedule - for automated daily research
export const researchSchedules = pgTable("research_schedules", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  enabled: boolean("enabled").notNull().default(false),
  scheduleTime: text("schedule_time").notNull().default("07:00"), // 24h format HH:MM
  timezone: text("timezone").notNull().default("UTC"),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertResearchScheduleSchema = createInsertSchema(researchSchedules).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertResearchSchedule = z.infer<typeof insertResearchScheduleSchema>;
export type ResearchSchedule = typeof researchSchedules.$inferSelect;

// Automation logs - track all scraper and research runs
export const automationLogs = pgTable("automation_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  linkedinAccountId: integer("linkedin_account_id").references(() => linkedinAccounts.id, { onDelete: "set null" }),
  provider: text("provider").notNull(), // linkedin, quora, reddit, research, headlines, trends
  taskType: text("task_type").notNull(), // search, scrape, deep_research, headlines, trends
  status: text("status").notNull().default("running"), // running, completed, failed
  query: text("query"), // The search query or topic used
  parameters: jsonb("parameters"), // Additional parameters like filters, limits, etc.
  itemsFound: integer("items_found").default(0),
  durationMs: integer("duration_ms"),
  error: text("error"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const insertAutomationLogSchema = createInsertSchema(automationLogs).omit({ id: true, startedAt: true });
export type InsertAutomationLog = z.infer<typeof insertAutomationLogSchema>;
export type AutomationLog = typeof automationLogs.$inferSelect;

// Scraper settings - configurable limits for content discovery
export const scraperSettings = pgTable("scraper_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  linkedinLimit: integer("linkedin_limit").notNull().default(20),
  quoraLimit: integer("quora_limit").notNull().default(20),
  redditLimit: integer("reddit_limit").notNull().default(20),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertScraperSettingsSchema = createInsertSchema(scraperSettings).omit({ id: true, updatedAt: true });
export type InsertScraperSettings = z.infer<typeof insertScraperSettingsSchema>;
export type ScraperSettings = typeof scraperSettings.$inferSelect;

// User Business Profile - extracted from website crawl for Sidekick personalization
export const userBusinessProfiles = pgTable("user_business_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  websiteUrl: text("website_url"),
  businessName: text("business_name"),
  businessDescription: text("business_description"),
  industry: text("industry"),
  targetAudience: text("target_audience"),
  valueProposition: text("value_proposition"),
  keyProducts: text("key_products").array().default(sql`'{}'::text[]`),
  suggestedSegments: jsonb("suggested_segments").default(sql`'[]'::jsonb`), // AI-suggested audience segments
  currentGoal: text("current_goal").default("build_authority"), // build_authority, generate_leads, grow_network, thought_leadership
  selectedGoals: text("selected_goals").array().default(sql`'{}'::text[]`), // Multiple predefined goals
  customGoals: text("custom_goals").array().default(sql`'{}'::text[]`), // User-defined custom goals
  crawlStatus: text("crawl_status").default("pending"), // pending, crawling, completed, failed
  lastCrawledAt: timestamp("last_crawled_at"),
  // ICP source tracking
  icpSource: text("icp_source").default("none"), // none, website, onboarding, manual
  signatureTopics: text("signature_topics").array().default(sql`'{}'::text[]`), // Core topics from onboarding
  communicationStyle: text("communication_style"), // User's preferred style
  successStory: text("success_story"), // Example success story
  // Identity Baking - Phase 2: The "Wow" moment
  personaTitle: text("persona_title"), // e.g., "The GTM Architect" or "The Fractional CMO for Climate-Tech"
  authorityPillars: text("authority_pillars").array().default(sql`'{}'::text[]`), // 3-5 core topics for discovery prioritization
  voiceSignature: jsonb("voice_signature").default(sql`'[]'::jsonb`), // Stylistic rules array e.g., ["Direct, no jargon", "Uses bullet points", "Ends with provocative question"]
  antiPersona: text("anti_persona"), // Who they're NOT for - helps sharpen positioning
  suggestedContentTopics: jsonb("suggested_content_topics").default(sql`'[]'::jsonb`), // AI-suggested content topics with headlines
  bakingStatus: text("baking_status").default("pending"), // pending, baking, completed, failed
  bakedAt: timestamp("baked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserBusinessProfileSchema = createInsertSchema(userBusinessProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserBusinessProfile = z.infer<typeof insertUserBusinessProfileSchema>;
export type UserBusinessProfile = typeof userBusinessProfiles.$inferSelect;

// Goal types for Sidekick
export const SIDEKICK_GOALS = {
  build_authority: { label: "Build Authority", description: "Establish yourself as an expert in your field" },
  generate_leads: { label: "Generate Leads", description: "Attract potential customers and clients" },
  grow_network: { label: "Grow Network", description: "Expand your professional connections" },
  thought_leadership: { label: "Thought Leadership", description: "Shape industry conversations and trends" },
} as const;

export type SidekickGoal = keyof typeof SIDEKICK_GOALS;

// Sidekick Onboarding Sessions - guided chat for ICP definition
export const sidekickOnboardingSessions = pgTable("sidekick_onboarding_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("in_progress"), // in_progress, completed, abandoned
  currentStep: integer("current_step").notNull().default(0),
  answers: jsonb("answers").notNull().default(sql`'[]'::jsonb`), // Array of {questionId, answer}
  extractedProfile: jsonb("extracted_profile"), // AI-generated profile from answers
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const insertSidekickOnboardingSessionSchema = createInsertSchema(sidekickOnboardingSessions).omit({ id: true, createdAt: true });
export type InsertSidekickOnboardingSession = z.infer<typeof insertSidekickOnboardingSessionSchema>;
export type SidekickOnboardingSession = typeof sidekickOnboardingSessions.$inferSelect;

// Onboarding questions for guided ICP discovery
export const ONBOARDING_QUESTIONS = [
  {
    id: "ideal_client",
    question: "Who is your ideal client? Describe the type of person or company you most want to work with.",
    placeholder: "e.g., B2B SaaS founders with 10-50 employees, looking to scale their sales team...",
    helperText: "Think about your best past clients or dream customers",
  },
  {
    id: "website_url",
    question: "What's your website URL? (Optional - we'll analyze it to learn about your business faster)",
    placeholder: "e.g., https://yourcompany.com",
    helperText: "We'll extract your services, messaging, and value proposition automatically",
    isOptional: true,
    isWebsiteField: true,
  },
  {
    id: "problems_solved",
    question: "What specific problems do you help your clients solve?",
    placeholder: "e.g., Struggling to hire quality salespeople, inconsistent sales processes...",
    helperText: "Focus on the pain points that keep them up at night",
  },
  {
    id: "unique_approach",
    question: "What makes your approach different from others in your space?",
    placeholder: "e.g., I combine data-driven methods with hands-on coaching, not just theory...",
    helperText: "Your unique methodology, experience, or perspective",
  },
  {
    id: "expertise_topics",
    question: "What topics do you want to be known as an expert in?",
    placeholder: "e.g., Sales hiring, outbound strategy, startup growth, GTM playbooks...",
    helperText: "These become your signature content pillars",
  },
  {
    id: "content_style",
    question: "How would you describe your communication style?",
    placeholder: "e.g., Direct and actionable, data-backed insights, storytelling with lessons...",
    helperText: "This helps match your authentic voice",
  },
  {
    id: "success_story",
    question: "Share a quick success story - how did you help a client achieve results?",
    placeholder: "e.g., Helped a Series A startup go from 2 to 15 SDRs in 6 months, tripling pipeline...",
    helperText: "Real examples make your expertise tangible",
  },
] as const;

export type OnboardingQuestionId = typeof ONBOARDING_QUESTIONS[number]["id"];

// Engagement analysis - track who a profile engages with most
export const engagementAnalysis = pgTable("engagement_analysis", {
  id: serial("id").primaryKey(),
  linkedinAccountId: integer("linkedin_account_id").notNull().references(() => linkedinAccounts.id, { onDelete: "cascade" }),
  profileIdentifier: text("profile_identifier").notNull(), // LinkedIn public identifier or URL
  profileName: text("profile_name"),
  engagedWith: jsonb("engaged_with").notNull().default(sql`'[]'::jsonb`), // Array of profiles they engage with
  totalReactions: integer("total_reactions").notNull().default(0),
  totalComments: integer("total_comments").notNull().default(0),
  topEngagers: jsonb("top_engagers").notNull().default(sql`'[]'::jsonb`), // Top profiles sorted by engagement count
  rawData: jsonb("raw_data"), // Full response from Apify
  analyzedAt: timestamp("analyzed_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("engagement_analysis_account_profile_idx").on(table.linkedinAccountId, table.profileIdentifier),
]);

export const insertEngagementAnalysisSchema = createInsertSchema(engagementAnalysis).omit({ id: true, createdAt: true });
export type InsertEngagementAnalysis = z.infer<typeof insertEngagementAnalysisSchema>;
export type EngagementAnalysis = typeof engagementAnalysis.$inferSelect;

// Discovery items cache - store scraped content for persistence
export const discoveryItems = pgTable("discovery_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  externalId: text("external_id").notNull(), // Original ID from source (reddit post id, linkedin social_id, etc.)
  platform: text("platform").notNull(), // linkedin, quora, reddit
  title: text("title"),
  content: text("content"),
  authorName: text("author_name"),
  authorHeadline: text("author_headline"),
  sourceUrl: text("source_url"),
  thumbnailUrl: text("thumbnail_url"),
  reactionCount: integer("reaction_count").default(0),
  commentCount: integer("comment_count").default(0),
  publishedAt: timestamp("published_at"),
  matchedTopics: text("matched_topics").array().default(sql`'{}'::text[]`),
  matchedKeywords: text("matched_keywords").array().default(sql`'{}'::text[]`),
  relevanceScore: integer("relevance_score").default(0),
  rawData: jsonb("raw_data"), // Full original response for debugging
  fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("discovery_items_user_external_platform_idx").on(table.userId, table.externalId, table.platform),
]);

export const insertDiscoveryItemSchema = createInsertSchema(discoveryItems).omit({ id: true, createdAt: true });
export type InsertDiscoveryItem = z.infer<typeof insertDiscoveryItemSchema>;
export type DiscoveryItem = typeof discoveryItems.$inferSelect;

// User Onboarding Progress - tracks completion of getting started steps
export const userOnboardingProgress = pgTable("user_onboarding_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  linkedInConnectedAt: timestamp("linkedin_connected_at"),
  profileAnalyzedAt: timestamp("profile_analyzed_at"),
  icpCompletedAt: timestamp("icp_completed_at"),
  contentDiscoveredAt: timestamp("content_discovered_at"),
  firstEngagementAt: timestamp("first_engagement_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserOnboardingProgressSchema = createInsertSchema(userOnboardingProgress).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserOnboardingProgress = z.infer<typeof insertUserOnboardingProgressSchema>;
export type UserOnboardingProgress = typeof userOnboardingProgress.$inferSelect;

// Onboarding step definitions
export const ONBOARDING_STEPS = [
  { id: "connect_linkedin", label: "Connect LinkedIn", description: "Link your account to start building your personal brand" },
  { id: "analyze_profile", label: "Check Profile Strength", description: "See how your LinkedIn profile measures up" },
  { id: "complete_icp", label: "Define Your Audience", description: "Tell The Sidekick about your ideal clients" },
  { id: "discover_content", label: "Discover Content", description: "Find trending posts relevant to your expertise" },
  { id: "first_engagement", label: "Make First Engagement", description: "Comment on a post to start building authority" },
] as const;

export type OnboardingStepId = typeof ONBOARDING_STEPS[number]["id"];

// Sidekick AI Suggestions - Proactive topic and research recommendations
export const sidekickSuggestions = pgTable("sidekick_suggestions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'topic', 'content_gap', 'research'
  topic: text("topic").notNull(),
  reasoning: text("reasoning").notNull(),
  urgency: text("urgency").notNull().default("medium"), // 'high', 'medium', 'low'
  source: text("source"), // 'trending', 'icp_gap', 'engagement_pattern', 'competitor', 'audience_interest'
  relatedTopics: text("related_topics").array().default(sql`'{}'::text[]`),
  confidence: integer("confidence").default(70), // 0-100
  status: text("status").notNull().default("pending"), // 'pending', 'accepted', 'dismissed', 'completed'
  actionTakenAt: timestamp("action_taken_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSidekickSuggestionSchema = createInsertSchema(sidekickSuggestions).omit({ id: true, createdAt: true });
export type InsertSidekickSuggestion = z.infer<typeof insertSidekickSuggestionSchema>;
export type SidekickSuggestion = typeof sidekickSuggestions.$inferSelect;

// Sidekick Content Gaps - Areas where user should create content
export const sidekickContentGaps = pgTable("sidekick_content_gaps", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  area: text("area").notNull(),
  description: text("description").notNull(),
  suggestedTopics: text("suggested_topics").array().default(sql`'{}'::text[]`),
  priority: text("priority").notNull().default("medium"), // 'high', 'medium', 'low'
  icpRelevance: text("icp_relevance"),
  status: text("status").notNull().default("open"), // 'open', 'addressed', 'dismissed'
  addressedAt: timestamp("addressed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSidekickContentGapSchema = createInsertSchema(sidekickContentGaps).omit({ id: true, createdAt: true });
export type InsertSidekickContentGap = z.infer<typeof insertSidekickContentGapSchema>;
export type SidekickContentGap = typeof sidekickContentGaps.$inferSelect;

// Sidekick Research Recommendations - What to research and how
export const sidekickResearchRecs = pgTable("sidekick_research_recs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'deep_dive', 'quick_scan', 'monitor'
  topic: text("topic").notNull(),
  reasoning: text("reasoning").notNull(),
  suggestedSources: text("suggested_sources").array().default(sql`'{}'::text[]`),
  timing: text("timing").notNull().default("this_week"), // 'urgent', 'this_week', 'when_convenient'
  estimatedTime: text("estimated_time"),
  status: text("status").notNull().default("pending"), // 'pending', 'started', 'completed', 'dismissed'
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  briefingId: integer("briefing_id").references(() => researchBriefings.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSidekickResearchRecSchema = createInsertSchema(sidekickResearchRecs).omit({ id: true, createdAt: true });
export type InsertSidekickResearchRec = z.infer<typeof insertSidekickResearchRecSchema>;
export type SidekickResearchRec = typeof sidekickResearchRecs.$inferSelect;

// Sidekick Feedback - Track user responses to suggestions
export const sidekickFeedback = pgTable("sidekick_feedback", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  suggestionId: integer("suggestion_id"),
  contentGapId: integer("content_gap_id"),
  researchRecId: integer("research_rec_id"),
  feedbackType: text("feedback_type").notNull(), // 'helpful', 'not_helpful', 'used', 'dismissed'
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSidekickFeedbackSchema = createInsertSchema(sidekickFeedback).omit({ id: true, createdAt: true });
export type InsertSidekickFeedback = z.infer<typeof insertSidekickFeedbackSchema>;
export type SidekickFeedback = typeof sidekickFeedback.$inferSelect;

// Sidekick Embeddings - Store vector embeddings for semantic search
export const sidekickEmbeddings = pgTable("sidekick_embeddings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  contentType: text("content_type").notNull(), // 'profile', 'topic', 'content', 'engagement'
  contentId: text("content_id").notNull(), // Reference to the original content
  contentText: text("content_text").notNull(), // The text that was embedded
  embedding: jsonb("embedding").notNull(), // The embedding vector as JSON array
  metadata: jsonb("metadata"), // Additional context
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("sidekick_embeddings_user_type_content_idx").on(table.userId, table.contentType, table.contentId),
]);

export const insertSidekickEmbeddingSchema = createInsertSchema(sidekickEmbeddings).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSidekickEmbedding = z.infer<typeof insertSidekickEmbeddingSchema>;
export type SidekickEmbedding = typeof sidekickEmbeddings.$inferSelect;

// Sidekick Relationship Memory - Track interactions with each person
export const sidekickRelationships = pgTable("sidekick_relationships", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  linkedinProfileUrl: text("linkedin_profile_url").notNull(),
  personName: text("person_name").notNull(),
  personHeadline: text("person_headline"),
  personAvatar: text("person_avatar"),
  lastEngagedAt: timestamp("last_engaged_at"),
  totalEngagements: integer("total_engagements").notNull().default(0),
  engagementTypes: jsonb("engagement_types").default(sql`'{"comments": 0, "likes": 0, "shares": 0}'::jsonb`),
  topicsDiscussed: text("topics_discussed").array().default(sql`'{}'::text[]`),
  relationship: text("relationship"), // 'prospect', 'client', 'peer', 'influencer'
  notes: text("notes"),
  icpMatchScore: integer("icp_match_score"), // 0-100
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("sidekick_relationships_user_profile_idx").on(table.userId, table.linkedinProfileUrl),
]);

export const insertSidekickRelationshipSchema = createInsertSchema(sidekickRelationships).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSidekickRelationship = z.infer<typeof insertSidekickRelationshipSchema>;
export type SidekickRelationship = typeof sidekickRelationships.$inferSelect;

// Sidekick Voice Profile - Learned writing style from user's comments
export const sidekickVoiceProfiles = pgTable("sidekick_voice_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  toneDescriptors: text("tone_descriptors").array().default(sql`'{}'::text[]`), // e.g., 'professional', 'casual', 'data-driven'
  avgCommentLength: integer("avg_comment_length"),
  commonPhrases: text("common_phrases").array().default(sql`'{}'::text[]`),
  vocabularyLevel: text("vocabulary_level"), // 'simple', 'moderate', 'advanced'
  emojiUsage: text("emoji_usage"), // 'none', 'minimal', 'moderate', 'frequent'
  punctuationStyle: text("punctuation_style"),
  sampleComments: jsonb("sample_comments").default(sql`'[]'::jsonb`), // Recent comments for reference
  analysisCount: integer("analysis_count").notNull().default(0),
  lastAnalyzedAt: timestamp("last_analyzed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSidekickVoiceProfileSchema = createInsertSchema(sidekickVoiceProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSidekickVoiceProfile = z.infer<typeof insertSidekickVoiceProfileSchema>;
export type SidekickVoiceProfile = typeof sidekickVoiceProfiles.$inferSelect;

// Sidekick Goals - Track user engagement goals and progress
export const sidekickGoals = pgTable("sidekick_goals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'weekly_engagements', 'daily_comments', 'connections_made'
  targetValue: integer("target_value").notNull(),
  currentValue: integer("current_value").notNull().default(0),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  status: text("status").notNull().default("active"), // 'active', 'completed', 'failed'
  streak: integer("streak").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSidekickEngagementGoalSchema = createInsertSchema(sidekickGoals).omit({ id: true, createdAt: true });
export type InsertSidekickEngagementGoal = z.infer<typeof insertSidekickEngagementGoalSchema>;
export type SidekickEngagementGoal = typeof sidekickGoals.$inferSelect;

// Sidekick Inbox - Store autonomous research findings
export const sidekickInbox = pgTable("sidekick_inbox", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'opportunity', 'trending', 'prospect_activity', 'content_idea'
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  sourceUrl: text("source_url"),
  sourcePlatform: text("source_platform"), // 'linkedin', 'reddit', 'quora', 'web'
  authorName: text("author_name"),
  authorProfileUrl: text("author_profile_url"),
  icpMatchScore: integer("icp_match_score"), // 0-100
  urgency: text("urgency").notNull().default("normal"), // 'urgent', 'normal', 'low'
  suggestedAction: text("suggested_action"),
  status: text("status").notNull().default("unread"), // 'unread', 'read', 'acted', 'dismissed'
  actedAt: timestamp("acted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSidekickInboxSchema = createInsertSchema(sidekickInbox).omit({ id: true, createdAt: true });
export type InsertSidekickInbox = z.infer<typeof insertSidekickInboxSchema>;
export type SidekickInbox = typeof sidekickInbox.$inferSelect;

// Authority DNA Suggestions - AI-generated suggestions with source tracking and accept/dismiss
export const authorityDnaSuggestions = pgTable("authority_dna_suggestions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  field: text("field").notNull(), // 'personaTitle', 'voiceSignature', 'authorityPillars', 'antiPersona', 'targetAudience', 'businessName', 'valueProposition'
  value: text("value").notNull(), // The suggested value
  source: text("source").notNull(), // 'linkedin', 'website', 'web_research', 'manual', 'deep_research'
  confidence: integer("confidence").default(80), // 0-100 confidence score
  status: text("status").notNull().default("proposed"), // 'proposed', 'accepted', 'dismissed'
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`), // Additional context (source URL, excerpt, etc.)
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAuthorityDnaSuggestionSchema = createInsertSchema(authorityDnaSuggestions).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAuthorityDnaSuggestion = z.infer<typeof insertAuthorityDnaSuggestionSchema>;
export type AuthorityDnaSuggestion = typeof authorityDnaSuggestions.$inferSelect;

// Target Profile Examples - LinkedIn profiles analyzed as audience examples
export const targetProfileExamples = pgTable("target_profile_examples", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  linkedinUrl: text("linkedin_url").notNull(),
  name: text("name"),
  headline: text("headline"),
  profilePictureUrl: text("profile_picture_url"),
  summary: text("summary"),
  company: text("company"),
  role: text("role"),
  industry: text("industry"),
  analysisStatus: text("analysis_status").notNull().default("pending"), // 'pending', 'analyzing', 'completed', 'failed'
  relevanceScore: integer("relevance_score"), // 0-100 how well they match ICP
  insights: jsonb("insights").default(sql`'{}'::jsonb`), // AI-extracted insights about this target
  createdAt: timestamp("created_at").defaultNow().notNull(),
  analyzedAt: timestamp("analyzed_at"),
});

export const insertTargetProfileExampleSchema = createInsertSchema(targetProfileExamples).omit({ id: true, createdAt: true });
export type InsertTargetProfileExample = z.infer<typeof insertTargetProfileExampleSchema>;
export type TargetProfileExample = typeof targetProfileExamples.$inferSelect;

// Profile Completeness Score - Track LinkedIn profile strength
export const profileCompletenessScores = pgTable("profile_completeness_scores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  overallScore: integer("overall_score").notNull().default(0), // 0-100
  hasPicture: boolean("has_picture").notNull().default(false),
  hasHeadline: boolean("has_headline").notNull().default(false),
  hasBio: boolean("has_bio").notNull().default(false),
  hasExperience: boolean("has_experience").notNull().default(false),
  hasEducation: boolean("has_education").notNull().default(false),
  hasSkills: boolean("has_skills").notNull().default(false),
  postCount: integer("post_count").default(0),
  connectionCount: integer("connection_count").default(0),
  recommendations: jsonb("recommendations").default(sql`'[]'::jsonb`), // Array of improvement suggestions
  lastCheckedAt: timestamp("last_checked_at").defaultNow().notNull(),
});

export const insertProfileCompletenessScoreSchema = createInsertSchema(profileCompletenessScores).omit({ id: true, lastCheckedAt: true });
export type InsertProfileCompletenessScore = z.infer<typeof insertProfileCompletenessScoreSchema>;
export type ProfileCompletenessScore = typeof profileCompletenessScores.$inferSelect;
