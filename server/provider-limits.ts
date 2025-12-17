export interface ProviderLimit {
  action: string;
  dailyLimit: number;
  weeklyLimit?: number;
  monthlyLimit?: number;
  description: string;
  recommendations: string[];
  paidAccountLimit?: number;
  freeAccountLimit?: number;
}

export interface ProviderLimits {
  provider: string;
  lastUpdated: string;
  generalRecommendations: string[];
  limits: ProviderLimit[];
}

export const LINKEDIN_LIMITS: ProviderLimits = {
  provider: 'linkedin',
  lastUpdated: '2024-12-17',
  generalRecommendations: [
    'Space out all calls randomly rather than at regular intervals to emulate human behavior',
    'Distribute actions across multiple time slots during working hours',
    'For new or inactive accounts, start with low quantities and increase gradually',
    'Accounts with fewer than ~150 connections may experience delivery issues',
    'Use only real accounts - fake accounts are well-detected by LinkedIn',
  ],
  limits: [
    {
      action: 'connection_request',
      dailyLimit: 100,
      weeklyLimit: 200,
      description: 'Connection requests (invitations) sent per day',
      paidAccountLimit: 100,
      freeAccountLimit: 5,
      recommendations: [
        'Paid accounts: 80-100 invitations per day, ~200 per week (with message up to 300 chars)',
        'Free accounts: ~5 invitations per month with message, 150 per week without note',
        'If you hit the limit, LinkedIn returns error 422/cannot_resend_yet',
      ],
    },
    {
      action: 'profile_view',
      dailyLimit: 100,
      description: 'Profile visits / profile retrievals per day',
      recommendations: [
        'Recommended ~100 profiles per account per day',
        'Sales Navigator or Recruiter accounts can perform additional requests',
        'Recruiter Lite has official limit of 2000 per day',
      ],
    },
    {
      action: 'search',
      dailyLimit: 1000,
      description: 'Search results retrieved per day',
      paidAccountLimit: 2500,
      freeAccountLimit: 1000,
      recommendations: [
        'Standard LinkedIn: max 1,000 profiles per search query',
        'Sales Navigator / Recruiter: max 2,500 profiles per search query',
        'Daily recommendation: 1,000 (standard) or 2,500 (Sales Nav) total profiles fetched',
        'To retrieve more results, use filters and perform multiple searches',
      ],
    },
    {
      action: 'message',
      dailyLimit: 100,
      description: 'Messages sent to connections per day',
      recommendations: [
        'Limit to 100 messages per day per account',
        'Space out messages randomly throughout the day',
      ],
    },
    {
      action: 'comment',
      dailyLimit: 100,
      description: 'Comments posted per day',
      recommendations: [
        'Limit to 100 comments per day per account',
        'Vary comment timing and content to appear natural',
      ],
    },
    {
      action: 'reaction',
      dailyLimit: 100,
      description: 'Reactions (likes) added per day',
      recommendations: [
        'Limit to 100 reactions per day per account',
        'Space reactions throughout the day',
      ],
    },
    {
      action: 'post_retrieval',
      dailyLimit: 100,
      description: 'Posts retrieved per day',
      recommendations: [
        'Limit to 100 post retrievals per day',
        'Use caching to reduce repeated fetches',
      ],
    },
    {
      action: 'company_profile',
      dailyLimit: 100,
      description: 'Company profiles retrieved per day',
      recommendations: [
        'Limit to 100 company profile views per day',
      ],
    },
    {
      action: 'inmail',
      dailyLimit: 50,
      monthlyLimit: 800,
      description: 'InMails sent per day',
      recommendations: [
        'InMail credits depend on LinkedIn subscription (Career: 5/month, Recruiter: thousands)',
        'Free InMails can be sent to open profiles (limit ~800/month)',
        'Space actions randomly and limit daily sends to 30-50',
        'Check available credits via the InMail balance API',
      ],
    },
    {
      action: 'relations_sync',
      dailyLimit: 5,
      description: 'Relations/invitation list polling per day',
      recommendations: [
        'Do not poll every hour or at fixed times - easily flagged as automation',
        'Use the new_relation webhook for detecting accepted invitations',
        'After initial sync, retrieve first page only a few times a day with random intervals',
      ],
    },
  ],
};

export function getLimit(action: string, isPaidAccount: boolean = true): ProviderLimit | undefined {
  const limit = LINKEDIN_LIMITS.limits.find(l => l.action === action);
  if (!limit) return undefined;
  
  return {
    ...limit,
    dailyLimit: isPaidAccount 
      ? (limit.paidAccountLimit || limit.dailyLimit)
      : (limit.freeAccountLimit || limit.dailyLimit),
  };
}

export function getAllLimits(): ProviderLimits {
  return LINKEDIN_LIMITS;
}

export function getOptimizationTips(action: string): string[] {
  const limit = LINKEDIN_LIMITS.limits.find(l => l.action === action);
  return [
    ...LINKEDIN_LIMITS.generalRecommendations,
    ...(limit?.recommendations || []),
  ];
}

export function calculateUsagePercentage(currentUsage: number, action: string, isPaidAccount: boolean = true): number {
  const limit = getLimit(action, isPaidAccount);
  if (!limit) return 0;
  return Math.min(100, Math.round((currentUsage / limit.dailyLimit) * 100));
}

export function isApproachingLimit(currentUsage: number, action: string, isPaidAccount: boolean = true, threshold: number = 0.8): boolean {
  const limit = getLimit(action, isPaidAccount);
  if (!limit) return false;
  return currentUsage >= limit.dailyLimit * threshold;
}

export function isOverLimit(currentUsage: number, action: string, isPaidAccount: boolean = true): boolean {
  const limit = getLimit(action, isPaidAccount);
  if (!limit) return false;
  return currentUsage >= limit.dailyLimit;
}
