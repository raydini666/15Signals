import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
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
  MagnifyingGlass,
  CircleNotch,
  CheckCircle,
  Target,
  UsersThree,
  ChartLineUp,
  Crown,
  Gear,
  PaperPlaneTilt,
  ArrowCounterClockwise,
  PencilSimple,
  Tag,
  X,
  Lightning,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";
import { AuthorityDNADashboard } from "@/components/authority-dna-dashboard";
import { SidekickChatSidebar } from "@/components/sidekick-chat-sidebar";
import { SmartOnboardingWizard } from "@/components/smart-onboarding-wizard";

const DEMO_USER_ID = 1;

const ONBOARDING_QUESTIONS = [
  {
    id: "target_audience",
    question: "Who do you help? Describe your ideal client - their role, company type, and industry.",
    placeholder: "e.g., VP of Sales at B2B SaaS startups (Series A-B) in the tech industry...",
    helperText: "Be specific - role + company stage + industry helps us find the right conversations",
    chips: ["SaaS Founders", "Sales Leaders", "Marketing Heads", "Agency Owners", "Startup CEOs", "Enterprise Execs"],
  },
  {
    id: "website_url",
    question: "Share your website URL and I'll learn about your business automatically. (Optional)",
    placeholder: "e.g., https://yourcompany.com",
    helperText: "I'll extract your services, positioning, and value proposition to speed things up",
    chips: [],
    isOptional: true,
  },
  {
    id: "problems_solved",
    question: "What's the #1 problem you solve? What pain point keeps your clients up at night?",
    placeholder: "e.g., They struggle to hire quality salespeople and build consistent sales processes...",
    helperText: "Focus on the urgent, painful problem - not your solution yet",
    chips: ["Scaling challenges", "Revenue growth", "Hiring struggles", "Process gaps", "Market positioning", "Lead generation"],
  },
  {
    id: "unique_approach",
    question: "What makes your approach different? Why do clients choose you over alternatives?",
    placeholder: "e.g., I combine data-driven frameworks with hands-on coaching, not just theory...",
    helperText: "Your methodology, experience, or perspective that sets you apart",
    chips: ["Data-driven", "Hands-on", "Proven frameworks", "Industry experience", "Personalized", "Results-focused"],
  },
  {
    id: "content_direction",
    question: "What topics excite you most? What would you love to be known for?",
    placeholder: "e.g., Sales hiring strategies, outbound playbooks, startup GTM, leadership...",
    helperText: "These become your authority pillars - topics you'll own on LinkedIn",
    chips: ["Sales strategy", "Leadership", "GTM playbooks", "Hiring & teams", "Growth tactics", "Industry insights"],
  },
  {
    id: "goals",
    question: "What are your main goals on LinkedIn? Select one or more, or add your own.",
    placeholder: "e.g., Get speaking opportunities, attract investors, build community...",
    helperText: "Pick from suggestions or type your own custom goals",
    chips: ["Build Authority", "Generate Leads", "Grow Network", "Thought Leadership"],
  },
  {
    id: "success_story",
    question: "Share a quick win - how did you help a client achieve real results?",
    placeholder: "e.g., Helped a Series A startup go from 2 to 15 SDRs in 6 months, tripling pipeline...",
    helperText: "Specific numbers and outcomes make your expertise tangible",
    chips: [],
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
  extractedProfile: unknown;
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
  personaTitle: string | null;
  voiceSignature: unknown;
  authorityPillars: string[] | null;
  antiPersona: string | null;
  updatedAt: string | null;
}

interface SuggestedSegment {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  relevanceScore: number;
  isSelected: boolean;
}

interface LinkedInAccount {
  id: string;
  profilePictureUrl?: string;
  name?: string;
}

const GOALS = {
  build_authority: { label: "Build Authority", icon: Crown, description: "Establish yourself as an expert", color: "rose" },
  generate_leads: { label: "Generate Leads", icon: Target, description: "Attract potential customers", color: "emerald" },
  grow_network: { label: "Grow Network", icon: UsersThree, description: "Expand connections", color: "blue" },
  thought_leadership: { label: "Thought Leadership", icon: ChartLineUp, description: "Shape industry trends", color: "purple" },
} as const;

export default function SidekickPage() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSmartOnboarding, setShowSmartOnboarding] = useState(false);
  const [showChatSidebar, setShowChatSidebar] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [localStep, setLocalStep] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<Array<{ questionId: string; answer: string }>>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [isCompleting, setIsCompleting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { data: businessProfile, isLoading: loadingProfile } = useQuery<BusinessProfile | null>({
    queryKey: ["/api/sidekick/business-profile"],
    queryFn: async () => {
      const res = await fetch(`/api/sidekick/business-profile/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const { data: linkedinAccount } = useQuery<LinkedInAccount | null>({
    queryKey: ["/api/linkedin/accounts", DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/linkedin/accounts/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      const accounts = await res.json();
      return accounts.length > 0 ? accounts[0] : null;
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

  useEffect(() => {
    if (onboardingSession) {
      setLocalStep(onboardingSession.currentStep);
      setLocalAnswers(onboardingSession.answers || []);
    }
  }, [onboardingSession]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localAnswers, localStep]);

  const hasProfile = !!businessProfile?.targetAudience || !!businessProfile?.personaTitle;
  const currentGoal = businessProfile?.currentGoal || "build_authority";

  const startOnboardingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/start`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to start onboarding');
      return res.json();
    },
    onSuccess: () => {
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
    onSuccess: () => {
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
    mutationFn: async ({ currentGoal }: { currentGoal: string }) => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentGoal }),
      });
      if (!res.ok) throw new Error('Failed to complete onboarding');
      return res.json();
    },
    onSuccess: () => {
      setShowOnboarding(false);
      setIsCompleting(false);
      queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
      queryClient.invalidateQueries({ queryKey: ['onboarding-session', DEMO_USER_ID] });
    },
    onError: () => {
      setIsCompleting(false);
      toast.error("Failed to analyze your answers. Please try again.");
    },
  });

  const resetOnboardingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sidekick/onboarding/${DEMO_USER_ID}/reset`, { method: 'POST' });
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

  const updateDNAMutation = useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      const res = await fetch(`/api/sidekick/dna/${DEMO_USER_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Failed to update DNA');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
      toast.success("Authority DNA updated!");
    },
    onError: () => {
      toast.error("Failed to update DNA. Please try again.");
    },
  });

  const handleSubmitAnswer = () => {
    if (!currentAnswer.trim()) return;
    submitAnswerMutation.mutate({
      questionId: ONBOARDING_QUESTIONS[localStep].id,
      answer: currentAnswer.trim(),
    });
  };

  const handleCompleteOnboarding = () => {
    setIsCompleting(true);
    completeOnboardingMutation.mutate({ currentGoal: "build_authority" });
  };

  return (
    <Layout>
      <div className="min-h-screen pb-20">
        {/* Main Content Area */}
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            {/* Header with Profile Picture */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                {linkedinAccount?.profilePictureUrl ? (
                  <img 
                    src={linkedinAccount.profilePictureUrl} 
                    alt="Profile" 
                    className="w-14 h-14 rounded-full object-cover border-2 border-rose-200"
                    data-testid="profile-picture"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center border-2 border-rose-200">
                    <Robot className="h-7 w-7 text-rose-500" weight="fill" />
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-bold text-slate-900" data-testid="page-title">
                    The Sidekick
                  </h1>
                  {hasProfile ? (
                    <p className="text-slate-500 text-sm">
                      Helping <span className="font-medium text-slate-700">{businessProfile?.businessName || 'you'}</span> with {GOALS[currentGoal as keyof typeof GOALS]?.label.toLowerCase()}
                    </p>
                  ) : (
                    <p className="text-slate-500 text-sm">AI-powered deep research for thought leadership</p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2 border-amber-200 text-amber-700 hover:bg-amber-50"
                  onClick={() => setShowSmartOnboarding(true)}
                  data-testid="button-smart-onboarding"
                >
                  <Lightning className="h-4 w-4" weight="fill" />
                  Smart Setup
                </Button>
                <Link href="/settings">
                  <Button variant="outline" size="sm" className="gap-2">
                    <Gear className="h-4 w-4" />
                    Configure Profile
                  </Button>
                </Link>
              </div>
            </div>

            {/* Target Segments */}
            {hasProfile && businessProfile?.suggestedSegments && businessProfile.suggestedSegments.length > 0 && (
              <Card className="border-slate-200 shadow-sm" data-testid="target-segments-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                        <UsersThree className="h-5 w-5 text-blue-600" weight="fill" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Target Segments</CardTitle>
                        <CardDescription>AI-suggested audience personas based on your profile</CardDescription>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        setEditingSection("segments");
                        setShowChatSidebar(true);
                      }}
                    >
                      <PencilSimple className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {businessProfile.suggestedSegments.slice(0, 6).map((segment) => (
                      <div 
                        key={segment.id}
                        className={`p-4 rounded-lg border transition-all ${
                          segment.isSelected 
                            ? 'bg-blue-50 border-blue-200' 
                            : 'bg-slate-50 border-slate-200'
                        }`}
                        data-testid={`segment-${segment.id}`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-medium text-slate-900 text-sm">{segment.name}</h4>
                          <Badge variant="outline" className="text-xs">
                            {segment.relevanceScore}%
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{segment.description}</p>
                        {segment.keywords && segment.keywords.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {segment.keywords.slice(0, 3).map((keyword, i) => (
                              <Badge key={i} variant="secondary" className="text-xs py-0">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Key Topics */}
            {hasProfile && businessProfile?.signatureTopics && businessProfile.signatureTopics.length > 0 && (
              <Card className="border-slate-200 shadow-sm" data-testid="key-topics-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                        <Tag className="h-5 w-5 text-emerald-600" weight="fill" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Key Topics</CardTitle>
                        <CardDescription>Your signature themes for thought leadership</CardDescription>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        setEditingSection("pillars");
                        setShowChatSidebar(true);
                      }}
                    >
                      <PencilSimple className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {businessProfile.signatureTopics.map((topic, i) => (
                      <Badge 
                        key={i} 
                        className="bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 text-sm"
                      >
                        {topic}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Authority DNA Dashboard - Always visible, shows empty fields when no profile */}
            <AuthorityDNADashboard
              profile={businessProfile || null}
              onEditSection={(section) => {
                setEditingSection(section);
                setShowChatSidebar(true);
              }}
              isLoading={loadingProfile}
              linkedinConnected={!!linkedinAccount}
              onAnalyzeLinkedIn={async () => {
                if (linkedinAccount) {
                  toast.info("Analyzing your LinkedIn profile and posts...");
                  try {
                    const response = await fetch(`/api/sidekick/analyze-linkedin/${DEMO_USER_ID}`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                    });
                    const data = await response.json();
                    if (data.success) {
                      toast.success("Authority DNA updated from your LinkedIn!");
                      queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
                    } else {
                      toast.error(data.error || "Failed to analyze LinkedIn");
                    }
                  } catch (error) {
                    toast.error("Failed to analyze LinkedIn profile");
                  }
                }
              }}
            />
          </div>
        </div>

        {/* Floating Action Button to open Sidekick */}
        {!showChatSidebar && (
          <button
            onClick={() => setShowChatSidebar(true)}
            className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-rose-500 to-rose-600 rounded-full shadow-lg flex items-center justify-center text-white hover:shadow-xl transition-all hover:scale-105 z-40"
            data-testid="open-sidekick-fab"
          >
            <Robot className="h-6 w-6" weight="fill" />
          </button>
        )}

        {/* Sidekick Chat - Slide from Right */}
        <SidekickChatSidebar
          isOpen={showChatSidebar}
          onClose={() => {
            setShowChatSidebar(false);
            setEditingSection(null);
          }}
          onOpen={() => setShowChatSidebar(true)}
          profile={businessProfile || null}
          editingSection={editingSection}
          onUpdateDNA={(field, value) => {
            updateDNAMutation.mutate({ [field]: value });
          }}
          isUpdating={updateDNAMutation.isPending}
          linkedinConnected={!!linkedinAccount}
          onEnrichSegment={(linkedinUrl) => {
            toast.info("Enriching target profile...");
            fetch(`/api/sidekick/enrich-segment/${DEMO_USER_ID}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ linkedinUrl }),
            })
              .then(res => res.json())
              .then(() => {
                toast.success("Profile analyzed and added to segments!");
                queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
              })
              .catch(() => toast.error("Failed to analyze profile"));
          }}
        />

        {/* Smart Onboarding Wizard */}
        <SmartOnboardingWizard
          isOpen={showSmartOnboarding}
          onClose={() => setShowSmartOnboarding(false)}
          userId={DEMO_USER_ID}
          linkedinAccountId={linkedinAccount?.id}
          hasLinkedIn={!!linkedinAccount}
          onComplete={() => {
            queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
            toast.success("Authority DNA setup complete!");
          }}
        />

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
              {localAnswers.map((answer) => {
                const question = ONBOARDING_QUESTIONS.find(q => q.id === answer.questionId);
                return (
                  <div key={answer.questionId} className="space-y-2">
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                        <Robot className="h-4 w-4 text-rose-500" weight="fill" />
                      </div>
                      <div className="bg-slate-100 rounded-lg rounded-tl-none p-3 max-w-[85%]">
                        <p className="text-sm text-slate-700">{question?.question}</p>
                      </div>
                    </div>
                    <div className="flex gap-3 justify-end">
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
                      Click "Complete Setup" and I'll analyze your answers to create your personalized profile.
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
