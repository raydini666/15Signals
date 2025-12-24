import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Robot,
  Sparkle,
  Crown,
  Lightning,
  CheckCircle,
  ArrowRight,
  CircleNotch,
  PencilSimple,
  Microphone,
  BookOpen,
  Target,
  Waveform,
  MagicWand,
  ArrowCounterClockwise,
  Lightbulb,
  Article,
  UsersThree,
  ChartLineUp,
} from "@phosphor-icons/react";
import { toast } from "sonner";

const DEMO_USER_ID = 1;

interface ContentSuggestion {
  pillar: string;
  headline: string;
  angle: string;
}

interface BakedIdentity {
  personaTitle: string;
  authorityPillars: string[];
  voiceSignature: string[];
  suggestedContentTopics: ContentSuggestion[];
}

interface BakingStatus {
  status: "pending" | "baking" | "completed" | "failed";
  progress: number;
  message: string;
  identity?: BakedIdentity;
}

interface BusinessProfile {
  id: number;
  userId: number;
  businessName: string | null;
  businessDescription: string | null;
  industry: string | null;
  targetAudience: string | null;
  valueProposition: string | null;
  signatureTopics: string[] | null;
  communicationStyle: string | null;
  personaTitle: string | null;
  authorityPillars: string[] | null;
  voiceSignature: string[] | null;
  bakingStatus: string | null;
  bakedAt: string | null;
  currentGoal: string | null;
  selectedGoals: string[] | null;
  customGoals: string[] | null;
}

const GOALS = {
  build_authority: { label: "Build Authority", icon: Crown, description: "Establish yourself as an expert" },
  generate_leads: { label: "Generate Leads", icon: Target, description: "Attract potential customers" },
  grow_network: { label: "Grow Network", icon: UsersThree, description: "Expand connections" },
  thought_leadership: { label: "Thought Leadership", icon: ChartLineUp, description: "Shape industry trends" },
} as const;

const BAKING_STEPS = [
  { id: 1, label: "Analyzing your answers", duration: 2000 },
  { id: 2, label: "Understanding your expertise", duration: 2500 },
  { id: 3, label: "Crafting your persona", duration: 3000 },
  { id: 4, label: "Defining authority pillars", duration: 2500 },
  { id: 5, label: "Calibrating your voice", duration: 2000 },
];

export default function KnowledgeBriefingPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [bakingStep, setBakingStep] = useState(0);
  const [bakingProgress, setBakingProgress] = useState(0);

  const { data: bakingStatus, refetch: refetchBaking } = useQuery<BakingStatus>({
    queryKey: ["baking-status", DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/sidekick/baking/${DEMO_USER_ID}`);
      if (!res.ok) throw new Error("Failed to fetch baking status");
      return res.json();
    },
    refetchInterval: (query) => {
      const data = query.state.data;
      return data?.status === "baking" ? 2000 : false;
    },
  });

  const { data: businessProfile } = useQuery<BusinessProfile>({
    queryKey: ["business-profile", DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/business-profile/${DEMO_USER_ID}`);
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
  });

  const startBakingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sidekick/baking/${DEMO_USER_ID}/start`, {
        method: "POST",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to start baking");
      }
      return res.json();
    },
    onSuccess: () => {
      refetchBaking();
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const resetBakingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sidekick/baking/${DEMO_USER_ID}/reset`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to reset");
      return res.json();
    },
    onSuccess: () => {
      refetchBaking();
      queryClient.invalidateQueries({ queryKey: ["business-profile", DEMO_USER_ID] });
    },
  });

  useEffect(() => {
    if (bakingStatus?.status === "baking") {
      const interval = setInterval(() => {
        setBakingStep((prev) => {
          if (prev < BAKING_STEPS.length - 1) {
            return prev + 1;
          }
          return prev;
        });
        setBakingProgress((prev) => Math.min(prev + 15, 95));
      }, 2000);

      return () => clearInterval(interval);
    } else if (bakingStatus?.status === "completed") {
      setBakingProgress(100);
    }
  }, [bakingStatus?.status]);

  useEffect(() => {
    if (bakingStatus?.status === "pending" && businessProfile?.bakingStatus !== "completed") {
      startBakingMutation.mutate();
    }
  }, [bakingStatus?.status, businessProfile?.bakingStatus]);

  const handleContinue = () => {
    setLocation("/sidekick");
  };

  const handleRebake = () => {
    setBakingStep(0);
    setBakingProgress(0);
    resetBakingMutation.mutate();
    setTimeout(() => {
      startBakingMutation.mutate();
    }, 500);
  };

  if (bakingStatus?.status === "baking" || startBakingMutation.isPending) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-slate-50 flex items-center justify-center p-6">
        <Card className="w-full max-w-lg border-rose-100 shadow-xl" data-testid="baking-card">
          <CardContent className="pt-8 pb-8 space-y-8">
            <div className="text-center space-y-4">
              <div className="relative w-24 h-24 mx-auto">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-rose-100 to-rose-200 animate-pulse" />
                <div className="absolute inset-2 rounded-full bg-white flex items-center justify-center">
                  <MagicWand className="h-10 w-10 text-rose-500 animate-bounce" weight="fill" />
                </div>
                <div className="absolute -inset-2 rounded-full border-4 border-rose-200 border-t-rose-500 animate-spin" />
              </div>
              
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Baking Your Identity</h2>
                <p className="text-slate-500 mt-1">The Sidekick is crafting your strategic persona...</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600 font-medium">
                  {BAKING_STEPS[bakingStep]?.label || "Finalizing..."}
                </span>
                <span className="text-rose-600 font-semibold">{bakingProgress}%</span>
              </div>
              <Progress value={bakingProgress} className="h-2" />
            </div>

            <div className="space-y-2">
              {BAKING_STEPS.map((step, idx) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                    idx < bakingStep
                      ? "bg-emerald-50 text-emerald-700"
                      : idx === bakingStep
                      ? "bg-rose-50 text-rose-700"
                      : "bg-slate-50 text-slate-400"
                  }`}
                >
                  {idx < bakingStep ? (
                    <CheckCircle className="h-5 w-5 text-emerald-500" weight="fill" />
                  ) : idx === bakingStep ? (
                    <CircleNotch className="h-5 w-5 text-rose-500 animate-spin" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-slate-300" />
                  )}
                  <span className="text-sm font-medium">{step.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (bakingStatus?.status === "failed") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-slate-50 flex items-center justify-center p-6">
        <Card className="w-full max-w-lg border-red-100 shadow-xl">
          <CardContent className="pt-8 pb-8 text-center space-y-6">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-100 flex items-center justify-center">
              <Lightning className="h-8 w-8 text-red-500" weight="fill" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Baking Failed</h2>
              <p className="text-slate-500 mt-1">Something went wrong. Let's try again.</p>
            </div>
            <Button onClick={handleRebake} className="bg-rose-500 hover:bg-rose-600">
              <ArrowCounterClockwise className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const identity = bakingStatus?.identity;

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-slate-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2 pt-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-sm font-medium">
            <CheckCircle className="h-4 w-4" weight="fill" />
            Identity Baked Successfully
          </div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="briefing-title">
            Meet Your Strategic Persona
          </h1>
          <p className="text-slate-500 max-w-md mx-auto">
            The Sidekick has analyzed your profile and created a unique identity to guide your thought leadership journey.
          </p>
        </div>

        <Card className="border-rose-100 shadow-lg overflow-hidden" data-testid="persona-card">
          <div className="bg-gradient-to-r from-rose-500 to-rose-600 p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                <Crown className="h-8 w-8 text-white" weight="fill" />
              </div>
              <div>
                <p className="text-rose-100 text-sm font-medium">Your Persona Title</p>
                <h2 className="text-2xl font-bold" data-testid="persona-title">
                  {identity?.personaTitle || "The Industry Expert"}
                </h2>
              </div>
            </div>
          </div>

          <CardContent className="pt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-purple-500" weight="fill" />
                  <h3 className="font-semibold text-slate-900">Authority Pillars</h3>
                </div>
                <p className="text-sm text-slate-500">
                  These are the core topics you'll focus on to build authority.
                </p>
                <div className="space-y-2">
                  {(identity?.authorityPillars || []).map((pillar, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-lg bg-purple-50 border border-purple-100"
                      data-testid={`pillar-${idx}`}
                    >
                      <div className="w-6 h-6 rounded-full bg-purple-500 text-white flex items-center justify-center text-xs font-bold">
                        {idx + 1}
                      </div>
                      <span className="text-sm font-medium text-purple-900">{pillar}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Waveform className="h-5 w-5 text-blue-500" weight="fill" />
                  <h3 className="font-semibold text-slate-900">Voice Signature</h3>
                </div>
                <p className="text-sm text-slate-500">
                  Stylistic rules that define your authentic content voice.
                </p>
                <div className="space-y-2">
                  {(identity?.voiceSignature || []).map((rule, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 border border-blue-100"
                      data-testid={`voice-${idx}`}
                    >
                      <Microphone className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" weight="fill" />
                      <span className="text-sm text-blue-900">{rule}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Separator className="my-6" />

            <div className="bg-slate-50 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-rose-500" weight="fill" />
                <h3 className="font-semibold text-slate-900">Your Profile Summary</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-slate-500">Business:</span>{" "}
                  <span className="font-medium text-slate-900">{businessProfile?.businessName || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500">Industry:</span>{" "}
                  <span className="font-medium text-slate-900">{businessProfile?.industry || "—"}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500">Target Audience:</span>{" "}
                  <span className="font-medium text-slate-900">{businessProfile?.targetAudience || "—"}</span>
                </div>
              </div>
            </div>

            {((businessProfile?.selectedGoals?.length || 0) > 0 || (businessProfile?.customGoals?.length || 0) > 0) && (
              <div className="bg-amber-50 rounded-xl p-4 space-y-3" data-testid="goals-section">
                <div className="flex items-center gap-2">
                  <Lightning className="h-5 w-5 text-amber-500" weight="fill" />
                  <h3 className="font-semibold text-slate-900">Your Goals</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(businessProfile?.selectedGoals || []).map((goalId, idx) => {
                    const goal = GOALS[goalId as keyof typeof GOALS];
                    const Icon = goal?.icon || Target;
                    return (
                      <Badge
                        key={goalId}
                        variant="secondary"
                        className="gap-1.5 px-3 py-1.5 bg-white border border-amber-200"
                        data-testid={`goal-badge-${idx}`}
                      >
                        <Icon className="h-3.5 w-3.5 text-amber-600" weight="fill" />
                        <span className="text-amber-800">{goal?.label || goalId}</span>
                      </Badge>
                    );
                  })}
                  {(businessProfile?.customGoals || []).map((customGoal, idx) => (
                    <Badge
                      key={`custom-${idx}`}
                      variant="outline"
                      className="gap-1.5 px-3 py-1.5 border-amber-200 text-amber-800"
                      data-testid={`custom-goal-badge-${idx}`}
                    >
                      <Sparkle className="h-3.5 w-3.5 text-amber-500" weight="fill" />
                      {customGoal}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {identity?.suggestedContentTopics && identity.suggestedContentTopics.length > 0 && (
          <Card className="border-emerald-100 shadow-lg" data-testid="content-suggestions-card">
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-emerald-500" weight="fill" />
                <h3 className="font-semibold text-slate-900">Your Content Roadmap</h3>
              </div>
              <p className="text-sm text-slate-500">
                The Sidekick suggests these topics to establish your authority. Click through to Discovery to find relevant conversations.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {identity.suggestedContentTopics.map((topic, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-emerald-50 border border-emerald-100 space-y-2"
                    data-testid={`content-topic-${idx}`}
                  >
                    <div className="flex items-start gap-2">
                      <Article className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" weight="fill" />
                      <span className="text-sm font-medium text-emerald-900">{topic.headline}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="outline" className="bg-white text-emerald-700 border-emerald-200">
                        {topic.pillar}
                      </Badge>
                      <span className="text-slate-500">{topic.angle}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-center gap-4 pt-4 pb-8">
          <Button
            variant="outline"
            onClick={handleRebake}
            disabled={resetBakingMutation.isPending}
            className="gap-2"
            data-testid="button-rebake"
          >
            <ArrowCounterClockwise className="h-4 w-4" />
            Rebake Identity
          </Button>
          <Button
            onClick={handleContinue}
            className="bg-rose-500 hover:bg-rose-600 gap-2 px-8"
            data-testid="button-continue"
          >
            Continue to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
