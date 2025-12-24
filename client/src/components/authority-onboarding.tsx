import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Robot,
  ArrowRight,
  ArrowLeft,
  Sparkle,
  CircleNotch,
  CheckCircle,
  Target,
  Lightning,
  UsersThree,
  Crown,
  Brain,
  Globe,
  Star,
  Trophy,
  TrendUp,
} from "@phosphor-icons/react";
import { toast } from "sonner";

interface APISuggestion {
  field: string;
  value: string;
  source: string;
  confidence: number;
}

interface APIResponse {
  success: boolean;
  profileScore?: number;
  suggestions: APISuggestion[];
  message?: string;
  error?: string;
}

interface ProfileData {
  personaTitle?: string;
  targetAudience?: string;
  valueProposition?: string;
  authorityPillars?: string[];
  signatureTopics?: string[];
  voiceSignature?: string[];
  antiPersona?: string;
  profileScore?: number;
}

function transformAPIResponse(response: APIResponse): ProfileData {
  const profile: ProfileData = {
    profileScore: response.profileScore,
  };
  
  for (const suggestion of response.suggestions) {
    switch (suggestion.field) {
      case "personaTitle":
        profile.personaTitle = suggestion.value;
        break;
      case "targetAudience":
        profile.targetAudience = suggestion.value;
        break;
      case "valueProposition":
        profile.valueProposition = suggestion.value;
        break;
      case "antiPersona":
        profile.antiPersona = suggestion.value;
        break;
      case "authorityPillars":
        if (!profile.authorityPillars) profile.authorityPillars = [];
        profile.authorityPillars.push(suggestion.value);
        break;
      case "signatureTopics":
        if (!profile.signatureTopics) profile.signatureTopics = [];
        profile.signatureTopics.push(suggestion.value);
        break;
      case "voiceSignature":
        if (!profile.voiceSignature) profile.voiceSignature = [];
        profile.voiceSignature.push(suggestion.value);
        break;
    }
  }
  
  return profile;
}

function calculateAuthorityScore(result: ProfileData): { score: number; tier: string; tierColor: string } {
  if (result.profileScore !== undefined) {
    const score = Math.min(100, Math.max(0, result.profileScore));
    let tier = "Nascent";
    let tierColor = "text-slate-400";
    if (score >= 80) {
      tier = "Established";
      tierColor = "text-emerald-400";
    } else if (score >= 50) {
      tier = "Emerging";
      tierColor = "text-amber-400";
    }
    return { score, tier, tierColor };
  }
  
  let score = 0;
  if (result.personaTitle) score += 20;
  if (result.targetAudience) score += 15;
  if (result.valueProposition) score += 15;
  if (result.authorityPillars && result.authorityPillars.length > 0) {
    score += Math.min(20, result.authorityPillars.length * 5);
  }
  if (result.signatureTopics && result.signatureTopics.length > 0) {
    score += Math.min(15, result.signatureTopics.length * 3);
  }
  if (result.voiceSignature && result.voiceSignature.length > 0) {
    score += Math.min(10, result.voiceSignature.length * 3);
  }
  if (result.antiPersona) score += 5;
  
  const normalized = Math.min(100, score);
  
  let tier = "Nascent";
  let tierColor = "text-slate-400";
  if (normalized >= 80) {
    tier = "Established";
    tierColor = "text-emerald-400";
  } else if (normalized >= 50) {
    tier = "Emerging";
    tierColor = "text-amber-400";
  }
  
  return { score: normalized, tier, tierColor };
}

interface AuthorityOnboardingProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  userId: number;
  linkedinConnected: boolean;
}

const QUESTIONS = [
  {
    id: "target_audience",
    icon: UsersThree,
    question: "Who do you help?",
    subtitle: "Describe your ideal client - their role, company type, and industry.",
    placeholder: "e.g., VP of Sales at B2B SaaS startups in the tech industry...",
    chips: ["SaaS Founders", "Sales Leaders", "Marketing Heads", "Agency Owners", "Startup CEOs"],
  },
  {
    id: "problems_solved",
    icon: Target,
    question: "What's the #1 problem you solve?",
    subtitle: "What pain point keeps your clients up at night?",
    placeholder: "e.g., They struggle to hire quality salespeople and build consistent processes...",
    chips: ["Scaling challenges", "Revenue growth", "Hiring struggles", "Process gaps", "Lead generation"],
  },
  {
    id: "unique_approach",
    icon: Lightning,
    question: "What makes you different?",
    subtitle: "Why do clients choose you over alternatives?",
    placeholder: "e.g., I combine data-driven frameworks with hands-on coaching...",
    chips: ["Data-driven", "Hands-on", "Proven frameworks", "Industry experience", "Results-focused"],
  },
  {
    id: "content_topics",
    icon: Crown,
    question: "What topics excite you most?",
    subtitle: "What would you love to be known for?",
    placeholder: "e.g., Sales hiring strategies, outbound playbooks, startup GTM...",
    chips: ["Sales strategy", "Leadership", "GTM playbooks", "Hiring & teams", "Growth tactics"],
  },
  {
    id: "website_url",
    icon: Globe,
    question: "What's your website?",
    subtitle: "Optional - we'll analyze it to better understand your business.",
    placeholder: "https://yourcompany.com",
    chips: [],
    optional: true,
    inputType: "url",
  },
];

export function AuthorityOnboarding({
  isOpen,
  onClose,
  onComplete,
  userId,
  linkedinConnected,
}: AuthorityOnboardingProps) {
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentInput, setCurrentInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ProfileData | null>(null);

  const currentQuestion = QUESTIONS[currentStep];
  const isLastQuestion = currentStep === QUESTIONS.length - 1;
  const progress = ((currentStep + 1) / QUESTIONS.length) * 100;

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
      setAnswers({});
      setCurrentInput("");
      setIsAnalyzing(false);
      setAnalysisComplete(false);
      setAnalysisResult(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setCurrentInput(answers[currentQuestion?.id] || "");
  }, [currentStep, answers, currentQuestion?.id]);

  const handleChipClick = (chip: string) => {
    const current = currentInput.trim();
    if (current) {
      setCurrentInput(current + ", " + chip);
    } else {
      setCurrentInput(chip);
    }
  };

  const handleNext = useCallback(() => {
    if (!currentInput.trim() && !currentQuestion?.optional) return;

    const newAnswers = { ...answers, [currentQuestion.id]: currentInput.trim() };
    setAnswers(newAnswers);

    if (isLastQuestion) {
      runAnalysis(newAnswers);
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  }, [currentInput, currentQuestion, answers, isLastQuestion]);

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleNext();
    }
  };

  const analysisMutation = useMutation({
    mutationFn: async (allAnswers: Record<string, string>) => {
      const res = await fetch(`/api/sidekick/smart-onboarding/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          websiteUrl: allAnswers.website_url || undefined,
          onboardingAnswers: allAnswers,
        }),
      });
      if (!res.ok) throw new Error("Analysis failed");
      return res.json();
    },
    onSuccess: (data: APIResponse) => {
      setIsAnalyzing(false);
      setAnalysisComplete(true);
      const profileData = transformAPIResponse(data);
      setAnalysisResult(profileData);
      queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sidekick/dna-suggestions"] });
    },
    onError: () => {
      setIsAnalyzing(false);
      toast.error("Analysis failed. Please try again.");
    },
  });

  const runAnalysis = (allAnswers: Record<string, string>) => {
    setIsAnalyzing(true);
    analysisMutation.mutate(allAnswers);
  };

  const handleComplete = () => {
    onComplete();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-gradient-to-br from-slate-900 via-slate-800 to-rose-900 flex items-center justify-center"
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto px-6">
        {!isAnalyzing && !analysisComplete && (
          <>
            <div className="flex justify-between items-center mb-8">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center">
                  <Robot className="h-5 w-5 text-rose-400" weight="fill" />
                </div>
                <span className="text-white/60 text-sm">Building Your Authority DNA</span>
              </motion.div>
              <button
                onClick={onClose}
                className="text-white/40 hover:text-white/80 transition-colors text-sm"
              >
                Skip for now
              </button>
            </div>

            <div className="mb-8">
              <div className="flex gap-1.5 justify-center mb-4">
                {QUESTIONS.map((_, idx) => (
                  <motion.div
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === currentStep
                        ? "w-8 bg-rose-500"
                        : idx < currentStep
                        ? "w-3 bg-rose-500/60"
                        : "w-3 bg-white/20"
                    }`}
                    layoutId={`dot-${idx}`}
                  />
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="space-y-8"
              >
                <div className="text-center space-y-3">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-500/30"
                  >
                    <currentQuestion.icon className="h-8 w-8 text-white" weight="fill" />
                  </motion.div>
                  <motion.h1
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15 }}
                    className="text-3xl md:text-4xl font-bold text-white"
                  >
                    {currentQuestion.question}
                  </motion.h1>
                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-white/60 text-lg"
                  >
                    {currentQuestion.subtitle}
                  </motion.p>
                </div>

                {currentQuestion.chips.length > 0 && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.25 }}
                    className="flex flex-wrap justify-center gap-2"
                  >
                    {currentQuestion.chips.map((chip, idx) => (
                      <motion.button
                        key={chip}
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.3 + idx * 0.05 }}
                        whileHover={{ scale: 1.05, backgroundColor: "rgba(244, 63, 94, 0.3)" }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleChipClick(chip)}
                        className="px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white/80 text-sm hover:border-rose-400/50 transition-colors"
                        data-testid={`chip-${currentQuestion.id}-${idx}`}
                      >
                        {chip}
                      </motion.button>
                    ))}
                  </motion.div>
                )}

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.35 }}
                >
                  {currentQuestion.inputType === "url" ? (
                    <Input
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={currentQuestion.placeholder}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/40 text-lg py-6 text-center focus:border-rose-400 focus:ring-rose-400/20"
                      data-testid="input-onboarding"
                    />
                  ) : (
                    <Textarea
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={currentQuestion.placeholder}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/40 text-lg min-h-[120px] resize-none focus:border-rose-400 focus:ring-rose-400/20"
                      data-testid="input-onboarding"
                    />
                  )}
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="flex justify-between items-center"
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleBack}
                    disabled={currentStep === 0}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      currentStep === 0
                        ? "text-white/20 cursor-not-allowed"
                        : "text-white/60 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleNext}
                    disabled={!currentInput.trim() && !currentQuestion.optional}
                    className={`flex items-center gap-2 px-8 py-3 rounded-xl font-medium transition-all ${
                      currentInput.trim() || currentQuestion.optional
                        ? "bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50"
                        : "bg-white/10 text-white/40 cursor-not-allowed"
                    }`}
                    data-testid="button-next"
                  >
                    {isLastQuestion ? (
                      <>
                        <Sparkle className="h-5 w-5" weight="fill" />
                        Analyze My Profile
                      </>
                    ) : (
                      <>
                        Continue
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </motion.button>
                </motion.div>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-center text-white/40 text-sm"
                >
                  Press Enter to continue
                </motion.p>
              </motion.div>
            </AnimatePresence>
          </>
        )}

        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-500/30"
            >
              <Brain className="h-10 w-10 text-white" weight="fill" />
            </motion.div>
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-white">Analyzing Your Profile</h2>
              <p className="text-white/60">
                {linkedinConnected
                  ? "Checking your LinkedIn, website, and building your Authority DNA..."
                  : "Building your Authority DNA based on your answers..."}
              </p>
            </div>
            <div className="flex justify-center gap-2">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                  className="w-3 h-3 rounded-full bg-rose-500"
                />
              ))}
            </div>
          </motion.div>
        )}

        {analysisComplete && analysisResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {(() => {
              const { score, tier, tierColor } = calculateAuthorityScore(analysisResult);
              return (
                <>
                  <div className="text-center space-y-4">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", bounce: 0.5, delay: 0.1 }}
                      className="relative w-32 h-32 mx-auto"
                    >
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          stroke="rgba(255,255,255,0.1)"
                          strokeWidth="8"
                          fill="none"
                        />
                        <motion.circle
                          cx="64"
                          cy="64"
                          r="56"
                          stroke="url(#scoreGradient)"
                          strokeWidth="8"
                          fill="none"
                          strokeLinecap="round"
                          initial={{ strokeDasharray: "0 352" }}
                          animate={{ strokeDasharray: `${(score / 100) * 352} 352` }}
                          transition={{ duration: 1.5, delay: 0.3, ease: "easeOut" }}
                        />
                        <defs>
                          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#f43f5e" />
                            <stop offset="100%" stopColor="#ec4899" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.5 }}
                          className="text-4xl font-bold text-white"
                        >
                          {score}
                        </motion.span>
                        <span className="text-white/60 text-sm">Authority Score</span>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 }}
                      className="flex items-center justify-center gap-2"
                    >
                      <Trophy className={`h-5 w-5 ${tierColor}`} weight="fill" />
                      <span className={`font-semibold ${tierColor}`}>{tier} Authority</span>
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 space-y-4 border border-white/10"
                  >
                    {analysisResult.personaTitle && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-rose-500/20 flex items-center justify-center shrink-0">
                          <Crown className="h-4 w-4 text-rose-400" weight="fill" />
                        </div>
                        <div>
                          <p className="text-white/50 text-xs uppercase tracking-wide">Persona</p>
                          <p className="text-white font-medium">{analysisResult.personaTitle}</p>
                        </div>
                      </div>
                    )}

                    {analysisResult.authorityPillars && analysisResult.authorityPillars.length > 0 && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                          <Target className="h-4 w-4 text-blue-400" weight="fill" />
                        </div>
                        <div>
                          <p className="text-white/50 text-xs uppercase tracking-wide mb-1.5">Authority Pillars</p>
                          <div className="flex flex-wrap gap-1.5">
                            {analysisResult.authorityPillars.slice(0, 4).map((pillar, i) => (
                              <Badge key={i} className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-xs">
                                {pillar}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {analysisResult.signatureTopics && analysisResult.signatureTopics.length > 0 && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
                          <Star className="h-4 w-4 text-emerald-400" weight="fill" />
                        </div>
                        <div>
                          <p className="text-white/50 text-xs uppercase tracking-wide mb-1.5">Key Topics</p>
                          <div className="flex flex-wrap gap-1.5">
                            {analysisResult.signatureTopics.slice(0, 4).map((topic, i) => (
                              <Badge key={i} className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs">
                                {topic}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {analysisResult.targetAudience && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                          <UsersThree className="h-4 w-4 text-purple-400" weight="fill" />
                        </div>
                        <div>
                          <p className="text-white/50 text-xs uppercase tracking-wide">Target Audience</p>
                          <p className="text-white/80 text-sm line-clamp-2">{analysisResult.targetAudience}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>

                  {score < 80 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.9 }}
                      className="flex items-center gap-2 justify-center text-white/50 text-sm"
                    >
                      <TrendUp className="h-4 w-4" />
                      <span>Refine your DNA to reach {tier === "Nascent" ? "Emerging" : "Established"} status</span>
                    </motion.div>
                  )}

                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleComplete}
                    className="w-full px-8 py-3 rounded-xl font-medium bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50 transition-all"
                    data-testid="button-view-dna"
                  >
                    View Full Authority DNA
                  </motion.button>
                </>
              );
            })()}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
