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
