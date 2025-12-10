// Mock Data for the Strategic Authority Engagement Platform

export type DISCProfile = {
  type: string;
  label: string;
  description: string;
  color: string;
};

export type LinkedInPost = {
  id: string;
  author: {
    name: string;
    title: string;
    avatar: string;
    company: string;
  };
  content: string;
  postedAt: string;
  stats: {
    likes: number;
    comments: number;
  };
  strategicScore: number;
  fitTags: string[];
  discProfile: string; // e.g., "D", "I", "S", "C"
};

export type CommentAnalysis = {
  id: string;
  author: string;
  title: string;
  content: string;
  fitScore: number;
  sentiment: 'Urgent Need' | 'Challenging' | 'Curious' | 'Neutral';
};

export const MOCK_POSTS: LinkedInPost[] = [
  {
    id: "1",
    author: {
      name: "Sarah Jenkins",
      title: "VP of Sales @ TechFlow",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150&h=150",
      company: "TechFlow"
    },
    content: "We've been struggling with attribution models for our enterprise clients. The traditional multi-touch approach just isn't cutting it with the new privacy regulations. Anyone else seeing a massive drop in visibility? #Sales #MarTech #Attribution",
    postedAt: "2h ago",
    stats: { likes: 142, comments: 28 },
    strategicScore: 94,
    fitTags: ["Target VP Found", "High Intent", "Core Pain Point"],
    discProfile: "D"
  },
  {
    id: "2",
    author: {
      name: "David Chen",
      title: "Founder & CEO @ ScaleUp",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150&h=150",
      company: "ScaleUp"
    },
    content: "Controversial opinion: Most SDR teams are measuring the wrong KPIs. Volume is dead. Relevance is the only metric that matters in 2025. Stop spamming, start researching.",
    postedAt: "45m ago",
    stats: { likes: 89, comments: 15 },
    strategicScore: 88,
    fitTags: ["Decision Maker", "Trending Topic"],
    discProfile: "C"
  },
  {
    id: "3",
    author: {
      name: "Elena Rodriguez",
      title: "Head of Growth @ DataMind",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150&h=150",
      company: "DataMind"
    },
    content: "Just wrapped up our Q3 planning. The biggest challenge isn't acquiring data, it's making it actionable for the frontline sales team without overwhelming them.",
    postedAt: "5h ago",
    stats: { likes: 210, comments: 56 },
    strategicScore: 76,
    fitTags: ["Target Industry"],
    discProfile: "S"
  }
];

export const MOCK_COMMENTS: CommentAnalysis[] = [
  {
    id: "c1",
    author: "Michael Ross",
    title: "Sales Director",
    content: "Exactly. We switched to a time-decay model and it's still messy.",
    fitScore: 85,
    sentiment: "Urgent Need"
  },
  {
    id: "c2",
    author: "Jessica Lee",
    title: "Marketing Ops",
    content: "Have you tried server-side tracking? It helps a bit.",
    fitScore: 60,
    sentiment: "Neutral"
  },
  {
    id: "c3",
    author: "Tom Baker",
    title: "CRO @ EnterpriseCo",
    content: "The issue is dark social. You can't track what happens in Slack communities.",
    fitScore: 92,
    sentiment: "Challenging"
  }
];

export const DISC_TYPES: Record<string, DISCProfile> = {
  "D": {
    type: "D",
    label: "Dominance",
    description: "Results-oriented, direct, competitive. Values brevity and bottom-line results.",
    color: "bg-red-500"
  },
  "I": {
    type: "I",
    label: "Influence",
    description: "Enthusiastic, optimistic, collaborative. Values relationships and recognition.",
    color: "bg-yellow-500"
  },
  "S": {
    type: "S",
    label: "Steadiness",
    description: "Sincere, patient, modest. Values cooperation and dependability.",
    color: "bg-green-500"
  },
  "C": {
    type: "C",
    label: "Conscientiousness",
    description: "Analytical, precise, private. Values quality, accuracy, and expertise.",
    color: "bg-blue-500"
  }
};

export const TRENDING_TOPICS = [
  {
    id: "t1",
    name: "AI in Sales Enablement",
    growth: "+145%",
    relevance: "High",
    description: "Discussion shifting from 'will AI replace us' to 'how to augment SDRs'."
  },
  {
    id: "t2",
    name: "Privacy-First Attribution",
    growth: "+82%",
    relevance: "Critical",
    description: "Major concern for VPs due to new regulations impacting ROI tracking."
  },
  {
    id: "t3",
    name: "Founder-Led Sales",
    growth: "+60%",
    relevance: "Medium",
    description: "Rising interest in early-stage founders doing their own closing."
  },
  {
    id: "t4",
    name: "RevOps Integration",
    growth: "+45%",
    relevance: "Medium",
    description: "Breaking down silos between marketing, sales, and CS."
  }
];

export type EngagePost = {
  id: string;
  platform: 'LinkedIn' | 'Reddit' | 'Quora';
  author: string;
  title?: string;
  content: string;
  postedAt: string;
  engagement: {
    likes?: number;
    upvotes?: number;
    comments: number;
    shares?: number;
  };
  topic: string;
  trustScore: number;
  url?: string;
};

export const MOCK_ENGAGE_POSTS: EngagePost[] = [
  {
    id: "e1",
    platform: "Reddit",
    author: "SaaS_Founder_99",
    title: "How do you handle attribution in 2025?",
    content: "I'm seeing a lot of conflicting advice on attribution models. With cookies going away, what are you all using? HubSpot? GA4? Custom solutions? I feel like I'm flying blind compared to 2 years ago.",
    postedAt: "3h ago",
    engagement: { upvotes: 45, comments: 12 },
    topic: "Attribution",
    trustScore: 85,
    url: "https://reddit.com/r/saas"
  },
  {
    id: "e2",
    platform: "Quora",
    author: "James Wilson",
    title: "Is outbound sales dead for B2B SaaS?",
    content: "With the rise of AI and automation, is traditional cold calling and emailing still effective, or should we focus purely on inbound and PLG motions?",
    postedAt: "5h ago",
    engagement: { upvotes: 12, comments: 8 },
    topic: "Sales Strategy",
    trustScore: 92,
    url: "https://quora.com"
  },
  {
    id: "e3",
    platform: "LinkedIn",
    author: "Sarah Jenkins",
    content: "Unpopular opinion: The best attribution model is asking your customers 'How did you hear about us?'. No software can beat that direct feedback loop. #SaaS #Marketing",
    postedAt: "1h ago",
    engagement: { likes: 156, comments: 45 },
    topic: "Attribution",
    trustScore: 88,
    url: "https://linkedin.com"
  },
  {
    id: "e4",
    platform: "Reddit",
    author: "RevOps_Wizard",
    title: "Tech Stack for $10M ARR",
    content: "We just hit $10M ARR and our current stack (HubSpot + spreadsheets) is breaking. What are you using for revenue intelligence? Gong? Clari?",
    postedAt: "1d ago",
    engagement: { upvotes: 120, comments: 34 },
    topic: "RevOps",
    trustScore: 78,
    url: "https://reddit.com/r/sales"
  }
];

export type PodMember = {
  id: string;
  name: string;
  avatar: string;
  title: string;
  company: string;
  score: number;
  rank: number;
  streak: number;
};

export type PodPost = {
  id: string;
  authorId: string;
  content: string;
  postedAt: string;
  engagementGoal: string; // e.g., "Seeking thoughtful comments"
  currentEngagements: number;
  maxEngagements: number;
  topics: string[];
};

export const MOCK_POD_MEMBERS: PodMember[] = [
  {
    id: "m1",
    name: "Alex Rivera",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150&h=150",
    title: "Founder",
    company: "15signals",
    score: 842,
    rank: 4,
    streak: 12
  },
  {
    id: "m2",
    name: "Sarah Chen",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150&h=150",
    title: "VP Marketing",
    company: "GrowthFlow",
    score: 1250,
    rank: 1,
    streak: 45
  },
  {
    id: "m3",
    name: "Marcus Johnson",
    avatar: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=150&h=150",
    title: "SaaS Consultant",
    company: "MJ Consulting",
    score: 980,
    rank: 2,
    streak: 20
  },
  {
    id: "m4",
    name: "Emily Davis",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150&h=150",
    title: "Head of Sales",
    company: "CloseIt",
    score: 920,
    rank: 3,
    streak: 8
  },
  {
    id: "m5",
    name: "David Kim",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150&h=150",
    title: "CRO",
    company: "ScaleFast",
    score: 750,
    rank: 5,
    streak: 3
  }
];

export const MOCK_POD_POSTS: PodPost[] = [
  {
    id: "pp1",
    authorId: "m2",
    content: "Just published our annual 'State of B2B Marketing' report. Would love your insights on the 'AI Adoption' section specifically. It's quite controversial.",
    postedAt: "10m ago",
    engagementGoal: "Thoughtful comments on AI",
    currentEngagements: 4,
    maxEngagements: 10,
    topics: ["Marketing", "AI"]
  },
  {
    id: "pp2",
    authorId: "m3",
    content: "Sharing my framework for handling 'budget objections' in 2025. It's a carousel. A simple repost or like would be super helpful to get initial traction!",
    postedAt: "1h ago",
    engagementGoal: "Reposts & Likes",
    currentEngagements: 8,
    maxEngagements: 15,
    topics: ["Sales", "Negotiation"]
  },
  {
    id: "pp3",
    authorId: "m4",
    content: "We're hiring 5 new SDRs. If you know anyone in the SaaS space looking for a breakout role, please tag them in the comments.",
    postedAt: "2h ago",
    engagementGoal: "Tags & Shares",
    currentEngagements: 12,
    maxEngagements: 20,
    topics: ["Hiring", "Sales"]
  }
];
