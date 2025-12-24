import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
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
} from "@phosphor-icons/react";
import { toast } from "sonner";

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
    onSuccess: () => {
      setIsAnalyzing(false);
      setAnalysisComplete(true);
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

        {analysisComplete && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30"
            >
              <CheckCircle className="h-10 w-10 text-white" weight="fill" />
            </motion.div>
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-white">Your Authority DNA is Ready!</h2>
              <p className="text-white/60">
                We've analyzed your profile and generated suggestions for your positioning.
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleComplete}
              className="px-8 py-3 rounded-xl font-medium bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50 transition-all"
              data-testid="button-view-dna"
            >
              View My Authority DNA
            </motion.button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
