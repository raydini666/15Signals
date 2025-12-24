import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  CircleNotch,
  CheckCircle,
  X,
  MagnifyingGlass,
  LinkedinLogo,
  Globe,
  Lightning,
  ArrowRight,
  Check,
  XCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";

interface DnaSuggestion {
  id: number;
  userId: number;
  field: string;
  suggestedValue: string;
  source: string;
  confidence: number;
  status: "pending" | "accepted" | "dismissed";
  createdAt: string;
}

interface ProfileScore {
  id: number;
  userId: number;
  score: number;
  missingFields: string[];
  analysisDate: string;
}

interface SmartOnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  userId: number;
  linkedinAccountId?: string;
  hasLinkedIn: boolean;
  onComplete: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  personaTitle: "Persona Title",
  voiceSignature: "Voice Signature",
  authorityPillars: "Authority Pillars",
  antiPersona: "Anti-Persona",
  targetAudience: "Target Audience",
  valueProposition: "Value Proposition",
};

const STEPS = [
  { id: "linkedin", label: "Connect & Analyze", icon: LinkedinLogo },
  { id: "review", label: "Review Suggestions", icon: Sparkle },
];

export function SmartOnboardingWizard({
  isOpen,
  onClose,
  userId,
  linkedinAccountId,
  hasLinkedIn,
  onComplete,
}: SmartOnboardingWizardProps) {
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);

  const { data: suggestions = [], refetch: refetchSuggestions } = useQuery<DnaSuggestion[]>({
    queryKey: ["/api/sidekick/dna-suggestions", userId],
    queryFn: async () => {
      const res = await fetch(`/api/sidekick/dna-suggestions/${userId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isOpen,
  });

  const { data: profileScore, refetch: refetchScore } = useQuery<ProfileScore | null>({
    queryKey: ["/api/sidekick/profile-score", userId],
    queryFn: async () => {
      const res = await fetch(`/api/sidekick/profile-score/${userId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: isOpen,
  });

  const startAnalysisMutation = useMutation({
    mutationFn: async () => {
      setIsAnalyzing(true);
      const res = await fetch("/api/sidekick/smart-onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          linkedinAccountId,
          websiteUrl: websiteUrl || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to start analysis");
      return res.json();
    },
    onSuccess: (data) => {
      setIsAnalyzing(false);
      setAnalysisComplete(true);
      refetchSuggestions();
      refetchScore();
      if (data.profileScore !== undefined) {
        toast.success(`Profile analyzed! Score: ${data.profileScore}%`);
      } else {
        toast.success("Profile analyzed! Review your suggestions.");
      }
      setCurrentStep(1);
    },
    onError: () => {
      setIsAnalyzing(false);
      toast.error("Failed to analyze profile. Please try again.");
    },
  });

  const updateSuggestionMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "accepted" | "dismissed" }) => {
      const res = await fetch(`/api/sidekick/dna-suggestions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update suggestion");
      return res.json();
    },
    onSuccess: () => {
      refetchSuggestions();
      queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
    },
  });

  const handleStartAnalysis = () => {
    if (!hasLinkedIn) {
      toast.error("Please connect your LinkedIn account first");
      return;
    }
    startAnalysisMutation.mutate();
  };

  const handleAcceptSuggestion = (suggestion: DnaSuggestion) => {
    updateSuggestionMutation.mutate({ id: suggestion.id, status: "accepted" });
  };

  const handleDismissSuggestion = (suggestion: DnaSuggestion) => {
    updateSuggestionMutation.mutate({ id: suggestion.id, status: "dismissed" });
  };

  const handleComplete = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
    onComplete();
    onClose();
  };

  const pendingSuggestions = suggestions.filter((s) => s.status === "pending");
  const acceptedSuggestions = suggestions.filter((s) => s.status === "accepted");

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(0);
      setWebsiteUrl("");
      setIsAnalyzing(false);
      setAnalysisComplete(false);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lightning className="h-5 w-5 text-amber-500" weight="fill" />
            Smart Onboarding
          </DialogTitle>
          <DialogDescription>
            Let AI analyze your LinkedIn profile and website to auto-populate your Authority DNA
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 py-4">
          {STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg flex-1 ${
                  index === currentStep
                    ? "bg-rose-50 border border-rose-200"
                    : index < currentStep
                    ? "bg-emerald-50 border border-emerald-200"
                    : "bg-slate-50 border border-slate-200"
                }`}
              >
                <step.icon
                  className={`h-5 w-5 ${
                    index === currentStep
                      ? "text-rose-500"
                      : index < currentStep
                      ? "text-emerald-500"
                      : "text-slate-400"
                  }`}
                  weight={index <= currentStep ? "fill" : "regular"}
                />
                <span
                  className={`text-sm font-medium ${
                    index === currentStep
                      ? "text-rose-700"
                      : index < currentStep
                      ? "text-emerald-700"
                      : "text-slate-500"
                  }`}
                >
                  {step.label}
                </span>
                {index < currentStep && (
                  <CheckCircle className="h-4 w-4 text-emerald-500 ml-auto" weight="fill" />
                )}
              </div>
              {index < STEPS.length - 1 && (
                <ArrowRight className="h-4 w-4 text-slate-300 mx-2 shrink-0" />
              )}
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {currentStep === 0 && (
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <LinkedinLogo className="h-5 w-5 text-blue-600" weight="fill" />
                  Analyze Your LinkedIn Profile
                </CardTitle>
                <CardDescription>
                  We'll extract your headline, experience, and content themes to suggest your
                  Authority DNA
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!hasLinkedIn ? (
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-sm text-amber-700">
                      Please connect your LinkedIn account first to use Smart Onboarding.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-700">
                        Your LinkedIn account is connected. Click below to start the AI analysis.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Website URL (optional)
                      </label>
                      <Input
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="https://yourwebsite.com"
                        data-testid="input-website-url"
                      />
                      <p className="text-xs text-slate-500">
                        Adding your website helps us understand your business better
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              {profileScore && (
                <Card className="border-slate-200">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-700">Profile Strength</span>
                      <span className="text-lg font-bold text-rose-600">{profileScore.score}%</span>
                    </div>
                    <Progress value={profileScore.score} className="h-2" />
                    {profileScore.missingFields && profileScore.missingFields.length > 0 && (
                      <p className="text-xs text-slate-500 mt-2">
                        Missing: {profileScore.missingFields.join(", ")}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {pendingSuggestions.length > 0 && (
                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Review Suggestions</CardTitle>
                    <CardDescription>
                      Accept or dismiss AI-generated suggestions for your Authority DNA
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {pendingSuggestions.map((suggestion) => (
                      <div
                        key={suggestion.id}
                        className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2"
                        data-testid={`suggestion-${suggestion.id}`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge variant="outline" className="mb-1">
                              {FIELD_LABELS[suggestion.field] || suggestion.field}
                            </Badge>
                            <p className="text-sm text-slate-700">{suggestion.suggestedValue}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Badge
                              variant="secondary"
                              className="text-xs"
                            >
                              {suggestion.confidence}%
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-xs text-slate-500">Source: {suggestion.source}</span>
                          <div className="flex-1" />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                            onClick={() => handleAcceptSuggestion(suggestion)}
                            disabled={updateSuggestionMutation.isPending}
                            data-testid={`accept-suggestion-${suggestion.id}`}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-slate-500 hover:text-slate-700"
                            onClick={() => handleDismissSuggestion(suggestion)}
                            disabled={updateSuggestionMutation.isPending}
                            data-testid={`dismiss-suggestion-${suggestion.id}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {acceptedSuggestions.length > 0 && (
                <Card className="border-emerald-200 bg-emerald-50/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg text-emerald-700">Accepted</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {acceptedSuggestions.map((suggestion) => (
                      <div
                        key={suggestion.id}
                        className="flex items-center gap-2 p-2 bg-white rounded-lg border border-emerald-200"
                      >
                        <CheckCircle className="h-4 w-4 text-emerald-500" weight="fill" />
                        <Badge variant="outline" className="text-xs">
                          {FIELD_LABELS[suggestion.field] || suggestion.field}
                        </Badge>
                        <span className="text-sm text-slate-700 truncate flex-1">
                          {suggestion.suggestedValue}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {suggestions.length === 0 && !isAnalyzing && (
                <Card className="border-slate-200">
                  <CardContent className="pt-6 text-center">
                    <MagnifyingGlass className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-600">No suggestions yet. Run the analysis first.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        {isAnalyzing && (
          <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-lg border border-rose-200">
            <CircleNotch className="h-5 w-5 text-rose-500 animate-spin" />
            <div>
              <p className="text-sm font-medium text-rose-700">Analyzing your profile...</p>
              <p className="text-xs text-rose-600">
                This may take a minute. We're fetching your LinkedIn data, analyzing your website,
                and generating suggestions.
              </p>
            </div>
          </div>
        )}

        <div className="border-t pt-4 flex items-center justify-between">
          <Button variant="ghost" onClick={onClose} data-testid="button-cancel-smart-onboarding">
            Cancel
          </Button>
          <div className="flex items-center gap-2">
            {currentStep === 0 && (
              <Button
                onClick={handleStartAnalysis}
                disabled={!hasLinkedIn || isAnalyzing}
                className="gap-2 bg-rose-500 hover:bg-rose-600"
                data-testid="button-start-analysis"
              >
                {isAnalyzing ? (
                  <>
                    <CircleNotch className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <MagnifyingGlass className="h-4 w-4" />
                    Start Analysis
                  </>
                )}
              </Button>
            )}
            {currentStep === 1 && (
              <Button
                onClick={handleComplete}
                className="gap-2 bg-emerald-500 hover:bg-emerald-600"
                data-testid="button-complete-smart-onboarding"
              >
                <CheckCircle className="h-4 w-4" weight="fill" />
                Complete Setup
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
