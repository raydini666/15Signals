const API_BASE = '/api';

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface PodMember {
  id: number;
  name: string;
  title: string;
  company: string;
  avatar: string | null;
  score: number;
  streak: number;
  expertise: string[];
}

export interface PodRequest {
  id: number;
  authorId: number;
  postUrl: string;
  content: string;
  engagementGoal: string;
  topics: string[];
  maxEngagements: number;
  currentEngagements: number;
  postedAt: string;
  author: PodMember;
}

export interface UserPerformance {
  id: number;
  userId: number;
  totalXp: number;
  level: number;
  badges: any[];
  postsAnalyzed: number;
  engagementsGiven: number;
  engagementsReceived: number;
  currentStreak: number;
  longestStreak: number;
}

export const api = {
  auth: {
    login: async (email: string, password: string): Promise<{ user: User }> => {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error('Login failed');
      return res.json();
    },
    
    register: async (email: string, name: string, password: string): Promise<{ user: User }> => {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, password }),
      });
      if (!res.ok) throw new Error('Registration failed');
      return res.json();
    },
  },

  pod: {
    getMembers: async (): Promise<PodMember[]> => {
      const res = await fetch(`${API_BASE}/pod/members`);
      if (!res.ok) throw new Error('Failed to fetch pod members');
      return res.json();
    },

    getRequests: async (limit = 20): Promise<PodRequest[]> => {
      const res = await fetch(`${API_BASE}/pod/requests?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch pod requests');
      return res.json();
    },

    createRequest: async (data: {
      authorId: number;
      postUrl: string;
      content: string;
      engagementGoal: string;
      topics: string[];
      maxEngagements: number;
    }): Promise<PodRequest> => {
      const res = await fetch(`${API_BASE}/pod/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create pod request');
      return res.json();
    },

    engage: async (requestId: number, memberId: number, engagementType: string) => {
      const res = await fetch(`${API_BASE}/pod/engage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, memberId, engagementType }),
      });
      if (!res.ok) throw new Error('Failed to record engagement');
      return res.json();
    },
  },

  performance: {
    get: async (userId: number): Promise<UserPerformance> => {
      const res = await fetch(`${API_BASE}/performance/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch performance');
      return res.json();
    },

    addXp: async (userId: number, xp: number): Promise<UserPerformance> => {
      const res = await fetch(`${API_BASE}/performance/${userId}/xp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ xp }),
      });
      if (!res.ok) throw new Error('Failed to add XP');
      return res.json();
    },
  },

  linkedin: {
    connect: async (userId: number, username: string, password: string) => {
      const res = await fetch(`${API_BASE}/linkedin/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, username, password }),
      });
      if (!res.ok) throw new Error('Failed to connect LinkedIn account');
      return res.json();
    },

    getAccounts: async (userId: number): Promise<LinkedinAccount[]> => {
      const res = await fetch(`${API_BASE}/linkedin/accounts/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch LinkedIn accounts');
      return res.json();
    },

    getHostedAuthLink: async (userId: number): Promise<{ url: string; expiresAt: string }> => {
      const res = await fetch(`${API_BASE}/linkedin/hosted-auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error('Failed to get auth link');
      return res.json();
    },

    disconnect: async (accountId: number, unipileAccountId: string) => {
      const res = await fetch(`${API_BASE}/linkedin/accounts/${accountId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unipileAccountId }),
      });
      if (!res.ok) throw new Error('Failed to disconnect LinkedIn account');
      return res.json();
    },

    getMyPosts: async (userId: number, unipileAccountId: string, limit = 20): Promise<LinkedInPostsResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/my-posts/${userId}/${unipileAccountId}?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch my posts');
      return res.json();
    },

    getConnections: async (userId: number, unipileAccountId: string, limit = 100, cursor?: string): Promise<LinkedInConnectionsResponse> => {
      let url = `${API_BASE}/linkedin/connections/${userId}/${unipileAccountId}?limit=${limit}`;
      if (cursor) url += `&cursor=${cursor}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch connections');
      return res.json();
    },

    getFeed: async (userId: number, unipileAccountId: string, limit = 20): Promise<LinkedInFeedResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/feed/${userId}/${unipileAccountId}?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch feed');
      return res.json();
    },

    getProfile: async (userId: number, unipileAccountId: string): Promise<LinkedInProfile> => {
      const res = await fetch(`${API_BASE}/linkedin/profile/${userId}/${unipileAccountId}`);
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },

    getFollowers: async (userId: number, unipileAccountId: string, limit = 100, cursor?: string): Promise<any> => {
      let url = `${API_BASE}/linkedin/followers/${userId}/${unipileAccountId}?limit=${limit}`;
      if (cursor) url += `&cursor=${cursor}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch followers');
      return res.json();
    },

    getFollowing: async (userId: number, unipileAccountId: string, limit = 100, cursor?: string): Promise<any> => {
      let url = `${API_BASE}/linkedin/following/${userId}/${unipileAccountId}?limit=${limit}`;
      if (cursor) url += `&cursor=${cursor}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch following');
      return res.json();
    },

    getComments: async (userId: number, unipileAccountId: string, identifier: string, limit = 100, cursor?: string): Promise<any> => {
      let url = `${API_BASE}/linkedin/comments/${userId}/${unipileAccountId}/${identifier}?limit=${limit}`;
      if (cursor) url += `&cursor=${cursor}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch comments');
      return res.json();
    },

    getPendingInvitations: async (userId: number, unipileAccountId: string): Promise<any> => {
      const res = await fetch(`${API_BASE}/linkedin/invitations/${userId}/${unipileAccountId}`);
      if (!res.ok) throw new Error('Failed to fetch pending invitations');
      return res.json();
    },

    getPostComments: async (userId: number, unipileAccountId: string, postId: string): Promise<any> => {
      const res = await fetch(`${API_BASE}/linkedin/post-comments/${userId}/${unipileAccountId}/${postId}`);
      if (!res.ok) throw new Error('Failed to fetch post comments');
      return res.json();
    },

    getCompanyProfile: async (userId: number, unipileAccountId: string, identifier: string): Promise<any> => {
      const res = await fetch(`${API_BASE}/linkedin/company/${userId}/${unipileAccountId}/${identifier}`);
      if (!res.ok) throw new Error('Failed to fetch company profile');
      return res.json();
    },

    syncAccounts: async (userId: number): Promise<SyncAccountsResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/sync-accounts/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to sync accounts');
      return res.json();
    },

    // Cached data endpoints (reads from local PostgreSQL)
    getCachedConnections: async (userId: number, linkedinAccountId: number, limit = 50, offset = 0): Promise<CachedConnectionsResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/cached-connections/${userId}/${linkedinAccountId}?limit=${limit}&offset=${offset}`);
      if (!res.ok) throw new Error('Failed to fetch cached connections');
      return res.json();
    },

    getCachedFollowers: async (userId: number, linkedinAccountId: number, limit = 50, offset = 0): Promise<CachedFollowersResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/cached-followers/${userId}/${linkedinAccountId}?limit=${limit}&offset=${offset}`);
      if (!res.ok) throw new Error('Failed to fetch cached followers');
      return res.json();
    },

    getSyncStatus: async (userId: number, linkedinAccountId: number): Promise<SyncStatusResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/sync-status/${userId}/${linkedinAccountId}`);
      if (!res.ok) throw new Error('Failed to fetch sync status');
      return res.json();
    },

    syncRelationships: async (userId: number, linkedinAccountId: number): Promise<SyncRelationshipsResponse> => {
      const res = await fetch(`${API_BASE}/linkedin/sync-relationships/${userId}/${linkedinAccountId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to sync relationships');
      return res.json();
    },
  },

  posts: {
    getMonitored: async (userId: number, limit = 50): Promise<MonitoredPost[]> => {
      const res = await fetch(`${API_BASE}/posts/monitored/${userId}?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch monitored posts');
      return res.json();
    },

    analyze: async (data: {
      userId: number;
      linkedinAccountId: number;
      postUrl: string;
      content: string;
      authorName: string;
      authorTitle?: string;
      userExpertise?: string[];
    }): Promise<MonitoredPost> => {
      const res = await fetch(`${API_BASE}/posts/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to analyze post');
      return res.json();
    },
  },
};

export interface LinkedinAccount {
  id: number;
  userId: number;
  unipileAccountId: string;
  linkedinUsername: string;
  profileUrl: string | null;
  avatar: string | null;
  status: string;
  connectedAt: string;
}

export interface MonitoredPost {
  id: number;
  userId: number;
  linkedinAccountId: number;
  postUrl: string;
  authorName: string;
  authorTitle: string | null;
  content: string;
  strategicFit: number;
  discProfile: string;
  topics: string[];
  likes: number;
  comments: number;
  shares: number;
  postedAt: string;
  createdAt: string;
}

export interface LinkedInPost {
  id: string;
  text?: string;
  author_name?: string;
  author_headline?: string;
  author_profile_picture?: string;
  author_provider_id?: string;
  reaction_counter?: number;
  comment_counter?: number;
  repost_counter?: number;
  impressions_counter?: number;
  created_at?: string;
  parsed_datetime?: string;
  date?: string;
  url?: string;
  share_url?: string;
  attachments?: {
    type?: string;
    url?: string;
    size?: { width?: number; height?: number };
  }[];
  post_type?: string;
  is_repost?: boolean;
  author?: {
    name?: string;
    public_identifier?: string;
    headline?: string;
    is_company?: boolean;
  };
}

export interface EnrichedCommenter {
  id: string;
  name: string;
  headline?: string;
  avatar?: string;
  profileUrl?: string;
  memberUrn?: string;
  commentText?: string;
  commentedAt?: string;
  relationship?: 'connection' | 'follower' | 'none';
}

export interface LinkedInPostsResponse {
  items?: LinkedInPost[];
  cursor?: string;
}

export interface LinkedInConnection {
  id?: string;
  provider_id?: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  headline?: string;
  profile_picture_url?: string;
  public_identifier?: string;
  location?: string;
  company?: string;
  industry?: string;
}

export interface LinkedInConnectionsResponse {
  items?: LinkedInConnection[];
  cursor?: string;
}

export interface LinkedInFeedPost {
  id: string;
  text?: string;
  author?: {
    name?: string;
    headline?: string;
    profile_picture?: string;
    provider_id?: string;
  };
  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  created_at?: string;
}

export interface LinkedInFeedResponse {
  items?: LinkedInFeedPost[];
  cursor?: string;
}

export interface LinkedInProfile {
  provider_id?: string;
  first_name?: string;
  last_name?: string;
  headline?: string;
  profile_picture_url?: string;
  public_identifier?: string;
  connections_count?: number;
  follower_count?: number;
}

export interface SyncAccountsResponse {
  synced: boolean;
  newAccountsCount: number;
  totalAccounts: number;
  accounts: LinkedinAccount[];
}

export interface CachedConnection {
  id: number;
  linkedinAccountId: number;
  memberUrn: string;
  memberId: string | null;
  firstName: string | null;
  lastName: string | null;
  headline: string | null;
  profilePictureUrl: string | null;
  publicIdentifier: string | null;
  publicProfileUrl: string | null;
  location: string | null;
  connectionUrn: string | null;
  connectedAt: string | null;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CachedFollower {
  id: number;
  linkedinAccountId: number;
  memberUrn: string;
  memberId: string | null;
  name: string | null;
  headline: string | null;
  profilePictureUrl: string | null;
  profileUrl: string | null;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CachedConnectionsResponse {
  items: CachedConnection[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface CachedFollowersResponse {
  items: CachedFollower[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface SyncStatusResponse {
  hasSyncedBefore: boolean;
  syncInProgress: boolean;
  lastSyncStartedAt: string | null;
  lastSyncCompletedAt: string | null;
  connectionsLastSync: string | null;
  followersLastSync: string | null;
  connectionsCount: number;
  followersCount: number;
  cachedConnections: number;
  cachedFollowers: number;
}

export interface SyncRelationshipsResponse {
  success: boolean;
  connections: { synced: number; total: number };
  followers: { synced: number; total: number };
  durationMs: number;
}

// AI Sidekick Types
export interface SidekickTopic {
  id: number;
  userId: number;
  name: string;
  keywords: string[];
  description: string | null;
  priority: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SidekickProfileCriteria {
  id: number;
  userId: number;
  name: string;
  titleKeywords: string[];
  industryKeywords: string[];
  companyKeywords: string[];
  headlineKeywords: string[];
  excludeKeywords: string[];
  weight: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SidekickProfileExample {
  id: number;
  userId: number;
  memberUrn: string | null;
  name: string;
  headline: string | null;
  isPositive: boolean;
  reason: string | null;
  createdAt: string;
}

export interface SidekickPostExample {
  id: number;
  userId: number;
  postUrl: string | null;
  content: string;
  authorName: string | null;
  isPositive: boolean;
  reason: string | null;
  createdAt: string;
}

export interface LinkPreviewData {
  url: string;
  title: string;
  description: string | null;
  image: string | null;
  siteName: string;
  domain: string;
}

export const linkPreviewApi = {
  get: async (url: string): Promise<LinkPreviewData> => {
    const res = await fetch(`${API_BASE}/link-preview?url=${encodeURIComponent(url)}`);
    if (!res.ok) throw new Error('Failed to fetch link preview');
    return res.json();
  },
};

export interface EngagementPattern {
  id: number;
  linkedinAccountId: number;
  memberUrn: string;
  topics: string[];
  industries: string[];
  contentTypes: string[];
  engagementFrequency: string | null;
  avgCommentLength: number | null;
  commentCount: number;
  engagementScore: number;
  summary: string | null;
  lastAnalyzedAt: string;
}

export interface ConnectionComment {
  id: number;
  linkedinAccountId: number;
  memberUrn: string;
  commentId: string;
  postId: string | null;
  postAuthorName: string | null;
  postContent: string | null;
  commentText: string;
  commentedAt: string | null;
  fetchedAt: string;
}

export interface AnalysisProgress {
  runId?: number;
  status: "idle" | "running" | "completed" | "failed";
  totalConnections: number;
  processedConnections: number;
  failedConnections: number;
  currentConnection?: string;
  error?: string;
}

export interface AnalysisRun {
  id: number;
  linkedinAccountId: number;
  status: string;
  totalConnections: number;
  processedConnections: number;
  failedConnections: number;
  currentMemberUrn: string | null;
  error: string | null;
  startedAt: string;
  completedAt: string | null;
}

export const engagementApi = {
  startAnalysis: async (linkedinAccountId: number, unipileAccountId: string, batchSize?: number): Promise<AnalysisProgress> => {
    const res = await fetch(`${API_BASE}/engagement/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ linkedinAccountId, unipileAccountId, batchSize }),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to start analysis');
    }
    return res.json();
  },

  getProgress: async (linkedinAccountId: number): Promise<AnalysisProgress> => {
    const res = await fetch(`${API_BASE}/engagement/progress/${linkedinAccountId}`);
    if (!res.ok) throw new Error('Failed to get progress');
    return res.json();
  },

  getPatterns: async (linkedinAccountId: number, limit?: number): Promise<EngagementPattern[]> => {
    const res = await fetch(`${API_BASE}/engagement/patterns/${linkedinAccountId}${limit ? `?limit=${limit}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch patterns');
    return res.json();
  },

  getPattern: async (linkedinAccountId: number, memberUrn: string): Promise<EngagementPattern> => {
    const res = await fetch(`${API_BASE}/engagement/pattern/${linkedinAccountId}/${encodeURIComponent(memberUrn)}`);
    if (!res.ok) throw new Error('Failed to fetch pattern');
    return res.json();
  },

  getComments: async (linkedinAccountId: number, memberUrn: string): Promise<ConnectionComment[]> => {
    const res = await fetch(`${API_BASE}/engagement/comments/${linkedinAccountId}/${encodeURIComponent(memberUrn)}`);
    if (!res.ok) throw new Error('Failed to fetch comments');
    return res.json();
  },

  getLatestRun: async (linkedinAccountId: number): Promise<AnalysisRun | null> => {
    const res = await fetch(`${API_BASE}/engagement/latest-run/${linkedinAccountId}`);
    if (!res.ok) throw new Error('Failed to fetch latest run');
    return res.json();
  },
};

export const sidekickApi = {
  topics: {
    list: async (userId: number): Promise<SidekickTopic[]> => {
      const res = await fetch(`${API_BASE}/sidekick/topics/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch topics');
      return res.json();
    },
    create: async (data: { userId: number; name: string; keywords?: string[]; description?: string; priority?: number }): Promise<SidekickTopic> => {
      const res = await fetch(`${API_BASE}/sidekick/topics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create topic');
      return res.json();
    },
    update: async (id: number, data: Partial<SidekickTopic>): Promise<void> => {
      const res = await fetch(`${API_BASE}/sidekick/topics/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update topic');
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/sidekick/topics/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete topic');
    },
  },
  profileCriteria: {
    list: async (userId: number): Promise<SidekickProfileCriteria[]> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-criteria/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch profile criteria');
      return res.json();
    },
    create: async (data: { userId: number; name: string; titleKeywords?: string[]; industryKeywords?: string[]; companyKeywords?: string[]; headlineKeywords?: string[]; excludeKeywords?: string[]; weight?: number }): Promise<SidekickProfileCriteria> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-criteria`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create profile criteria');
      return res.json();
    },
    update: async (id: number, data: Partial<SidekickProfileCriteria>): Promise<void> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-criteria/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update profile criteria');
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-criteria/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete profile criteria');
    },
  },
  profileExamples: {
    list: async (userId: number): Promise<SidekickProfileExample[]> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-examples/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch profile examples');
      return res.json();
    },
    create: async (data: { userId: number; name: string; memberUrn?: string; headline?: string; isPositive: boolean; reason?: string }): Promise<SidekickProfileExample> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-examples`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create profile example');
      return res.json();
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/sidekick/profile-examples/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete profile example');
    },
  },
  postExamples: {
    list: async (userId: number): Promise<SidekickPostExample[]> => {
      const res = await fetch(`${API_BASE}/sidekick/post-examples/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch post examples');
      return res.json();
    },
    create: async (data: { userId: number; content: string; postUrl?: string; authorName?: string; isPositive: boolean; reason?: string }): Promise<SidekickPostExample> => {
      const res = await fetch(`${API_BASE}/sidekick/post-examples`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create post example');
      return res.json();
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/sidekick/post-examples/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete post example');
    },
  },
};

export interface DiscoveredPost {
  id: string;
  social_id?: string;
  text?: string;
  title?: string;
  date?: string;
  parsed_datetime?: string;
  share_url?: string;
  reaction_counter?: number;
  comment_counter?: number;
  repost_counter?: number;
  author?: {
    id?: string;
    name?: string;
    public_identifier?: string;
    headline?: string;
    is_company?: boolean;
  };
  matchedTopics: string[];
  matchedKeywords: string[];
  relevanceScore: number;
  platform: string;
}

export interface DiscoveryResponse {
  items: DiscoveredPost[];
  topics: { id: number; name: string; keywords: string[] }[];
  totalFeedPosts?: number;
  matchedPosts?: number;
  message?: string;
}

export interface QuoraPost {
  id: string;
  text: string;
  answer?: string;
  share_url?: string;
  author?: {
    name?: string;
    headline?: string;
  };
  reaction_counter?: number;
  comment_counter?: number;
  view_count?: number;
  matchedTopics: string[];
  matchedKeywords: string[];
  relevanceScore: number;
  platform: string;
  date?: string;
}

export interface QuoraDiscoveryResponse {
  items: QuoraPost[];
  topics: { id: number; name: string; keywords: string[] }[];
  totalResults?: number;
  searchQuery?: string;
  searchTopic?: string;
  message?: string;
}

export interface RedditPost {
  id: string;
  text: string;
  body?: string;
  share_url?: string;
  subreddit?: string;
  author?: {
    name?: string;
    headline?: string;
  };
  reaction_counter?: number;
  comment_counter?: number;
  matchedTopics: string[];
  matchedKeywords: string[];
  relevanceScore: number;
  platform: string;
  date?: string;
}

export interface RedditDiscoveryResponse {
  items: RedditPost[];
  topics: { id: number; name: string; keywords: string[] }[];
  totalResults?: number;
  searchQuery?: string;
  searchTopic?: string;
  message?: string;
}

export const discoveryApi = {
  getTopicPosts: async (userId: number, limit?: number): Promise<DiscoveryResponse> => {
    const res = await fetch(`${API_BASE}/discover/posts/${userId}${limit ? `?limit=${limit}` : ''}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to discover posts');
    }
    return res.json();
  },

  getFeed: async (userId: number, limit?: number): Promise<{ items: DiscoveredPost[] }> => {
    const res = await fetch(`${API_BASE}/discover/feed/${userId}${limit ? `?limit=${limit}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch feed');
    return res.json();
  },

  getQuoraPosts: async (userId: number, limit?: number, topic?: string): Promise<QuoraDiscoveryResponse> => {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (topic) params.append('topic', topic);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/discover/quora/${userId}${queryString}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to discover Quora posts');
    }
    return res.json();
  },

  getRedditPosts: async (userId: number, limit?: number, topic?: string): Promise<RedditDiscoveryResponse> => {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (topic) params.append('topic', topic);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/discover/reddit/${userId}${queryString}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to discover Reddit posts');
    }
    return res.json();
  },

  getUserPosts: async (accountId: string, identifier: string, limit?: number): Promise<{ items: any[] }> => {
    const res = await fetch(`${API_BASE}/discover/user-posts/${accountId}/${encodeURIComponent(identifier)}${limit ? `?limit=${limit}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch user posts');
    return res.json();
  },

  searchByTopic: async (userId: number, topic: string, limit?: number): Promise<DiscoveryResponse & { searchTopic: string }> => {
    const res = await fetch(`${API_BASE}/discover/search/${userId}?topic=${encodeURIComponent(topic)}${limit ? `&limit=${limit}` : ''}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to search posts');
    }
    return res.json();
  },

  analyzePosts: async (posts: any[], personName?: string): Promise<PostAnalysis> => {
    const res = await fetch(`${API_BASE}/discover/analyze-posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ posts, personName }),
    });
    if (!res.ok) throw new Error('Failed to analyze posts');
    return res.json();
  },

  generateContentKit: async (params: {
    userId: number;
    postText: string;
    platform?: string;
    authorName?: string;
    topicContext?: string;
  }): Promise<ContentKit> => {
    const res = await fetch(`${API_BASE}/discover/generate-content-kit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to generate content kit');
    }
    return res.json();
  },
};

export interface ContentKit {
  headlines: string[];
  talkingPoints: string[];
  contrarianTake: string;
  callToAction: string;
  hashtags: string[];
  estimatedReadTime: number;
  difficulty: 'easy' | 'medium' | 'hard';
  suggestedFormat: 'story' | 'listicle' | 'how-to' | 'opinion' | 'case-study';
  sourcePlatform: string;
  generatedAt: string;
}

export interface PostAnalysis {
  topics: string[];
  industries: string[];
  contentStyle: string;
  themes: string[];
  expertise: string[];
  summary: string;
  engagementOpportunities?: string[];
}

export interface UsageItem {
  action: string;
  count: number;
  limit: number;
  percentage: number;
}

export interface UsageSummary {
  totalActionsToday: number;
  actionsApproachingLimit: string[];
  actionsAtLimit: string[];
  usage: UsageItem[];
  recommendations: string[];
  generalTips: string[];
}

export interface ProviderLimit {
  action: string;
  dailyLimit: number;
  weeklyLimit?: number;
  monthlyLimit?: number;
  description: string;
  recommendations: string[];
}

export interface ProviderLimits {
  provider: string;
  lastUpdated: string;
  generalRecommendations: string[];
  limits: ProviderLimit[];
}

export const usageApi = {
  getLimits: async (): Promise<ProviderLimits> => {
    const res = await fetch(`${API_BASE}/usage/limits`);
    if (!res.ok) throw new Error('Failed to fetch limits');
    return res.json();
  },

  getSummary: async (linkedinAccountId: number): Promise<UsageSummary> => {
    const res = await fetch(`${API_BASE}/usage/summary/${linkedinAccountId}`);
    if (!res.ok) throw new Error('Failed to fetch usage summary');
    return res.json();
  },

  getHistory: async (linkedinAccountId: number, days?: number): Promise<{ date: string; actions: { action: string; count: number }[] }[]> => {
    const res = await fetch(`${API_BASE}/usage/history/${linkedinAccountId}${days ? `?days=${days}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch usage history');
    return res.json();
  },

  checkLimit: async (linkedinAccountId: number, action: string): Promise<{ allowed: boolean; currentUsage: number; limit: number; warning?: string }> => {
    const res = await fetch(`${API_BASE}/usage/check/${linkedinAccountId}/${action}`);
    if (!res.ok) throw new Error('Failed to check limit');
    return res.json();
  },

  track: async (linkedinAccountId: number, action: string, count?: number): Promise<void> => {
    await fetch(`${API_BASE}/usage/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ linkedinAccountId, action, count }),
    });
  },
};

export interface LeaderboardEntry {
  id: number;
  connectionUrn: string;
  connectionName: string;
  connectionHeadline: string;
  connectionAvatar: string;
  likesGiven: number;
  commentsGiven: number;
  sharesGiven: number;
  totalEngagements: number;
  engagementScore: number;
  lastEngagedAt: string;
}

export interface ContentInsights {
  bestHours: string[];
  bestDays: string[];
  bestContentTypes: { type: string; count: number; avgEngagement: number }[];
  recommendations: string[];
  analyzedPosts: number;
}

export interface PostAnalytics {
  id: string;
  content: string;
  postUrl: string;
  postedAt: string;
  reactions: number;
  comments: number;
  shares: number;
  impressions: number;
  engagementRate: string;
  postType: string;
}

export interface TrendingContent {
  id?: number;
  source: string;
  sourceUrl: string | null;
  title: string | null;
  content: string;
  authorName: string | null;
  publishedAt: string | null;
  thumbnailUrl?: string | null;
  topics: string[];
  relevanceScore: number;
  engagementScore: number;
  likes: number;
  comments: number;
  shares: number;
  velocity?: string;
  clusterId?: string;
  isRead?: boolean;
  isSaved?: boolean;
}

export const intelligenceApi = {
  getTrending: async (userId: number, options?: { sources?: string[]; topics?: string[]; refresh?: boolean }): Promise<{ items: TrendingContent[]; cached: boolean }> => {
    const params = new URLSearchParams();
    if (options?.sources?.length) params.set('sources', options.sources.join(','));
    if (options?.topics?.length) params.set('topics', options.topics.join(','));
    if (options?.refresh) params.set('refresh', 'true');
    
    const res = await fetch(`${API_BASE}/intelligence/trending/${userId}?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch trending content');
    return res.json();
  },

  getCached: async (userId: number): Promise<{ items: TrendingContent[] }> => {
    const res = await fetch(`${API_BASE}/intelligence/cached/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch cached content');
    return res.json();
  },

  getTopics: async (userId: number): Promise<{ topics: string[] }> => {
    const res = await fetch(`${API_BASE}/intelligence/topics/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch topics');
    return res.json();
  },

  markAsRead: async (contentId: number): Promise<void> => {
    await fetch(`${API_BASE}/intelligence/read/${contentId}`, { method: 'POST' });
  },

  toggleSave: async (contentId: number): Promise<{ isSaved: boolean }> => {
    const res = await fetch(`${API_BASE}/intelligence/save/${contentId}`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to toggle save');
    return res.json();
  },

  webSearch: async (query: string): Promise<{ results: any[] }> => {
    const res = await fetch(`${API_BASE}/intelligence/web-search?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Failed to search web');
    return res.json();
  },
};

export interface ResearchBriefing {
  id: number;
  userId: number;
  topic?: string;
  title?: string;
  summary: string;
  keyInsights: Array<{ insight: string; actionable: boolean; importance: string } | string>;
  sources: Array<{ title: string; url: string; snippet: string; source?: string }>;
  contentIdeas: string[];
  createdAt: string;
}

export interface Headline {
  title: string;
  url: string;
  source: string;
  publishedAt?: string;
}

export interface HeadlinesResponse {
  headlines: Headline[];
  topics: string[];
  message?: string;
}

export const researchApi = {
  getBriefings: async (userId: number): Promise<ResearchBriefing[]> => {
    const res = await fetch(`${API_BASE}/research/briefings/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch research briefings');
    return res.json();
  },

  runResearch: async (userId: number): Promise<ResearchBriefing> => {
    const res = await fetch(`${API_BASE}/research/run/${userId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (!res.ok) throw new Error('Research failed');
    return res.json();
  },

  getHeadlines: async (userId: number): Promise<HeadlinesResponse> => {
    const res = await fetch(`${API_BASE}/research/headlines/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch headlines');
    return res.json();
  },

  getTrends: async (userId: number): Promise<TrendsResponse> => {
    const res = await fetch(`${API_BASE}/research/trends/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch trends');
    return res.json();
  },
};

export interface TrendData {
  topic: string;
  data: Array<{ time: string; value: number; date: string }>;
}

export interface RelatedQueries {
  topic: string;
  queries: string[];
}

export interface TrendsResponse {
  trends: TrendData[];
  relatedQueries: RelatedQueries[];
  topics: string[];
  message?: string;
}

export const analyticsApi = {
  getProfileViewers: async (userId: number): Promise<any> => {
    const res = await fetch(`${API_BASE}/analytics/profile-viewers/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch profile viewers');
    return res.json();
  },

  getLeaderboard: async (userId: number, limit = 20): Promise<LeaderboardEntry[]> => {
    const res = await fetch(`${API_BASE}/analytics/leaderboard/${userId}?limit=${limit}`);
    if (!res.ok) throw new Error('Failed to fetch leaderboard');
    return res.json();
  },

  buildLeaderboard: async (userId: number): Promise<{ success: boolean; processed: number; leaderboard: LeaderboardEntry[] }> => {
    const res = await fetch(`${API_BASE}/analytics/build-leaderboard/${userId}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to build leaderboard');
    return res.json();
  },

  getGrowthMetrics: async (userId: number, days = 30): Promise<any[]> => {
    const res = await fetch(`${API_BASE}/analytics/growth/${userId}?days=${days}`);
    if (!res.ok) throw new Error('Failed to fetch growth metrics');
    return res.json();
  },

  getPostAnalytics: async (userId: number, limit = 20): Promise<{ posts: PostAnalytics[]; summary: any }> => {
    const res = await fetch(`${API_BASE}/analytics/posts/${userId}?limit=${limit}`);
    if (!res.ok) throw new Error('Failed to fetch post analytics');
    return res.json();
  },

  getInsights: async (userId: number): Promise<ContentInsights> => {
    const res = await fetch(`${API_BASE}/analytics/insights/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch insights');
    return res.json();
  },
};

// Automation Logs
export interface AutomationLog {
  id: number;
  userId: number;
  linkedinAccountId?: number;
  provider: string;
  taskType: string;
  status: string;
  query?: string;
  parameters?: Record<string, any>;
  itemsFound?: number;
  durationMs?: number;
  error?: string;
  startedAt: string;
  completedAt?: string;
}

export const automationApi = {
  getLogs: async (userId: number, limit = 50, provider?: string): Promise<{ logs: AutomationLog[] }> => {
    let url = `${API_BASE}/automation/logs/${userId}?limit=${limit}`;
    if (provider) {
      url += `&provider=${encodeURIComponent(provider)}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch automation logs');
    return res.json();
  },
};

// Scraper Settings
export interface ScraperSettings {
  userId: number;
  linkedinLimit: number;
  quoraLimit: number;
  redditLimit: number;
}

export const scraperSettingsApi = {
  get: async (userId: number): Promise<ScraperSettings> => {
    const res = await fetch(`${API_BASE}/settings/scraper/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch scraper settings');
    return res.json();
  },
  
  update: async (userId: number, settings: Partial<ScraperSettings>): Promise<ScraperSettings> => {
    const res = await fetch(`${API_BASE}/settings/scraper/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error('Failed to update scraper settings');
    return res.json();
  },
};
