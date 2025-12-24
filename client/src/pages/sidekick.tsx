import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Robot, 
  Sparkle, 
  Target,
  UsersThree,
  ChartLineUp,
  Crown,
  Gear,
  PencilSimple,
  Tag,
  Lightning,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Link } from "wouter";
import { AuthorityDNADashboard } from "@/components/authority-dna-dashboard";
import { AuthorityOnboarding } from "@/components/authority-onboarding";

const DEMO_USER_ID = 1;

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
  avatar?: string;
}

const GOALS = {
  build_authority: { label: "Build Authority", icon: Crown, description: "Establish yourself as an expert", color: "rose" },
  generate_leads: { label: "Generate Leads", icon: Target, description: "Attract potential customers", color: "emerald" },
  grow_network: { label: "Grow Network", icon: UsersThree, description: "Expand connections", color: "blue" },
  thought_leadership: { label: "Thought Leadership", icon: ChartLineUp, description: "Shape industry trends", color: "purple" },
} as const;

export default function SidekickPage() {
  const queryClient = useQueryClient();
  const [showOnboarding, setShowOnboarding] = useState(false);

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

  const hasProfile = !!businessProfile?.targetAudience || !!businessProfile?.personaTitle;
  const currentGoal = businessProfile?.currentGoal || "build_authority";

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

  return (
    <Layout>
      <div className="min-h-screen pb-20">
        <div className="p-6 max-w-5xl mx-auto space-y-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              {linkedinAccount?.avatar || linkedinAccount?.profilePictureUrl ? (
                <img 
                  src={linkedinAccount.avatar || linkedinAccount.profilePictureUrl} 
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
                className="gap-2 border-rose-200 text-rose-700 hover:bg-rose-50"
                onClick={() => setShowOnboarding(true)}
                data-testid="button-setup-dna"
              >
                <Sparkle className="h-4 w-4" weight="fill" />
                {hasProfile ? "Refine DNA" : "Setup DNA"}
              </Button>
              <Link href="/settings">
                <Button variant="outline" size="sm" className="gap-2">
                  <Gear className="h-4 w-4" />
                  Settings
                </Button>
              </Link>
            </div>
          </div>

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

          <AuthorityDNADashboard
            profile={businessProfile || null}
            onEditSection={() => setShowOnboarding(true)}
            isLoading={loadingProfile}
            linkedinConnected={!!linkedinAccount}
            onAnalyzeLinkedIn={async () => {
              if (linkedinAccount) {
                toast.info("Analyzing your LinkedIn profile...");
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

      <AuthorityOnboarding
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onComplete={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/sidekick/business-profile"] });
          queryClient.invalidateQueries({ queryKey: ["/api/sidekick/dna-suggestions"] });
          toast.success("Authority DNA setup complete!");
        }}
        userId={DEMO_USER_ID}
        linkedinConnected={!!linkedinAccount}
      />
    </Layout>
  );
}
