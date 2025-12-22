import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ChartBar,
  TrendUp,
  User,
  UsersThree,
  Heart,
  ChatCircle,
  ShareNetwork,
  Eye,
  CheckCircle,
  Warning,
  XCircle,
  Star,
  Lightbulb,
  Article,
  CircleNotch,
  LinkedinLogo,
  ArrowRight
} from "@phosphor-icons/react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const DEMO_USER_ID = 1;

interface ProfileStrengthResult {
  overallScore: number;
  level: "Beginner" | "Intermediate" | "Advanced" | "Expert" | "All-Star";
  categories: {
    name: string;
    score: number;
    maxScore: number;
    status: "missing" | "weak" | "good" | "excellent";
    tips: string[];
  }[];
  recommendations: string[];
}

interface EngagementAnalytics {
  postsCount: number;
  totalReactions: number;
  totalComments: number;
  totalShares: number;
  avgEngagement: number;
  profileViews: number;
  connectionsCount: number;
  recentPosts: {
    id: string;
    text: string;
    reactions: number;
    comments: number;
    shares: number;
    createdAt: string;
  }[];
}

export default function ProfileInsightsPage() {
  const { data: profileStrength, isLoading: loadingStrength, error: strengthError } = useQuery<ProfileStrengthResult>({
    queryKey: ['profile-strength', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/profile-strength/${DEMO_USER_ID}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to analyze profile");
      }
      return res.json();
    },
    retry: false,
  });

  const { data: engagement, isLoading: loadingEngagement, error: engagementError } = useQuery<EngagementAnalytics>({
    queryKey: ['engagement-analytics', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/engagement-analytics/${DEMO_USER_ID}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to load engagement");
      }
      return res.json();
    },
    retry: false,
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "excellent": return <CheckCircle className="h-5 w-5 text-emerald-500" weight="fill" />;
      case "good": return <CheckCircle className="h-5 w-5 text-blue-500" weight="fill" />;
      case "weak": return <Warning className="h-5 w-5 text-amber-500" weight="fill" />;
      case "missing": return <XCircle className="h-5 w-5 text-rose-500" weight="fill" />;
      default: return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "excellent": return "bg-emerald-50 border-emerald-200 text-emerald-700";
      case "good": return "bg-blue-50 border-blue-200 text-blue-700";
      case "weak": return "bg-amber-50 border-amber-200 text-amber-700";
      case "missing": return "bg-rose-50 border-rose-200 text-rose-700";
      default: return "bg-slate-50 border-slate-200 text-slate-700";
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case "All-Star": return "bg-gradient-to-r from-amber-400 to-amber-600 text-white";
      case "Expert": return "bg-gradient-to-r from-purple-500 to-purple-700 text-white";
      case "Advanced": return "bg-gradient-to-r from-blue-500 to-blue-700 text-white";
      case "Intermediate": return "bg-gradient-to-r from-emerald-500 to-emerald-700 text-white";
      default: return "bg-gradient-to-r from-slate-400 to-slate-600 text-white";
    }
  };

  const noLinkedIn = strengthError?.message?.includes("No LinkedIn") || engagementError?.message?.includes("No LinkedIn");

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center">
              <ChartBar className="h-6 w-6 text-purple-500" weight="fill" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900" data-testid="page-title">
                Profile Insights
              </h1>
              <p className="text-slate-500 text-sm">Analyze your LinkedIn profile strength and engagement</p>
            </div>
          </div>
        </div>

        {noLinkedIn && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="py-8 text-center">
              <LinkedinLogo className="h-12 w-12 text-amber-500 mx-auto mb-4" weight="fill" />
              <h3 className="font-semibold text-lg text-slate-800 mb-2">Connect Your LinkedIn Account</h3>
              <p className="text-sm text-slate-600 mb-4 max-w-md mx-auto">
                To analyze your profile strength and engagement, please connect your LinkedIn account first.
              </p>
              <Link href="/settings">
                <Button className="gap-2">
                  Go to Settings
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {!noLinkedIn && (
          <Tabs defaultValue="strength" className="space-y-6">
            <TabsList className="bg-white border">
              <TabsTrigger value="strength" className="gap-2" data-testid="tab-strength">
                <Star className="h-4 w-4" />
                Profile Strength
              </TabsTrigger>
              <TabsTrigger value="engagement" className="gap-2" data-testid="tab-engagement">
                <TrendUp className="h-4 w-4" />
                Engagement
              </TabsTrigger>
            </TabsList>

            <TabsContent value="strength" className="space-y-6">
              {loadingStrength ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <CircleNotch className="h-8 w-8 text-purple-500 animate-spin mx-auto mb-3" />
                    <p className="text-slate-600">Analyzing your profile...</p>
                  </CardContent>
                </Card>
              ) : profileStrength ? (
                <>
                  <Card className="overflow-hidden">
                    <div className={`p-6 ${getLevelColor(profileStrength.level)}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white/80 text-sm">Profile Level</p>
                          <h2 className="text-3xl font-bold">{profileStrength.level}</h2>
                        </div>
                        <div className="text-right">
                          <p className="text-white/80 text-sm">Overall Score</p>
                          <h2 className="text-3xl font-bold">{profileStrength.overallScore}/100</h2>
                        </div>
                      </div>
                      <Progress 
                        value={profileStrength.overallScore} 
                        className="mt-4 h-3 bg-white/20"
                      />
                    </div>
                  </Card>

                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {profileStrength.categories.map((category) => (
                      <Card key={category.name} className={`border ${getStatusColor(category.status)}`}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-base">{category.name}</CardTitle>
                            {getStatusIcon(category.status)}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center gap-2 mb-3">
                            <Progress 
                              value={(category.score / category.maxScore) * 100} 
                              className="flex-1 h-2"
                            />
                            <span className="text-sm font-medium">
                              {category.score}/{category.maxScore}
                            </span>
                          </div>
                          <ul className="space-y-1">
                            {category.tips.map((tip, idx) => (
                              <li key={idx} className="text-xs text-slate-600 flex items-start gap-1">
                                <span className="mt-1 shrink-0">•</span>
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {profileStrength.recommendations.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Lightbulb className="h-5 w-5 text-amber-500" weight="fill" />
                          Top Recommendations
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {profileStrength.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                              <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-medium shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-sm text-slate-700">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-slate-600">Unable to analyze profile. Please try again.</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="engagement" className="space-y-6">
              {loadingEngagement ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <CircleNotch className="h-8 w-8 text-purple-500 animate-spin mx-auto mb-3" />
                    <p className="text-slate-600">Loading engagement data...</p>
                  </CardContent>
                </Card>
              ) : engagement ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center">
                            <Heart className="h-5 w-5 text-rose-500" weight="fill" />
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-slate-900">{engagement.totalReactions}</p>
                            <p className="text-sm text-slate-500">Total Reactions</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                            <ChatCircle className="h-5 w-5 text-blue-500" weight="fill" />
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-slate-900">{engagement.totalComments}</p>
                            <p className="text-sm text-slate-500">Total Comments</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                            <ShareNetwork className="h-5 w-5 text-purple-500" weight="fill" />
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-slate-900">{engagement.totalShares}</p>
                            <p className="text-sm text-slate-500">Total Shares</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                            <Eye className="h-5 w-5 text-emerald-500" weight="fill" />
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-slate-900">{engagement.profileViews}</p>
                            <p className="text-sm text-slate-500">Profile Views</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <TrendUp className="h-5 w-5 text-emerald-500" />
                          Engagement Overview
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <span className="text-sm text-slate-600">Posts Analyzed</span>
                          <span className="font-semibold">{engagement.postsCount}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <span className="text-sm text-slate-600">Avg. Engagement per Post</span>
                          <span className="font-semibold">{engagement.avgEngagement}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <span className="text-sm text-slate-600">Connections</span>
                          <span className="font-semibold">{engagement.connectionsCount.toLocaleString()}</span>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Article className="h-5 w-5 text-blue-500" />
                          Recent Posts
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {engagement.recentPosts.length > 0 ? (
                          <div className="space-y-3">
                            {engagement.recentPosts.slice(0, 4).map((post, idx) => (
                              <div key={post.id || idx} className="p-3 bg-slate-50 rounded-lg">
                                <p className="text-sm text-slate-700 line-clamp-2 mb-2">
                                  {post.text || "No text content"}
                                </p>
                                <div className="flex items-center gap-4 text-xs text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Heart className="h-3 w-3" /> {post.reactions}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <ChatCircle className="h-3 w-3" /> {post.comments}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <ShareNetwork className="h-3 w-3" /> {post.shares}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 text-center py-4">No recent posts found</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-slate-600">Unable to load engagement data. Please try again.</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </Layout>
  );
}
