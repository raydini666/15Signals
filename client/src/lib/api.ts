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

    getAccounts: async (userId: number) => {
      const res = await fetch(`${API_BASE}/linkedin/accounts/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch LinkedIn accounts');
      return res.json();
    },
  },
};
