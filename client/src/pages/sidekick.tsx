import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Robot, 
  Sparkle, 
  Brain, 
  Lightbulb, 
  MagnifyingGlass,
  ArrowRight,
  CircleNotch,
  CheckCircle,
  Warning,
  Link as LinkIcon,
  Article,
  Lightning,
  Plus,
  X,
  Newspaper,
  TrendUp,
  Clock,
  Target,
  UsersThree,
  ChartLineUp,
  Crown,
  Buildings,
  Gear,
  CaretRight,
  ChatCircle,
  PaperPlaneTilt,
  ArrowCounterClockwise,
  PencilSimple,
  LinkedinLogo,
  UserCircle,
  Compass,
  Circle,
  CaretDown,
  CaretUp,
  XCircle
} from "@phosphor-icons/react";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";

const ONBOARDING_QUESTIONS = [
  {
    id: "target_audience",
    question: "Who do you help? Describe your ideal client - their role, company type, and industry.",
    placeholder: "e.g., VP of Sales at B2B SaaS startups (Series A-B) in the tech industry...",
    helperText: "Be specific - role + company stage + industry helps us find the right conversations",
    chips: ["SaaS Founders", "Sales Leaders", "Marketing Heads", "Agency Owners", "Startup CEOs", "Enterprise Execs"],
    transition: "Great! Now let's understand the problems you solve for them.",
  },
  {
    id: "website_url",
    question: "Share your website URL and I'll learn about your business automatically. (Optional)",
    placeholder: "e.g., https://yourcompany.com",
    helperText: "I'll extract your services, positioning, and value proposition to speed things up",
    chips: [],
    isOptional: true,
    isWebsiteField: true,
    transition: "Perfect! Now tell me about the problems you solve.",
  },
  {
    id: "problems_solved",
    question: "What's the #1 problem you solve? What pain point keeps your clients up at night?",
    placeholder: "e.g., They struggle to hire quality salespeople and build consistent sales processes...",
    helperText: "Focus on the urgent, painful problem - not your solution yet",
    chips: ["Scaling challenges", "Revenue growth", "Hiring struggles", "Process gaps", "Market positioning", "Lead generation"],
    transition: "Now I need to understand what makes YOUR approach special.",
  },
  {
    id: "unique_approach",
    question: "What makes your approach different? Why do clients choose you over alternatives?",
    placeholder: "e.g., I combine data-driven frameworks with hands-on coaching, not just theory...",
    helperText: "Your methodology, experience, or perspective that sets you apart",
    chips: ["Data-driven", "Hands-on", "Proven frameworks", "Industry experience", "Personalized", "Results-focused"],
    transition: "Almost there! Let's shape your content voice.",
  },
  {
    id: "content_direction",
    question: "What topics excite you most? What would you love to be known for?",
    placeholder: "e.g., Sales hiring strategies, outbound playbooks, startup GTM, leadership...",
    helperText: "These become your authority pillars - topics you'll own on LinkedIn",
    chips: ["Sales strategy", "Leadership", "GTM playbooks", "Hiring & teams", "Growth tactics", "Industry insights"],
    transition: "Now let's define your goals on LinkedIn.",
  },
  {
    id: "goals",
    question: "What are your main goals on LinkedIn? Select one or more, or add your own.",
    placeholder: "e.g., Get speaking opportunities, attract investors, build community...",
    helperText: "Pick from suggestions or type your own custom goals",
    chips: [],
    isGoalsField: true,
    goalOptions: ["build_authority", "generate_leads", "grow_network", "thought_leadership"],
    transition: "Great! Let's capture proof of your expertise.",
  },
  {
    id: "success_story",
    question: "Share a quick win - how did you help a client achieve real results?",
    placeholder: "e.g., Helped a Series A startup go from 2 to 15 SDRs in 6 months, tripling pipeline...",
    helperText: "Specific numbers and outcomes make your expertise tangible",
    chips: [],
    transition: "All done! Now I'll craft your unique thought leadership identity.",
  },
  {
    id: "content_style",
    question: "How do you naturally communicate? What's your authentic voice?",
    placeholder: "e.g., Direct and actionable, I tell it like it is with real examples...",
    helperText: "This ensures the content suggestions match how YOU actually speak",
    chips: ["Direct & bold", "Data-backed", "Storytelling", "Conversational", "Educational", "Contrarian"],
  },
] as const;

interface OnboardingSession {
  id: number;
  userId: number;
  status: string;
  currentStep: number;
  answers: Array<{ questionId: string; answer: string }>;
  extractedProfile: any;
  createdAt: string;
  completedAt: string | null;
}

interface BusinessProfile {
  id: number;
  userId: number;
  websiteUrl: string | null;
  businessName: string | null;
  businessDescription: string | null;
  industry: string | null;
  targetAudience: string | null;
  valueProposition: string | null;
  keyProducts: string[] | null;
  signatureTopics: string[] | null;
  suggestedSegments: SuggestedSegment[] | null;
  currentGoal: string | null;
  selectedGoals: string[] | null;
  customGoals: string[] | null;
  crawlStatus: string | null;
  lastCrawledAt: string | null;
}

interface SuggestedSegment {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  relevanceScore: number;
  isSelected: boolean;
}

const GOALS = {
  build_authority: { label: "Build Authority", icon: Crown, description: "Establish yourself as an expert", color: "rose" },
  generate_leads: { label: "Generate Leads", icon: Target, description: "Attract potential customers", color: "emerald" },
  grow_network: { label: "Grow Network", icon: UsersThree, description: "Expand connections", color: "blue" },
  thought_leadership: { label: "Thought Leadership", icon: ChartLineUp, description: "Shape industry trends", color: "purple" },
} as const;

function GoalsSelection({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [customGoal, setCustomGoal] = useState("");
  const [customGoals, setCustomGoals] = useState<string[]>([]);

  useEffect(() => {
    const parts: string[] = [];
    if (selectedGoals.length > 0) {
      parts.push(...selectedGoals.map(g => GOALS[g as keyof typeof GOALS]?.label || g));
    }
    if (customGoals.length > 0) {
      parts.push(...customGoals);
    }
    onChange(parts.join("; "));
  }, [selectedGoals, customGoals]);

  const toggleGoal = (goalId: string) => {
    setSelectedGoals(prev => 
      prev.includes(goalId) 
        ? prev.filter(g => g !== goalId)
        : [...prev, goalId]
    );
  };

  const addCustomGoal = () => {
    const trimmed = customGoal.trim();
    if (trimmed && !customGoals.includes(trimmed)) {
      setCustomGoals([...customGoals, trimmed]);
      setCustomGoal("");
    }
  };

  const removeCustomGoal = (goal: string) => {
    setCustomGoals(prev => prev.filter(g => g !== goal));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(GOALS).map(([id, goal]) => {
          const Icon = goal.icon;
          const isSelected = selectedGoals.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleGoal(id)}
              className={`p-3 rounded-lg border text-left transition-all ${
                isSelected 
                  ? 'border-rose-500 bg-rose-50 ring-1 ring-rose-500' 
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
              data-testid={`goal-${id}`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-5 w-5 ${isSelected ? 'text-rose-500' : 'text-slate-400'}`} weight={isSelected ? "fill" : "regular"} />
                <span className={`text-sm font-medium ${isSelected ? 'text-rose-600' : 'text-slate-700'}`}>
                  {goal.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{goal.description}</p>
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-slate-600">Add your own goals</label>
        <div className="flex gap-2">
          <Input
            value={customGoal}
            onChange={(e) => setCustomGoal(e.target.value)}
            placeholder={placeholder}
            className="flex-1 text-sm"
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomGoal())}
            data-testid="input-custom-goal"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={addCustomGoal}
            disabled={!customGoal.trim()}
            data-testid="button-add-custom-goal"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {customGoals.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {customGoals.map((goal, i) => (
              <Badge key={i} variant="secondary" className="gap-1 pr-1">
                {goal}
                <button
                  type="button"
                  onClick={() => removeCustomGoal(goal)}
                  className="ml-1 hover:text-red-500"
                  data-testid={`remove-custom-goal-${i}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface ResearchBriefing {
  id: number;
  topics: string[];
  title: string;
  summary: string;
  keyInsights: Array<{
    insight: string;
    importance: "high" | "medium" | "low";
    actionable: boolean;
  }>;
  sources: Array<{
    title: string;
    url: string;
    snippet: string;
    source: string;
  }>;
  contentIdeas: string[];
  searchIterations: number;
  qualityScore: number;
  status: string;
  createdAt: string;
}

interface OnboardingProgress {
  id: number;
  userId: number;
  linkedInConnectedAt: string | null;
  profileAnalyzedAt: string | null;
  icpCompletedAt: string | null;
  contentDiscoveredAt: string | null;
  firstEngagementAt: string | null;
}

interface ProfileCategory {
  name: string;
  score: number;
  maxScore: number;
  status: "missing" | "weak" | "good" | "excellent";
  tips: string[];
}

interface ProfileStrengthResult {
  overallScore: number;
  level: "Beginner" | "Intermediate" | "Advanced" | "Expert" | "All-Star";
  categories: ProfileCategory[];
  recommendations: string[];
}

interface TopicSuggestion {
  topic: string;
  reasoning: string;
  urgency: "high" | "medium" | "low";
  source: string;
  relatedTopics?: string[];
  confidence: number;
}

interface ContentGap {
  area: string;
  description: string;
  suggestedTopics: string[];
  priority: "high" | "medium" | "low";
  icpRelevance: string;
}

interface ResearchRecommendation {
  type: "deep_dive" | "quick_scan" | "monitor";
  topic: string;
  reasoning: string;
  suggestedSources: string[];
  timing: "urgent" | "this_week" | "when_convenient";
  estimatedTime: string;
}

interface SidekickInsights {
  context: any;
  topicSuggestions: TopicSuggestion[];
  contentGaps: ContentGap[];
  researchRecommendations: ResearchRecommendation[];
}

const LAUNCHPAD_STEPS = [
  { id: "connect_linkedin", label: "Connect LinkedIn", description: "Link your account to start building your brand", icon: LinkedinLogo, href: "/settings" },
  { id: "analyze_profile", label: "Check Profile Strength", description: "See how your LinkedIn profile measures up", icon: UserCircle, href: "/profile-insights" },
  { id: "complete_icp", label: "Define Your Audience", description: "Tell The Sidekick about your ideal clients", icon: Robot, action: "onboarding" },
  { id: "discover_content", label: "Discover Content", description: "Find trending posts relevant to your expertise", icon: Compass, href: "/discovery" },
  { id: "complete_setup", label: "Complete Setup", description: "Generate your personalized thought leadership profile", icon: CheckCircle, action: "complete" },
] as const;

const DEMO_USER_ID = 1;

export default function SidekickPage() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [topics, setTopics] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [activeTab, setActiveTab] = useState("research");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [localStep, setLocalStep] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<Array<{ questionId: string; answer: string }>>([]);
  const [isCompleting, setIsCompleting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [inlineOnboardingStep, setInlineOnboardingStep] = useState(0);
  const [hideGettingStarted, setHideGettingStarted] = useState(false);
  const [inlineAnswers, setInlineAnswers] = useState<Array<{ questionId: string; answer: string }>>([]);
  const [inlineCurrentAnswer, setInlineCurrentAnswer] = useState("");
  const [prefillSuggestions, setPrefillSuggestions] = useState<Record<string, string>>({});
  const [websiteAnalysis, setWebsiteAnalysis] = useState<{
    businessName: string;
    businessDescription: string;
    services: string[];
    targetAudience: string;
    valueProposition: string;
    industry: string;
    suggestedTopics: string[];
    communicationStyle: string;
  } | null>(null);

  const { data: businessProfile, isLoading: loadingProfile } = useQuery<BusinessProfile | null>({
    queryKey: ['business-profile', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/business-profile/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const { data: onboardingProgress } = useQuery<OnboardingProgress | null>({
    queryKey: ['onboarding-progress', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/onboarding-progress/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const { data: onboardingSession } = useQuery<OnboardingSession | null>({
    queryKey: ['onboarding-session', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const { data: profileStrength, isLoading: loadingStrength, refetch: refetchStrength } = useQuery<ProfileStrengthResult | null>({
    queryKey: ['profile-strength', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/profile-strength/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: expandedStep === "analyze_profile",
  });

  const [showInsights, setShowInsights] = useState(false);
  
  const { data: sidekickInsights, isLoading: loadingInsights, refetch: refetchInsights } = useQuery<SidekickInsights | null>({
    queryKey: ['sidekick-insights', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/sidekick/insights/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: showInsights,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (onboardingSession) {
      setLocalStep(onboardingSession.currentStep);
      setLocalAnswers(onboardingSession.answers || []);
      setInlineAnswers(onboardingSession.answers || []);
      setInlineOnboardingStep(onboardingSession.currentStep);
      
      const metadata = onboardingSession.metadata as any;
      if (metadata?.prefillSuggestions) {
        setPrefillSuggestions(metadata.prefillSuggestions);
      }
      if (metadata?.websiteAnalysis) {
        setWebsiteAnalysis(metadata.websiteAnalysis);
      }
      setHydratedFromSession(true);
    }
  }, [onboardingSession]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localAnswers, localStep]);

  const [hydratedFromSession, setHydratedFromSession] = useState(false);
  const lastAppliedRef = useRef<{ step: number; value: string } | null>(null);
  
  useEffect(() => {
    if (!hydratedFromSession) return;
    
    if (inlineOnboardingStep < ONBOARDING_QUESTIONS.length) {
      const questionId = ONBOARDING_QUESTIONS[inlineOnboardingStep].id;
      const savedAnswer = inlineAnswers.find(a => a.questionId === questionId);
      const prefill = prefillSuggestions[questionId];
      
      const targetValue = savedAnswer?.answer || prefill || "";
      
      const isNewStep = lastAppliedRef.current?.step !== inlineOnboardingStep;
      const fieldIsEmpty = !inlineCurrentAnswer;
      const fieldMatchesLastApplied = lastAppliedRef.current?.step === inlineOnboardingStep && 
                                       lastAppliedRef.current?.value === inlineCurrentAnswer;
      
      if (isNewStep) {
        setInlineCurrentAnswer(targetValue);
        lastAppliedRef.current = { step: inlineOnboardingStep, value: targetValue };
      } else if (targetValue && targetValue !== inlineCurrentAnswer && (fieldIsEmpty || fieldMatchesLastApplied)) {
        setInlineCurrentAnswer(targetValue);
        lastAppliedRef.current = { step: inlineOnboardingStep, value: targetValue };
      }
    }
  }, [inlineOnboardingStep, prefillSuggestions, hydratedFromSession, inlineAnswers, inlineCurrentAnswer]);

  const startOnboardingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/start`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to start onboarding');
      return res.json();
    },
    onSuccess: (session) => {
      setLocalStep(0);
      setLocalAnswers([]);
      setCurrentAnswer("");
      setShowOnboarding(true);
      queryClient.invalidateQueries({ queryKey: ['onboarding-session', DEMO_USER_ID] });
    },
  });

  const submitAnswerMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, answer }),
      });
      if (!res.ok) throw new Error('Failed to submit answer');
      return res.json();
    },
    onSuccess: (data) => {
      const newAnswers = [...localAnswers];
      const existingIdx = newAnswers.findIndex(a => a.questionId === ONBOARDING_QUESTIONS[localStep].id);
      if (existingIdx >= 0) {
        newAnswers[existingIdx] = { questionId: ONBOARDING_QUESTIONS[localStep].id, answer: currentAnswer };
      } else {
        newAnswers.push({ questionId: ONBOARDING_QUESTIONS[localStep].id, answer: currentAnswer });
      }
      setLocalAnswers(newAnswers);
      setCurrentAnswer("");
      setLocalStep(localStep + 1);
      queryClient.invalidateQueries({ queryKey: ['onboarding-session', DEMO_USER_ID] });
    },
  });

  const completeOnboardingMutation = useMutation({
    mutationFn: async ({ currentGoal, selectedGoals, customGoals }: { currentGoal: string; selectedGoals?: string[]; customGoals?: string[] }) => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentGoal, selectedGoals, customGoals }),
      });
      if (!res.ok) throw new Error('Failed to complete onboarding');
      return res.json();
    },
    onSuccess: () => {
      setShowOnboarding(false);
      setIsCompleting(false);
      queryClient.invalidateQueries({ queryKey: ['business-profile', DEMO_USER_ID] });
      queryClient.invalidateQueries({ queryKey: ['onboarding-session', DEMO_USER_ID] });
      setLocation("/knowledge-briefing");
    },
    onError: (error) => {
      setIsCompleting(false);
      toast.error("Failed to analyze your answers. Please try again.");
    },
  });

  const resetOnboardingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/reset`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to reset onboarding');
      return res.json();
    },
    onSuccess: () => {
      setLocalStep(0);
      setLocalAnswers([]);
      setCurrentAnswer("");
      queryClient.invalidateQueries({ queryKey: ['onboarding-session', DEMO_USER_ID] });
    },
  });

  const analyzeWebsiteMutation = useMutation({
    mutationFn: async (url: string) => {
      const res = await fetch('/api/sidekick/analyze-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, userId: DEMO_USER_ID }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to analyze website');
      }
      return res.json();
    },
    onSuccess: (data) => {
      setWebsiteAnalysis(data.analysis);
      if (data.prefillSuggestions) {
        setPrefillSuggestions(data.prefillSuggestions);
      }
      toast.success("Website analyzed! We've learned about your business.");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to analyze website");
    },
  });

  const editAnswerMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/answer`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, answer }),
      });
      if (!res.ok) throw new Error('Failed to edit answer');
      return res.json();
    },
    onSuccess: (data) => {
      const session = data.session;
      setLocalAnswers(session.answers || []);
      setLocalStep(session.currentStep);
      setCurrentAnswer("");
      queryClient.invalidateQueries({ queryKey: ['onboarding-session', DEMO_USER_ID] });
    },
  });

  const [isEditing, setIsEditing] = useState(false);

  const handleSubmitAnswer = () => {
    if (!currentAnswer.trim()) return;
    
    if (isEditing) {
      editAnswerMutation.mutate({
        questionId: ONBOARDING_QUESTIONS[localStep].id,
        answer: currentAnswer.trim(),
      });
      setIsEditing(false);
    } else {
      submitAnswerMutation.mutate({
        questionId: ONBOARDING_QUESTIONS[localStep].id,
        answer: currentAnswer.trim(),
      });
    }
  };

  const handleEditAnswer = (idx: number, answer: { questionId: string; answer: string }) => {
    const questionIndex = ONBOARDING_QUESTIONS.findIndex(q => q.id === answer.questionId);
    setLocalStep(questionIndex);
    setCurrentAnswer(answer.answer);
    setLocalAnswers(localAnswers.slice(0, idx));
    setIsEditing(true);
  };

  const handleCompleteOnboarding = () => {
    setIsCompleting(true);
    
    // Extract goals from the answers
    const answersToCheck = localAnswers.length > 0 ? localAnswers : inlineAnswers;
    const goalsAnswer = answersToCheck.find(a => a.questionId === 'goals')?.answer || '';
    
    // Parse selected predefined goals
    const goalKeys = Object.keys(GOALS);
    const selectedGoals: string[] = [];
    const customGoals: string[] = [];
    
    if (goalsAnswer) {
      const parts = goalsAnswer.split(';').map(p => p.trim()).filter(Boolean);
      for (const part of parts) {
        const matchedKey = goalKeys.find(k => GOALS[k as keyof typeof GOALS].label === part);
        if (matchedKey) {
          selectedGoals.push(matchedKey);
        } else {
          customGoals.push(part);
        }
      }
    }
    
    completeOnboardingMutation.mutate({ 
      currentGoal: selectedGoals[0] || businessProfile?.currentGoal || 'build_authority',
      selectedGoals,
      customGoals
    });
  };

  const { data: briefings, isLoading: loadingBriefings } = useQuery<ResearchBriefing[]>({
    queryKey: ["/api/research/briefings", DEMO_USER_ID],
    queryFn: async () => {
      const response = await fetch(`/api/research/briefings/${DEMO_USER_ID}`);
      if (!response.ok) throw new Error("Failed to load briefings");
      return response.json();
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: async (currentGoal: string) => {
      const res = await fetch(`/api/business-profile/${DEMO_USER_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentGoal }),
      });
      if (!res.ok) throw new Error('Failed to update goal');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-profile', DEMO_USER_ID] });
      toast.success("Goal updated!");
    },
  });

  const toggleSegmentMutation = useMutation({
    mutationFn: async ({ segmentId, isSelected }: { segmentId: string; isSelected: boolean }) => {
      const res = await fetch(`/api/business-profile/${DEMO_USER_ID}/segment/${segmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSelected }),
      });
      if (!res.ok) throw new Error('Failed to update segment');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-profile', DEMO_USER_ID] });
    },
  });

  const runResearchMutation = useMutation({
    mutationFn: async (researchTopics: string[]) => {
      const response = await apiRequest("POST", `/api/research/run/${DEMO_USER_ID}`, {
        topics: researchTopics,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/research/briefings", DEMO_USER_ID] });
      setTopics([]);
      toast.success("Research completed! Check Past Briefings.");
    },
  });

  const hasProfile = businessProfile && businessProfile.crawlStatus === 'completed';
  const currentGoal = businessProfile?.currentGoal || 'build_authority';
  const selectedSegments = (businessProfile?.suggestedSegments || []).filter(s => s.isSelected);
  
  const getTopicsFromSegments = () => {
    return selectedSegments.flatMap(s => s.keywords.slice(0, 2));
  };

  const addTopic = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !topics.includes(trimmed)) {
      setTopics([...topics, trimmed]);
      setInputValue("");
    }
  };

  const removeTopic = (topic: string) => {
    setTopics(topics.filter(t => t !== topic));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTopic();
    }
  };

  const startResearch = () => {
    if (topics.length > 0) {
      runResearchMutation.mutate(topics);
    }
  };

  const getImportanceBadgeColor = (importance: string) => {
    switch (importance) {
      case "high": return "bg-rose-100 text-rose-700 border-rose-200";
      case "medium": return "bg-amber-100 text-amber-700 border-amber-200";
      case "low": return "bg-slate-100 text-slate-600 border-slate-200";
      default: return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "newsapi": return <Newspaper className="h-4 w-4" />;
      case "jina": return <MagnifyingGlass className="h-4 w-4" />;
      default: return <LinkIcon className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Launchpad step completion check
  const isStepComplete = (stepId: string): boolean => {
    if (!onboardingProgress) return false;
    switch (stepId) {
      case "connect_linkedin": return !!onboardingProgress.linkedInConnectedAt;
      case "analyze_profile": return !!onboardingProgress.profileAnalyzedAt;
      case "complete_icp": return !!onboardingProgress.icpCompletedAt;
      case "discover_content": return !!onboardingProgress.contentDiscoveredAt;
      case "complete_setup": return !!hasProfile;
      default: return false;
    }
  };

  const completedStepsCount = LAUNCHPAD_STEPS.filter(s => isStepComplete(s.id)).length;
  const allStepsComplete = completedStepsCount === LAUNCHPAD_STEPS.length;
  const launchpadProgress = (completedStepsCount / LAUNCHPAD_STEPS.length) * 100;

  // Auto-enable insights when onboarding is complete
  useEffect(() => {
    if (hasProfile && allStepsComplete && !showInsights) {
      setShowInsights(true);
    }
  }, [hasProfile, allStepsComplete, showInsights]);

  // Find the next incomplete step
  const nextIncompleteStep = LAUNCHPAD_STEPS.find(s => !isStepComplete(s.id));

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Header with Profile Blurb */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center">
              <Robot className="h-6 w-6 text-rose-500" weight="fill" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900" data-testid="page-title">
                The Sidekick
              </h1>
              {hasProfile ? (
                <p className="text-slate-500 text-sm">
                  Helping <span className="font-medium text-slate-700">{businessProfile?.businessName}</span> with {GOALS[currentGoal as keyof typeof GOALS]?.label.toLowerCase()}
                </p>
              ) : (
                <p className="text-slate-500 text-sm">AI-powered deep research for thought leadership</p>
              )}
            </div>
          </div>
          
          <Link href="/settings">
            <Button variant="outline" size="sm" className="gap-2">
              <Gear className="h-4 w-4" />
              Configure Profile
            </Button>
          </Link>
        </div>

        {/* Profile Summary Card - only show after Getting Started is complete */}
        {hasProfile && allStepsComplete && (
          <Card className="border-rose-100 bg-gradient-to-r from-rose-50/50 to-white">
            <CardContent className="pt-4 pb-4 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                  <Buildings className="h-5 w-5 text-rose-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900">{businessProfile?.businessName}</h3>
                  <p className="text-sm text-slate-600 truncate">{businessProfile?.businessDescription}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="text-rose-600 border-rose-200 bg-rose-50">
                    {businessProfile?.industry}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startOnboardingMutation.mutate()}
                    disabled={startOnboardingMutation.isPending}
                    className="text-slate-500 hover:text-rose-600"
                    data-testid="button-refine-icp"
                  >
                    <ChatCircle className="h-4 w-4 mr-1" />
                    Refine ICP
                  </Button>
                </div>
              </div>
              
              <Separator className="bg-rose-100" />
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Link 
                  href="/settings"
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer hover:shadow-sm ${
                    businessProfile?.websiteUrl 
                      ? 'bg-emerald-50/50 border-emerald-200' 
                      : 'bg-slate-50 border-slate-200 hover:border-rose-200'
                  }`}
                  data-testid="config-domain"
                >
                  {businessProfile?.websiteUrl ? (
                    <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" weight="fill" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700">Domain</p>
                    <p className="text-xs text-slate-500 truncate">
                      {businessProfile?.websiteUrl || 'Add your website'}
                    </p>
                  </div>
                  <LinkIcon className={`h-4 w-4 ${businessProfile?.websiteUrl ? 'text-emerald-500' : 'text-slate-400'}`} />
                </Link>

                <button 
                  onClick={() => startOnboardingMutation.mutate()}
                  disabled={startOnboardingMutation.isPending}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer hover:shadow-sm text-left ${
                    businessProfile?.signatureTopics && businessProfile.signatureTopics.length > 0
                      ? 'bg-emerald-50/50 border-emerald-200' 
                      : 'bg-slate-50 border-slate-200 hover:border-rose-200'
                  }`}
                  data-testid="config-topics"
                >
                  {businessProfile?.signatureTopics && businessProfile.signatureTopics.length > 0 ? (
                    <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" weight="fill" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700">Root Topics</p>
                    <p className="text-xs text-slate-500 truncate">
                      {businessProfile?.signatureTopics && businessProfile.signatureTopics.length > 0
                        ? businessProfile.signatureTopics.slice(0, 2).join(', ')
                        : 'Define your expertise areas'}
                    </p>
                  </div>
                  <Lightbulb className={`h-4 w-4 ${businessProfile?.signatureTopics?.length ? 'text-emerald-500' : 'text-slate-400'}`} />
                </button>

                <div 
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                    businessProfile?.currentGoal 
                      ? 'bg-emerald-50/50 border-emerald-200' 
                      : 'bg-slate-50 border-slate-200'
                  }`}
                  data-testid="config-goals"
                >
                  {businessProfile?.currentGoal ? (
                    <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" weight="fill" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700">Goals</p>
                    <p className="text-xs text-slate-500 truncate">
                      {businessProfile?.currentGoal 
                        ? GOALS[businessProfile.currentGoal as keyof typeof GOALS]?.label 
                        : 'Set your primary goal'}
                    </p>
                  </div>
                  <Target className={`h-4 w-4 ${businessProfile?.currentGoal ? 'text-emerald-500' : 'text-slate-400'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Sidekick Insights - AI-powered suggestions (shows after Getting Started is complete) */}
        {hasProfile && allStepsComplete && (
          <Card className="border-blue-100 bg-gradient-to-r from-blue-50/30 to-white" data-testid="sidekick-insights">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Brain className="h-4 w-4 text-blue-600" weight="fill" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Sidekick Brain</CardTitle>
                    <CardDescription className="text-xs">
                      AI-powered insights based on your profile and activity
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowInsights(true);
                    refetchInsights();
                  }}
                  disabled={loadingInsights}
                  className="gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                  data-testid="button-refresh-insights"
                >
                  {loadingInsights ? (
                    <CircleNotch className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lightning className="h-4 w-4" weight="fill" />
                  )}
                  {loadingInsights ? 'Analyzing...' : 'Get Insights'}
                </Button>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              {loadingInsights && (
                <div className="flex items-center justify-center py-8">
                  <div className="flex flex-col items-center gap-3 text-slate-500">
                    <CircleNotch className="h-8 w-8 animate-spin text-blue-500" />
                    <p className="text-sm">Analyzing your profile and activity...</p>
                  </div>
                </div>
              )}
              
              {!loadingInsights && !sidekickInsights && showInsights && (
                <div className="flex items-center justify-center py-8">
                  <div className="flex flex-col items-center gap-3 text-slate-500">
                    <Brain className="h-8 w-8 text-slate-300" />
                    <p className="text-sm text-center">Click "Get Insights" to analyze your profile and get AI-powered recommendations.</p>
                  </div>
                </div>
              )}

              {!loadingInsights && sidekickInsights && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  {/* Topic Suggestions */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-500" weight="fill" />
                      <h4 className="text-sm font-semibold text-slate-700">Suggested Topics</h4>
                    </div>
                    <div className="space-y-2">
                      {(sidekickInsights.topicSuggestions || []).slice(0, 3).map((suggestion, idx) => (
                        <div 
                          key={idx}
                          className="p-3 rounded-lg bg-amber-50/50 border border-amber-100 hover:border-amber-200 transition-colors cursor-pointer"
                          data-testid={`topic-suggestion-${idx}`}
                          onClick={() => {
                            setInputValue(suggestion.topic);
                            setActiveTab("research");
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-800">{suggestion.topic}</p>
                            <Badge 
                              variant="outline" 
                              className={`text-xs shrink-0 ${
                                suggestion.urgency === 'high' 
                                  ? 'border-red-200 text-red-600 bg-red-50' 
                                  : suggestion.urgency === 'medium' 
                                    ? 'border-amber-200 text-amber-600 bg-amber-50' 
                                    : 'border-slate-200 text-slate-600'
                              }`}
                            >
                              {suggestion.urgency}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{suggestion.reasoning}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-amber-400 rounded-full" 
                                style={{ width: `${suggestion.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-400">{Math.round(suggestion.confidence * 100)}%</span>
                          </div>
                        </div>
                      ))}
                      {(sidekickInsights.topicSuggestions || []).length === 0 && (
                        <p className="text-xs text-slate-400 italic">No topic suggestions yet. Complete more engagement activities.</p>
                      )}
                    </div>
                  </div>

                  {/* Content Gaps */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <TrendUp className="h-4 w-4 text-purple-500" weight="fill" />
                      <h4 className="text-sm font-semibold text-slate-700">Content Gaps</h4>
                    </div>
                    <div className="space-y-2">
                      {(sidekickInsights.contentGaps || []).slice(0, 3).map((gap, idx) => (
                        <div 
                          key={idx}
                          className="p-3 rounded-lg bg-purple-50/50 border border-purple-100 hover:border-purple-200 transition-colors"
                          data-testid={`content-gap-${idx}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-800">{gap.area}</p>
                            <Badge 
                              variant="outline" 
                              className={`text-xs shrink-0 ${
                                gap.priority === 'high' 
                                  ? 'border-purple-300 text-purple-700 bg-purple-100' 
                                  : 'border-purple-200 text-purple-600'
                              }`}
                            >
                              {gap.priority}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{gap.description}</p>
                          {(gap.suggestedTopics || []).length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {gap.suggestedTopics.slice(0, 2).map((topic, tidx) => (
                                <Badge 
                                  key={tidx} 
                                  variant="secondary" 
                                  className="text-xs cursor-pointer hover:bg-purple-100"
                                  onClick={() => {
                                    setInputValue(topic);
                                    setActiveTab("research");
                                  }}
                                >
                                  {topic}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      {(sidekickInsights.contentGaps || []).length === 0 && (
                        <p className="text-xs text-slate-400 italic">No content gaps identified yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Research Recommendations */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <MagnifyingGlass className="h-4 w-4 text-emerald-500" weight="fill" />
                      <h4 className="text-sm font-semibold text-slate-700">Research Ideas</h4>
                    </div>
                    <div className="space-y-2">
                      {(sidekickInsights.researchRecommendations || []).slice(0, 3).map((rec, idx) => (
                        <div 
                          key={idx}
                          className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100 hover:border-emerald-200 transition-colors cursor-pointer"
                          data-testid={`research-rec-${idx}`}
                          onClick={() => {
                            setInputValue(rec.topic);
                            setActiveTab("research");
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-800">{rec.topic}</p>
                            <Badge 
                              variant="outline" 
                              className={`text-xs shrink-0 ${
                                rec.type === 'deep_dive' 
                                  ? 'border-emerald-300 text-emerald-700 bg-emerald-100' 
                                  : rec.type === 'quick_scan'
                                    ? 'border-blue-200 text-blue-600 bg-blue-50'
                                    : 'border-slate-200 text-slate-600'
                              }`}
                            >
                              {rec.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{rec.reasoning}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span>{rec.estimatedTime}</span>
                            </div>
                            <Badge 
                              variant="secondary" 
                              className={`text-xs ${
                                rec.timing === 'urgent' 
                                  ? 'bg-red-100 text-red-600' 
                                  : rec.timing === 'this_week'
                                    ? 'bg-amber-100 text-amber-600'
                                    : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {rec.timing.replace('_', ' ')}
                            </Badge>
                          </div>
                        </div>
                      ))}
                      {(sidekickInsights.researchRecommendations || []).length === 0 && (
                        <p className="text-xs text-slate-400 italic">No research recommendations yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Sidekick Launchpad - shows until all steps are complete or dismissed */}
        {!allStepsComplete && !loadingProfile && !hideGettingStarted && (
          <Card className="border-rose-100 bg-gradient-to-br from-rose-50/30 to-white shadow-sm" data-testid="sidekick-launchpad">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkle className="h-5 w-5 text-rose-500" weight="fill" />
                    Getting Started
                  </CardTitle>
                  <CardDescription>
                    Complete these steps to unlock your personalized research assistant
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-rose-500 rounded-full transition-all duration-500"
                      style={{ width: `${launchpadProgress}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-slate-600">{completedStepsCount}/{LAUNCHPAD_STEPS.length}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="space-y-2">
                {LAUNCHPAD_STEPS.map((step, idx) => {
                  const StepIcon = step.icon;
                  const isComplete = isStepComplete(step.id);
                  const isPreviousComplete = idx === 0 || isStepComplete(LAUNCHPAD_STEPS[idx - 1].id);
                  const isCurrentStep = !isComplete && isPreviousComplete;
                  const isLocked = !isPreviousComplete && !isComplete;
                  const isExpanded = expandedStep === step.id;
                  const hasExpandableContent = ["analyze_profile", "complete_icp", "discover_content", "complete_setup"].includes(step.id);
                  
                  const toggleExpand = () => {
                    if (isLocked) return;
                    setExpandedStep(isExpanded ? null : step.id);
                  };

                  const getStatusBadgeColor = (status: string) => {
                    switch (status) {
                      case "excellent": return "bg-emerald-100 text-emerald-700 border-emerald-200";
                      case "good": return "bg-blue-100 text-blue-700 border-blue-200";
                      case "weak": return "bg-amber-100 text-amber-700 border-amber-200";
                      case "missing": return "bg-red-100 text-red-700 border-red-200";
                      default: return "bg-slate-100 text-slate-700 border-slate-200";
                    }
                  };
                  
                  return (
                    <Collapsible 
                      key={step.id}
                      open={isExpanded && hasExpandableContent}
                      onOpenChange={() => hasExpandableContent && toggleExpand()}
                    >
                      <div 
                        className={`rounded-lg transition-all ${
                          isComplete 
                            ? 'bg-emerald-50/50' 
                            : isCurrentStep 
                              ? 'bg-rose-50 border border-rose-200' 
                              : isLocked 
                                ? 'opacity-50' 
                                : 'hover:bg-slate-50'
                        } ${isExpanded ? 'ring-2 ring-rose-200' : ''}`}
                        data-testid={`launchpad-step-${step.id}`}
                      >
                        <CollapsibleTrigger asChild disabled={isLocked || !hasExpandableContent}>
                          <button 
                            className={`flex items-center gap-3 p-3 w-full text-left ${hasExpandableContent && !isLocked ? 'cursor-pointer' : ''}`}
                            onClick={() => {
                              if (step.id === "connect_linkedin" && !isComplete) {
                                window.location.href = "/settings";
                              }
                            }}
                          >
                            <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                              isComplete 
                                ? 'bg-emerald-100' 
                                : isCurrentStep 
                                  ? 'bg-rose-100' 
                                  : 'bg-slate-100'
                            }`}>
                              {isComplete ? (
                                <CheckCircle className="h-5 w-5 text-emerald-600" weight="fill" />
                              ) : (
                                <span className="text-sm font-bold text-slate-500">{idx + 1}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${
                                isComplete ? 'text-slate-500 line-through' : isCurrentStep ? 'text-slate-900' : 'text-slate-600'
                              }`}>
                                {step.label}
                              </p>
                              <p className="text-xs text-slate-500">{step.description}</p>
                            </div>
                            <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                              isComplete ? 'bg-emerald-50' : isCurrentStep ? 'bg-rose-100' : 'bg-slate-50'
                            }`}>
                              <StepIcon className={`h-4 w-4 ${
                                isComplete ? 'text-emerald-500' : isCurrentStep ? 'text-rose-500' : 'text-slate-400'
                              }`} weight={isComplete || isCurrentStep ? "fill" : "regular"} />
                            </div>
                            {hasExpandableContent && !isLocked && (
                              <div className="shrink-0">
                                {isExpanded ? (
                                  <CaretUp className="h-4 w-4 text-slate-400" />
                                ) : (
                                  <CaretDown className="h-4 w-4 text-slate-400" />
                                )}
                              </div>
                            )}
                            {!hasExpandableContent && isCurrentStep && !isLocked && (
                              <span
                                className="shrink-0 inline-flex items-center justify-center px-3 py-1.5 text-sm font-medium bg-rose-500 hover:bg-rose-600 text-white rounded-md gap-1"
                                data-testid={`button-start-${step.id}`}
                              >
                                Start
                                <ArrowRight className="h-4 w-4" />
                              </span>
                            )}
                          </button>
                        </CollapsibleTrigger>
                        
                        <CollapsibleContent>
                          <div className="px-3 pb-3">
                            {step.id === "analyze_profile" && (
                              <div className="mt-2 p-4 bg-white rounded-lg border border-slate-200 space-y-4">
                                {loadingStrength ? (
                                  <div className="flex items-center justify-center py-6">
                                    <CircleNotch className="h-6 w-6 animate-spin text-rose-500" />
                                    <span className="ml-2 text-sm text-slate-500">Analyzing your profile...</span>
                                  </div>
                                ) : profileStrength ? (
                                  <>
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <p className="text-lg font-bold text-slate-900">{profileStrength.overallScore}/100</p>
                                        <p className="text-sm text-slate-500">{profileStrength.level} Profile</p>
                                      </div>
                                      <Badge className={`${
                                        profileStrength.overallScore >= 80 ? 'bg-emerald-100 text-emerald-700' :
                                        profileStrength.overallScore >= 60 ? 'bg-blue-100 text-blue-700' :
                                        profileStrength.overallScore >= 40 ? 'bg-amber-100 text-amber-700' :
                                        'bg-red-100 text-red-700'
                                      }`}>
                                        {profileStrength.level}
                                      </Badge>
                                    </div>
                                    <div className="space-y-2">
                                      {profileStrength.categories.map((cat) => (
                                        <div key={cat.name} className="flex items-start gap-3 p-2 rounded-lg bg-slate-50">
                                          <div className="shrink-0 mt-0.5">
                                            {cat.status === "excellent" ? (
                                              <CheckCircle className="h-4 w-4 text-emerald-500" weight="fill" />
                                            ) : cat.status === "good" ? (
                                              <CheckCircle className="h-4 w-4 text-blue-500" weight="fill" />
                                            ) : cat.status === "weak" ? (
                                              <Warning className="h-4 w-4 text-amber-500" weight="fill" />
                                            ) : (
                                              <XCircle className="h-4 w-4 text-red-500" weight="fill" />
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between">
                                              <p className="text-sm font-medium text-slate-700">{cat.name}</p>
                                              <Badge variant="outline" className={`text-xs ${getStatusBadgeColor(cat.status)}`}>
                                                {cat.score}/{cat.maxScore}
                                              </Badge>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-0.5">{cat.tips[0]}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </>
                                ) : (
                                  <div className="text-center py-4">
                                    <p className="text-sm text-slate-500">Connect LinkedIn first to analyze your profile</p>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {step.id === "complete_icp" && (
                              <div className="mt-2 p-4 bg-white rounded-lg border border-slate-200 space-y-4">
                                {inlineOnboardingStep < ONBOARDING_QUESTIONS.length && (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <Robot className="h-5 w-5 text-rose-500" />
                                        <span className="text-sm font-medium text-slate-700">Question {inlineOnboardingStep + 1} of {ONBOARDING_QUESTIONS.length}</span>
                                      </div>
                                      <div className="flex gap-1">
                                        {ONBOARDING_QUESTIONS.map((_, i) => (
                                          <div
                                            key={i}
                                            className={`w-2 h-2 rounded-full ${
                                              i < inlineOnboardingStep ? 'bg-emerald-500' :
                                              i === inlineOnboardingStep ? 'bg-rose-500' : 'bg-slate-200'
                                            }`}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                    
                                    <div className="p-3 bg-slate-50 rounded-lg">
                                      <p className="text-sm font-medium text-slate-900">
                                        {ONBOARDING_QUESTIONS[inlineOnboardingStep].question}
                                      </p>
                                      <p className="text-xs text-slate-500 mt-1">
                                        {ONBOARDING_QUESTIONS[inlineOnboardingStep].helperText}
                                      </p>
                                    </div>
                                    
                                    {ONBOARDING_QUESTIONS[inlineOnboardingStep].chips.length > 0 && (
                                      <div className="flex flex-wrap gap-2">
                                        {ONBOARDING_QUESTIONS[inlineOnboardingStep].chips.map((chip, chipIdx) => (
                                          <button
                                            key={chipIdx}
                                            type="button"
                                            onClick={() => {
                                              const current = inlineCurrentAnswer.trim();
                                              if (current) {
                                                setInlineCurrentAnswer(current + ", " + chip);
                                              } else {
                                                setInlineCurrentAnswer(chip);
                                              }
                                            }}
                                            className="px-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-full hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all"
                                            data-testid={`chip-${ONBOARDING_QUESTIONS[inlineOnboardingStep].id}-${chipIdx}`}
                                          >
                                            {chip}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                    
                                    {(ONBOARDING_QUESTIONS[inlineOnboardingStep] as any).isWebsiteField ? (
                                      <div className="space-y-2">
                                        <div className="flex gap-2">
                                          <Input
                                            type="url"
                                            value={inlineCurrentAnswer}
                                            onChange={(e) => setInlineCurrentAnswer(e.target.value)}
                                            placeholder={ONBOARDING_QUESTIONS[inlineOnboardingStep].placeholder}
                                            className="flex-1 text-sm"
                                          />
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                              if (inlineCurrentAnswer.trim()) {
                                                analyzeWebsiteMutation.mutate(inlineCurrentAnswer.trim());
                                              }
                                            }}
                                            disabled={!inlineCurrentAnswer.trim() || analyzeWebsiteMutation.isPending}
                                            className="shrink-0"
                                          >
                                            {analyzeWebsiteMutation.isPending ? (
                                              <CircleNotch className="h-4 w-4 animate-spin" />
                                            ) : (
                                              <>
                                                <MagnifyingGlass className="h-4 w-4 mr-1" />
                                                Analyze
                                              </>
                                            )}
                                          </Button>
                                        </div>
                                        {websiteAnalysis && (
                                          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs">
                                            <div className="flex items-center gap-2 mb-2">
                                              <CheckCircle className="h-4 w-4 text-emerald-600" weight="fill" />
                                              <span className="font-medium text-emerald-700">Website analyzed!</span>
                                            </div>
                                            <p className="text-slate-600">{websiteAnalysis.businessDescription}</p>
                                            {websiteAnalysis.suggestedTopics.length > 0 && (
                                              <div className="flex flex-wrap gap-1 mt-2">
                                                {websiteAnalysis.suggestedTopics.slice(0, 4).map((topic, i) => (
                                                  <Badge key={i} variant="secondary" className="text-xs">{topic}</Badge>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    ) : (ONBOARDING_QUESTIONS[inlineOnboardingStep] as any).isGoalsField ? (
                                      <GoalsSelection
                                        value={inlineCurrentAnswer}
                                        onChange={setInlineCurrentAnswer}
                                        placeholder={ONBOARDING_QUESTIONS[inlineOnboardingStep].placeholder}
                                      />
                                    ) : (
                                      <Textarea
                                        value={inlineCurrentAnswer}
                                        onChange={(e) => setInlineCurrentAnswer(e.target.value)}
                                        placeholder={ONBOARDING_QUESTIONS[inlineOnboardingStep].placeholder}
                                        className="min-h-[80px] text-sm"
                                      />
                                    )}
                                    
                                    <div className="flex justify-end gap-2">
                                      {(ONBOARDING_QUESTIONS[inlineOnboardingStep] as any).isOptional && (
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => {
                                            setInlineCurrentAnswer("");
                                            setInlineOnboardingStep(inlineOnboardingStep + 1);
                                          }}
                                          className="text-slate-500"
                                        >
                                          Skip
                                        </Button>
                                      )}
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          const answer = inlineCurrentAnswer.trim() || (websiteAnalysis ? inlineCurrentAnswer.trim() : "");
                                          if (answer || (ONBOARDING_QUESTIONS[inlineOnboardingStep] as any).isOptional) {
                                            if (answer) {
                                              const newAnswers = [...inlineAnswers, {
                                                questionId: ONBOARDING_QUESTIONS[inlineOnboardingStep].id,
                                                answer
                                              }];
                                              setInlineAnswers(newAnswers);
                                            }
                                            setInlineCurrentAnswer("");
                                            
                                            if (inlineOnboardingStep + 1 >= ONBOARDING_QUESTIONS.length) {
                                              if (answer) {
                                                submitAnswerMutation.mutate({
                                                  questionId: ONBOARDING_QUESTIONS[inlineOnboardingStep].id,
                                                  answer
                                                });
                                              }
                                              
                                              // Extract topics from answers and auto-run discovery
                                              const allAnswers = [...inlineAnswers, { questionId: ONBOARDING_QUESTIONS[inlineOnboardingStep].id, answer }];
                                              const contentDirection = allAnswers.find(a => a.questionId === "content_direction")?.answer || "";
                                              const problemsSolved = allAnswers.find(a => a.questionId === "problems_solved")?.answer || "";
                                              
                                              // Parse topics from comma-separated values
                                              const extractedTopics = [
                                                ...contentDirection.split(",").map(t => t.trim()).filter(Boolean),
                                                ...problemsSolved.split(",").map(t => t.trim()).filter(Boolean).slice(0, 2)
                                              ].slice(0, 4);
                                              
                                              if (extractedTopics.length > 0) {
                                                setTopics(extractedTopics);
                                                // Hide getting started card and start research
                                                setTimeout(() => {
                                                  setHideGettingStarted(true);
                                                  runResearchMutation.mutate(extractedTopics);
                                                  setActiveTab("briefings");
                                                }, 1000);
                                              } else {
                                                // Just hide the section
                                                setTimeout(() => setHideGettingStarted(true), 1000);
                                              }
                                            }
                                            setInlineOnboardingStep(inlineOnboardingStep + 1);
                                          }
                                        }}
                                        disabled={!inlineCurrentAnswer.trim() && !(ONBOARDING_QUESTIONS[inlineOnboardingStep] as any).isOptional}
                                        className="bg-rose-500 hover:bg-rose-600"
                                      >
                                        {inlineOnboardingStep + 1 >= ONBOARDING_QUESTIONS.length ? 'Finish' : 'Next'}
                                        <ArrowRight className="h-4 w-4 ml-1" />
                                      </Button>
                                    </div>
                                  </div>
                                )}
                                
                                {inlineOnboardingStep >= ONBOARDING_QUESTIONS.length && (
                                  <div className="space-y-3 py-2">
                                    <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                                      <CheckCircle className="h-5 w-5 text-emerald-600" weight="fill" />
                                      <div>
                                        <p className="text-sm font-medium text-emerald-700">Profile Setup Complete!</p>
                                        <p className="text-xs text-emerald-600">{inlineAnswers.length} questions answered</p>
                                      </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                      <div className="p-2 bg-slate-50 rounded-lg">
                                        <p className="text-slate-500">Target Audience</p>
                                        <p className="font-medium text-slate-700 truncate">
                                          {inlineAnswers.find(a => a.questionId === "target_audience")?.answer?.split(",")[0] || "Defined"}
                                        </p>
                                      </div>
                                      <div className="p-2 bg-slate-50 rounded-lg">
                                        <p className="text-slate-500">Focus Areas</p>
                                        <p className="font-medium text-slate-700 truncate">
                                          {inlineAnswers.find(a => a.questionId === "content_direction")?.answer?.split(",")[0] || "Set"}
                                        </p>
                                      </div>
                                    </div>
                                    
                                    <p className="text-xs text-slate-500 text-center">
                                      Researching content based on your profile...
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {step.id === "discover_content" && (
                              <div className="mt-2 p-4 bg-white rounded-lg border border-slate-200 space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                  <Compass className="h-5 w-5 text-rose-500" />
                                  <span className="text-sm font-medium text-slate-700">Quick Discovery</span>
                                </div>
                                
                                {businessProfile?.signatureTopics && businessProfile.signatureTopics.length > 0 && (
                                  <div>
                                    <p className="text-xs text-slate-500 mb-2">Suggested topics from your profile:</p>
                                    <div className="flex flex-wrap gap-2">
                                      {businessProfile.signatureTopics.slice(0, 4).map((topic, i) => (
                                        <button
                                          key={i}
                                          onClick={() => {
                                            if (!topics.includes(topic)) {
                                              setTopics([...topics, topic]);
                                            }
                                          }}
                                          className="px-3 py-1.5 text-xs bg-rose-50 border border-rose-200 rounded-full hover:bg-rose-100 transition-all flex items-center gap-1"
                                        >
                                          <Plus className="h-3 w-3" />
                                          {topic}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                <div className="flex gap-2">
                                  <Input
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="Add a topic to research..."
                                    className="flex-1 text-sm"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && inputValue.trim()) {
                                        setTopics([...topics, inputValue.trim()]);
                                        setInputValue("");
                                      }
                                    }}
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      if (inputValue.trim()) {
                                        setTopics([...topics, inputValue.trim()]);
                                        setInputValue("");
                                      }
                                    }}
                                  >
                                    <Plus className="h-4 w-4" />
                                  </Button>
                                </div>
                                
                                {topics.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {topics.map((topic) => (
                                      <Badge key={topic} variant="secondary" className="bg-rose-50 text-rose-700 gap-1">
                                        {topic}
                                        <button onClick={() => setTopics(topics.filter(t => t !== topic))}>
                                          <X className="h-3 w-3" />
                                        </button>
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                                
                                <Button
                                  size="sm"
                                  className="w-full bg-rose-500 hover:bg-rose-600"
                                  disabled={topics.length === 0 || runResearchMutation.isPending}
                                  onClick={() => {
                                    runResearchMutation.mutate(topics);
                                    setExpandedStep(null);
                                    setActiveTab("briefings");
                                  }}
                                >
                                  {runResearchMutation.isPending ? (
                                    <CircleNotch className="h-4 w-4 animate-spin mr-2" />
                                  ) : (
                                    <Lightning className="h-4 w-4 mr-2" weight="fill" />
                                  )}
                                  Start Research
                                </Button>
                              </div>
                            )}
                            
                            {step.id === "complete_setup" && (
                              <div className="mt-2 p-4 bg-white rounded-lg border border-slate-200 space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                  <CheckCircle className="h-5 w-5 text-rose-500" />
                                  <span className="text-sm font-medium text-slate-700">Finalize Your Profile</span>
                                </div>
                                
                                {inlineAnswers.length > 0 ? (
                                  <div className="space-y-3">
                                    <p className="text-xs text-slate-500">
                                      You've answered {inlineAnswers.length} questions. Click below to generate your personalized thought leadership profile.
                                    </p>
                                    <Button
                                      size="sm"
                                      className="w-full bg-rose-500 hover:bg-rose-600"
                                      onClick={() => {
                                        inlineAnswers.forEach(a => {
                                          submitAnswerMutation.mutate({ questionId: a.questionId, answer: a.answer });
                                        });
                                      }}
                                      disabled={submitAnswerMutation.isPending}
                                    >
                                      {submitAnswerMutation.isPending ? (
                                        <CircleNotch className="h-4 w-4 animate-spin mr-2" />
                                      ) : (
                                        <Sparkle className="h-4 w-4 mr-2" weight="fill" />
                                      )}
                                      Generate My Profile
                                    </Button>
                                  </div>
                                ) : (
                                  <p className="text-xs text-slate-500 text-center py-2">
                                    Complete the previous steps first to generate your profile.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Goal Tabs */}
        {hasProfile && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-slate-700">Your Current Goal</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(GOALS).map(([key, goal]) => {
                const Icon = goal.icon;
                const isActive = currentGoal === key;
                return (
                  <button
                    key={key}
                    onClick={() => updateGoalMutation.mutate(key)}
                    disabled={updateGoalMutation.isPending}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                      isActive 
                        ? 'bg-rose-50 border-rose-200 text-rose-700' 
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                    data-testid={`button-goal-${key}`}
                  >
                    <Icon className="h-4 w-4" weight={isActive ? "fill" : "regular"} />
                    <span className="text-sm font-medium">{goal.label}</span>
                    {isActive && <CheckCircle className="h-4 w-4 text-rose-500" weight="fill" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Suggested Segments */}
        {hasProfile && businessProfile?.suggestedSegments && businessProfile.suggestedSegments.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-5 w-5 text-rose-500" />
                Target Segments
              </CardTitle>
              <CardDescription>
                AI-suggested audience segments based on your profile. Select segments to focus your research.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(businessProfile.suggestedSegments as SuggestedSegment[]).map((segment) => (
                  <div
                    key={segment.id}
                    className={`p-3 rounded-lg border transition-all cursor-pointer ${
                      segment.isSelected 
                        ? 'border-rose-200 bg-rose-50/50' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                    onClick={() => toggleSegmentMutation.mutate({ 
                      segmentId: segment.id, 
                      isSelected: !segment.isSelected 
                    })}
                    data-testid={`segment-${segment.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox 
                        checked={segment.isSelected}
                        className="mt-0.5 data-[state=checked]:bg-rose-500 data-[state=checked]:border-rose-500"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm text-slate-900">{segment.name}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">{segment.description}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {segment.keywords.slice(0, 3).map((kw, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs px-1.5 py-0 bg-white">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Badge 
                        variant="outline" 
                        className={`shrink-0 text-xs ${
                          segment.relevanceScore >= 80 
                            ? 'text-emerald-600 border-emerald-200 bg-emerald-50' 
                            : 'text-slate-500 border-slate-200'
                        }`}
                      >
                        {segment.relevanceScore}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-100 p-1 rounded-lg">
            <TabsTrigger 
              value="research" 
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4"
            >
              <MagnifyingGlass className="h-4 w-4 mr-2" />
              New Research
            </TabsTrigger>
            <TabsTrigger 
              value="briefings"
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4"
            >
              <Article className="h-4 w-4 mr-2" />
              Past Briefings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="research" className="space-y-6">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Brain className="h-5 w-5 text-rose-500" />
                  Start Deep Research
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Suggested Topics from Segments */}
                {selectedSegments.length > 0 && topics.length === 0 && (
                  <div className="bg-rose-50/50 border border-rose-100 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkle className="h-4 w-4 text-rose-500" weight="fill" />
                      <span className="text-sm font-medium text-slate-700">Suggested topics from your segments</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedSegments.flatMap(s => s.keywords).slice(0, 8).map((keyword, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            if (!topics.includes(keyword)) {
                              setTopics([...topics, keyword]);
                            }
                          }}
                          className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-full hover:border-rose-300 hover:bg-rose-50 transition-all flex items-center gap-1"
                          data-testid={`suggested-topic-${keyword}`}
                        >
                          <Plus className="h-3 w-3" />
                          {keyword}
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="link"
                      size="sm"
                      className="mt-2 p-0 h-auto text-rose-600"
                      onClick={() => {
                        const suggestedTopics = getTopicsFromSegments();
                        const uniqueTopics = Array.from(new Set([...topics, ...suggestedTopics]));
                        setTopics(uniqueTopics);
                      }}
                      data-testid="button-add-all-suggested"
                    >
                      Add all suggested topics
                    </Button>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium text-slate-700 mb-2 block">
                    What topics do you want to research?
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="e.g., AI in marketing, SEO trends 2025, B2B sales strategies..."
                      className="flex-1"
                      data-testid="input-topic"
                    />
                    <Button 
                      onClick={addTopic} 
                      variant="outline"
                      data-testid="button-add-topic"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {topics.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {topics.map((topic) => (
                      <Badge
                        key={topic}
                        variant="secondary"
                        className="bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 text-sm gap-2"
                      >
                        {topic}
                        <button 
                          onClick={() => removeTopic(topic)}
                          className="hover:bg-rose-100 rounded-full p-0.5"
                          data-testid={`button-remove-topic-${topic}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                  <h4 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                    <Sparkle className="h-4 w-4 text-amber-500" weight="fill" />
                    How it works
                  </h4>
                  <ul className="text-sm text-slate-600 space-y-1.5">
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">1</div>
                      Search multiple sources (web, news, articles)
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">2</div>
                      Summarize and identify key insights
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">3</div>
                      Reflect on gaps and refine search
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">4</div>
                      Generate comprehensive briefing with content ideas
                    </li>
                  </ul>
                </div>

                <Button
                  onClick={startResearch}
                  disabled={topics.length === 0 || runResearchMutation.isPending}
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white"
                  data-testid="button-start-research"
                >
                  {runResearchMutation.isPending ? (
                    <>
                      <CircleNotch className="h-4 w-4 mr-2 animate-spin" />
                      Researching... This may take a minute
                    </>
                  ) : (
                    <>
                      <Lightning className="h-4 w-4 mr-2" weight="fill" />
                      Start Deep Research
                    </>
                  )}
                </Button>

                {runResearchMutation.isError && (
                  <div className="flex items-center gap-2 text-rose-600 bg-rose-50 p-3 rounded-lg text-sm">
                    <Warning className="h-4 w-4" />
                    Research failed. Please try again.
                  </div>
                )}

                {runResearchMutation.isSuccess && (
                  <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-3 rounded-lg text-sm">
                    <CheckCircle className="h-4 w-4" weight="fill" />
                    Research complete! Check the Past Briefings tab.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="briefings" className="space-y-4">
            {loadingBriefings ? (
              <div className="flex items-center justify-center py-12">
                <CircleNotch className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : briefings && briefings.length > 0 ? (
              briefings.map((briefing) => (
                <Card key={briefing.id} className="border-slate-200 shadow-sm overflow-hidden">
                  <CardHeader className="pb-3 bg-gradient-to-r from-rose-50 to-white">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg font-semibold text-slate-900">
                          {briefing.title}
                        </CardTitle>
                        <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatDate(briefing.createdAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <TrendUp className="h-4 w-4" />
                            Quality: {briefing.qualityScore}/10
                          </span>
                          <span className="flex items-center gap-1">
                            <MagnifyingGlass className="h-4 w-4" />
                            {briefing.searchIterations} iterations
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        {briefing.topics.map((topic) => (
                          <Badge key={topic} variant="outline" className="bg-white text-xs">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-2">Summary</h4>
                      <p className="text-sm text-slate-600 leading-relaxed">{briefing.summary}</p>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-amber-500" weight="fill" />
                        Key Insights
                      </h4>
                      <div className="space-y-2">
                        {briefing.keyInsights.slice(0, 5).map((insight, idx) => (
                          <div 
                            key={idx} 
                            className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"
                          >
                            <Badge 
                              variant="outline" 
                              className={`${getImportanceBadgeColor(insight.importance)} text-xs shrink-0`}
                            >
                              {insight.importance}
                            </Badge>
                            <p className="text-sm text-slate-700">{insight.insight}</p>
                            {insight.actionable && (
                              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs shrink-0">
                                Actionable
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <Article className="h-4 w-4 text-rose-500" />
                        LinkedIn Post Ideas
                      </h4>
                      <div className="grid gap-2">
                        {briefing.contentIdeas.slice(0, 5).map((idea, idx) => (
                          <div 
                            key={idx}
                            className="flex items-start gap-2 p-3 bg-rose-50/50 border border-rose-100 rounded-lg"
                          >
                            <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium shrink-0">
                              {idx + 1}
                            </div>
                            <p className="text-sm text-slate-700">{idea}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <LinkIcon className="h-4 w-4 text-blue-500" />
                        Sources ({briefing.sources.length})
                      </h4>
                      <ScrollArea className="h-[200px]">
                        <div className="space-y-2 pr-4">
                          {briefing.sources.map((source, idx) => (
                            <a
                              key={idx}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block p-3 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                {getSourceIcon(source.source)}
                                <span className="text-sm font-medium text-slate-900 line-clamp-1">
                                  {source.title}
                                </span>
                                <Badge variant="outline" className="text-xs ml-auto shrink-0">
                                  {source.source}
                                </Badge>
                              </div>
                              <p className="text-xs text-slate-500 line-clamp-2">{source.snippet}</p>
                            </a>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <Article className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-2">No briefings yet</h3>
                <p className="text-slate-500 mb-4">
                  Start your first deep research to generate AI-powered briefings
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => setActiveTab("research")}
                  data-testid="button-start-first-research"
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Start Research
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Onboarding Chat Dialog */}
      <Dialog open={showOnboarding} onOpenChange={setShowOnboarding}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Robot className="h-5 w-5 text-rose-500" weight="fill" />
              Sidekick Setup
            </DialogTitle>
            <DialogDescription>
              Answer these questions to help your Sidekick understand your business
            </DialogDescription>
          </DialogHeader>

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">
                Question {Math.min(localStep + 1, ONBOARDING_QUESTIONS.length)} of {ONBOARDING_QUESTIONS.length}
              </span>
              <span className="text-slate-500">
                {Math.round((localStep / ONBOARDING_QUESTIONS.length) * 100)}% complete
              </span>
            </div>
            <Progress value={(localStep / ONBOARDING_QUESTIONS.length) * 100} className="h-2" />
          </div>

          {/* Chat Area */}
          <ScrollArea className="flex-1 min-h-[300px] max-h-[400px] pr-4">
            <div className="space-y-4 py-4">
              {/* Previous Q&A pairs */}
              {localAnswers.map((answer, idx) => {
                const question = ONBOARDING_QUESTIONS.find(q => q.id === answer.questionId);
                const questionIndex = ONBOARDING_QUESTIONS.findIndex(q => q.id === answer.questionId);
                return (
                  <div key={answer.questionId} className="space-y-2">
                    {/* Sidekick message */}
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                        <Robot className="h-4 w-4 text-rose-500" weight="fill" />
                      </div>
                      <div className="bg-slate-100 rounded-lg rounded-tl-none p-3 max-w-[85%]">
                        <p className="text-sm text-slate-700">{question?.question}</p>
                      </div>
                    </div>
                    {/* User answer with edit button */}
                    <div className="flex gap-3 justify-end items-start group">
                      <button
                        onClick={() => handleEditAnswer(idx, answer)}
                        className="text-slate-400 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Edit this answer"
                        data-testid={`button-edit-answer-${idx}`}
                      >
                        <PencilSimple className="h-3.5 w-3.5" />
                      </button>
                      <div className="bg-rose-500 text-white rounded-lg rounded-tr-none p-3 max-w-[85%]">
                        <p className="text-sm">{answer.answer}</p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Current question or completion */}
              {localStep < ONBOARDING_QUESTIONS.length ? (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                    <Robot className="h-4 w-4 text-rose-500" weight="fill" />
                  </div>
                  <div className="bg-slate-100 rounded-lg rounded-tl-none p-3 max-w-[85%]">
                    <p className="text-sm text-slate-700">{ONBOARDING_QUESTIONS[localStep].question}</p>
                    <p className="text-xs text-slate-500 mt-1">{ONBOARDING_QUESTIONS[localStep].helperText}</p>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                    <Robot className="h-4 w-4 text-rose-500" weight="fill" />
                  </div>
                  <div className="bg-gradient-to-r from-rose-50 to-rose-100 rounded-lg rounded-tl-none p-4 max-w-[85%]">
                    <p className="text-sm text-slate-700 font-medium">
                      Perfect! I have everything I need.
                    </p>
                    <p className="text-sm text-slate-600 mt-1">
                      Click "Complete Setup" and I'll analyze your answers to create your personalized profile and suggest audience segments.
                    </p>
                  </div>
                </div>
              )}

              {isCompleting && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                    <CircleNotch className="h-4 w-4 text-rose-500 animate-spin" />
                  </div>
                  <div className="bg-slate-100 rounded-lg rounded-tl-none p-3">
                    <p className="text-sm text-slate-600">Analyzing your answers and creating your profile...</p>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t pt-4 space-y-3">
            {localStep < ONBOARDING_QUESTIONS.length ? (
              <div className="space-y-3">
                {ONBOARDING_QUESTIONS[localStep].chips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {ONBOARDING_QUESTIONS[localStep].chips.map((chip, chipIdx) => (
                      <button
                        key={chipIdx}
                        type="button"
                        onClick={() => {
                          const current = currentAnswer.trim();
                          if (current) {
                            setCurrentAnswer(current + ", " + chip);
                          } else {
                            setCurrentAnswer(chip);
                          }
                        }}
                        className="px-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-full hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all"
                        data-testid={`dialog-chip-${ONBOARDING_QUESTIONS[localStep].id}-${chipIdx}`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Textarea
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    placeholder={ONBOARDING_QUESTIONS[localStep].placeholder}
                    className="min-h-[80px] resize-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmitAnswer();
                      }
                    }}
                    data-testid="input-onboarding-answer"
                  />
                  <Button
                    onClick={handleSubmitAnswer}
                    disabled={!currentAnswer.trim() || submitAnswerMutation.isPending}
                    className="shrink-0 bg-rose-500 hover:bg-rose-600"
                    data-testid="button-submit-answer"
                  >
                    {submitAnswerMutation.isPending ? (
                      <CircleNotch className="h-5 w-5 animate-spin" />
                    ) : (
                      <PaperPlaneTilt className="h-5 w-5" weight="fill" />
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => resetOnboardingMutation.mutate()}
                  disabled={isCompleting}
                  className="gap-2"
                  data-testid="button-restart-onboarding"
                >
                  <ArrowCounterClockwise className="h-4 w-4" />
                  Start Over
                </Button>
                <Button
                  onClick={handleCompleteOnboarding}
                  disabled={isCompleting}
                  className="gap-2 bg-rose-500 hover:bg-rose-600"
                  data-testid="button-complete-onboarding"
                >
                  {isCompleting ? (
                    <>
                      <CircleNotch className="h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkle className="h-4 w-4" weight="fill" />
                      Complete Setup
                    </>
                  )}
                </Button>
              </div>
            )}
            
            {localStep > 0 && localStep < ONBOARDING_QUESTIONS.length && (
              <p className="text-xs text-slate-500 text-center">
                Press Enter to send, Shift+Enter for new line
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
