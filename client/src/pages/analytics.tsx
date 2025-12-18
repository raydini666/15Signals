import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { api, LinkedInPost, analyticsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  LinkedinLogo,
  Spinner,
  Warning,
  ThumbsUp,
  ChatCircle,
  ShareNetwork,
  ChartLineUp,
  Eye,
  TrendUp,
  Trophy,
  ArrowSquareOut,
  Users,
  UsersFour,
  Lightning,
  Clock,
  CalendarBlank,
  ArrowUp,
  Lightbulb
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar
} from "recharts";

const DEMO_USER_ID = 1;

function formatTimeAgo(dateString?: string): string {
  if (!dateString) return 'Recently';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function getEngagementRate(post: LinkedInPost): number {
  const likes = post.likes_count || 0;
  const comments = post.comments_count || 0;
  const shares = post.shares_count || 0;
  return likes + comments * 2 + shares * 3;
}

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const queryClient = useQueryClient();

  const { data: linkedinAccounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectedAccount = linkedinAccounts.find(acc => acc.status === 'OK');

  const { data: postsData, isLoading, error } = useQuery({
    queryKey: ['my-linkedin-posts', connectedAccount?.unipileAccountId],
    queryFn: () => api.linkedin.getMyPosts(DEMO_USER_ID, connectedAccount!.unipileAccountId, 50),
    enabled: !!connectedAccount,
  });

  const { data: profile } = useQuery({
    queryKey: ['linkedin-profile', connectedAccount?.unipileAccountId],
    queryFn: () => api.linkedin.getProfile(DEMO_USER_ID, connectedAccount!.unipileAccountId),
    enabled: !!connectedAccount,
  });

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery({
    queryKey: ['engagement-leaderboard', DEMO_USER_ID],
    queryFn: () => analyticsApi.getLeaderboard(DEMO_USER_ID),
    enabled: !!connectedAccount && activeTab === 'leaderboard',
  });

  const { data: insights, isLoading: insightsLoading } = useQuery({
    queryKey: ['content-insights', DEMO_USER_ID],
    queryFn: () => analyticsApi.getInsights(DEMO_USER_ID),
    enabled: !!connectedAccount && activeTab === 'insights',
  });

  const buildLeaderboardMutation = useMutation({
    mutationFn: () => analyticsApi.buildLeaderboard(DEMO_USER_ID),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['engagement-leaderboard'] });
    },
  });

  const posts = postsData?.items || [];

  const totalLikes = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);
  const totalComments = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);
  const totalShares = posts.reduce((sum, p) => sum + (p.shares_count || 0), 0);
  const totalEngagement = totalLikes + totalComments + totalShares;
  const avgEngagement = posts.length > 0 ? Math.round(totalEngagement / posts.length) : 0;

  const topPosts = useMemo(() => {
    return [...posts]
      .sort((a, b) => getEngagementRate(b) - getEngagementRate(a))
      .slice(0, 5);
  }, [posts]);

  const chartData = useMemo(() => {
    const sortedPosts = [...posts]
      .filter(p => p.created_at)
      .sort((a, b) => new Date(a.created_at!).getTime() - new Date(b.created_at!).getTime());
    
    return sortedPosts.map((post, idx) => ({
      name: `Post ${idx + 1}`,
      date: post.created_at ? new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : `Post ${idx + 1}`,
      likes: post.likes_count || 0,
      comments: post.comments_count || 0,
      shares: post.shares_count || 0,
      engagement: getEngagementRate(post),
    }));
  }, [posts]);

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary" data-testid="text-page-title">
              Analytics
            </h1>
            <p className="text-muted-foreground">
              Track your LinkedIn content performance and engagement trends over time.
            </p>
          </div>
        </div>

        {!connectedAccount ? (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="py-12 text-center">
              <Warning weight="fill" className="h-12 w-12 text-amber-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Connect LinkedIn to View Analytics</h3>
              <p className="text-muted-foreground mb-6">
                Link your LinkedIn account to see detailed analytics on your content performance.
              </p>
              <Link href="/settings">
                <Button className="gap-2">
                  <LinkedinLogo weight="fill" className="h-4 w-4" />
                  Connect LinkedIn
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-8 text-center">
              <Warning weight="fill" className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to Load Analytics</h3>
              <p className="text-muted-foreground">
                There was an issue fetching your analytics data. Please try again later.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview" className="gap-2 font-bold text-red-600" data-testid="tab-overview">
                <ChartLineUp className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="gap-2 font-bold text-red-600" data-testid="tab-leaderboard">
                <Trophy className="h-4 w-4" />
                Leaderboard
              </TabsTrigger>
              <TabsTrigger value="insights" className="gap-2 font-bold text-red-600" data-testid="tab-insights">
                <Lightbulb className="h-4 w-4" />
                Insights
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Card data-testid="stat-total-posts">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Eye className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{posts.length}</p>
                      <p className="text-xs text-muted-foreground">Total Posts</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card data-testid="stat-total-likes">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                      <ThumbsUp className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{totalLikes.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Total Likes</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card data-testid="stat-total-comments">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                      <ChatCircle className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{totalComments.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Total Comments</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card data-testid="stat-total-shares">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                      <ShareNetwork className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{totalShares.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Total Shares</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card data-testid="stat-avg-engagement">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                      <TrendUp className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{avgEngagement}</p>
                      <p className="text-xs text-muted-foreground">Avg Engagement</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card data-testid="chart-engagement-trends">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ChartLineUp className="h-5 w-5 text-primary" />
                  <CardTitle>Engagement Trends</CardTitle>
                </div>
                <CardDescription>
                  Likes, comments, and shares across your recent posts
                </CardDescription>
              </CardHeader>
              <CardContent>
                {chartData.length === 0 ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    No data to display yet. Create some posts to see your engagement trends.
                  </div>
                ) : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis 
                          dataKey="date" 
                          className="text-xs fill-muted-foreground"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis 
                          className="text-xs fill-muted-foreground"
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--card))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '8px'
                          }}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="likes" 
                          stroke="#22c55e" 
                          strokeWidth={2}
                          dot={{ fill: '#22c55e', strokeWidth: 2 }}
                          name="Likes"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="comments" 
                          stroke="#8b5cf6" 
                          strokeWidth={2}
                          dot={{ fill: '#8b5cf6', strokeWidth: 2 }}
                          name="Comments"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="shares" 
                          stroke="#f59e0b" 
                          strokeWidth={2}
                          dot={{ fill: '#f59e0b', strokeWidth: 2 }}
                          name="Shares"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="chart-engagement-score">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendUp className="h-5 w-5 text-primary" />
                  <CardTitle>Engagement Score by Post</CardTitle>
                </div>
                <CardDescription>
                  Overall engagement score (likes + comments×2 + shares×3)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {chartData.length === 0 ? (
                  <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                    No data to display yet.
                  </div>
                ) : (
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis 
                          dataKey="date" 
                          className="text-xs fill-muted-foreground"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis 
                          className="text-xs fill-muted-foreground"
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--card))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '8px'
                          }}
                        />
                        <Bar 
                          dataKey="engagement" 
                          fill="hsl(var(--primary))" 
                          radius={[4, 4, 0, 0]}
                          name="Engagement Score"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="section-top-posts">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-primary" />
                  <CardTitle>Top Performing Posts</CardTitle>
                </div>
                <CardDescription>
                  Your 5 best posts ranked by engagement score
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {topPosts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No posts found. Start creating content to see your top performers!
                  </div>
                ) : (
                  topPosts.map((post, idx) => (
                    <div 
                      key={post.id || idx}
                      className={cn(
                        "flex items-start gap-4 p-4 rounded-lg border",
                        idx === 0 && "bg-amber-50 border-amber-200",
                        idx === 1 && "bg-slate-50 border-slate-200",
                        idx === 2 && "bg-orange-50 border-orange-200"
                      )}
                      data-testid={`top-post-${idx}`}
                    >
                      <div className={cn(
                        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm",
                        idx === 0 && "bg-amber-500 text-white",
                        idx === 1 && "bg-slate-400 text-white",
                        idx === 2 && "bg-orange-400 text-white",
                        idx > 2 && "bg-muted text-muted-foreground"
                      )}>
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm line-clamp-2 mb-2">
                          {post.text || 'No content'}
                        </p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <ThumbsUp className="h-3.5 w-3.5" />
                            {post.likes_count || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <ChatCircle className="h-3.5 w-3.5" />
                            {post.comments_count || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <ShareNetwork className="h-3.5 w-3.5" />
                            {post.shares_count || 0}
                          </span>
                          <Badge variant="outline" className="ml-auto">
                            Score: {getEngagementRate(post)}
                          </Badge>
                        </div>
                      </div>
                      {post.url && (
                        <a href={post.url} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                            <ArrowSquareOut className="h-4 w-4" />
                          </Button>
                        </a>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
            </TabsContent>

            <TabsContent value="leaderboard" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-primary" />
                      <CardTitle>Engagement Leaderboard</CardTitle>
                    </div>
                    <Button 
                      onClick={() => buildLeaderboardMutation.mutate()}
                      disabled={buildLeaderboardMutation.isPending}
                      variant="outline"
                      className="gap-2"
                      data-testid="button-build-leaderboard"
                    >
                      {buildLeaderboardMutation.isPending ? (
                        <Spinner className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowUp className="h-4 w-4" />
                      )}
                      Update Leaderboard
                    </Button>
                  </div>
                  <CardDescription>
                    People who engage most with your content - your biggest supporters
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {leaderboardLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Spinner className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="text-center py-12">
                      <UsersFour className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No leaderboard data yet</h3>
                      <p className="text-muted-foreground mb-4">
                        Click "Update Leaderboard" to analyze who engages with your content most.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {leaderboard.map((entry, idx) => (
                        <div 
                          key={entry.id}
                          className={cn(
                            "flex items-center gap-4 p-4 rounded-lg border",
                            idx === 0 && "bg-amber-50 border-amber-200",
                            idx === 1 && "bg-slate-50 border-slate-200",
                            idx === 2 && "bg-orange-50 border-orange-200"
                          )}
                          data-testid={`leaderboard-entry-${idx}`}
                        >
                          <div className={cn(
                            "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm",
                            idx === 0 && "bg-amber-500 text-white",
                            idx === 1 && "bg-slate-400 text-white",
                            idx === 2 && "bg-orange-400 text-white",
                            idx > 2 && "bg-muted text-muted-foreground"
                          )}>
                            {idx + 1}
                          </div>
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={entry.connectionAvatar} />
                            <AvatarFallback>{entry.connectionName?.slice(0, 2) || '?'}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{entry.connectionName || 'Unknown'}</p>
                            <p className="text-sm text-muted-foreground truncate">{entry.connectionHeadline}</p>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1 text-purple-600">
                              <ChatCircle className="h-4 w-4" />
                              <span>{entry.commentsGiven}</span>
                            </div>
                            <Badge variant="secondary">
                              Score: {entry.engagementScore}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="insights" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-primary" />
                    <CardTitle>Content Insights</CardTitle>
                  </div>
                  <CardDescription>
                    AI-powered recommendations based on your posting patterns
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {insightsLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Spinner className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : !insights ? (
                    <div className="text-center py-12">
                      <Lightbulb className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Unable to generate insights at this time.</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card className="bg-blue-50 border-blue-200">
                          <CardContent className="pt-6">
                            <div className="flex items-center gap-2 mb-3">
                              <Clock className="h-5 w-5 text-blue-600" />
                              <h3 className="font-semibold text-blue-900">Best Times</h3>
                            </div>
                            <div className="space-y-1">
                              {insights.bestHours.map((hour, idx) => (
                                <Badge key={idx} variant="outline" className="mr-1 bg-white">
                                  {hour}
                                </Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="bg-green-50 border-green-200">
                          <CardContent className="pt-6">
                            <div className="flex items-center gap-2 mb-3">
                              <CalendarBlank className="h-5 w-5 text-green-600" />
                              <h3 className="font-semibold text-green-900">Best Days</h3>
                            </div>
                            <div className="space-y-1">
                              {insights.bestDays.map((day, idx) => (
                                <Badge key={idx} variant="outline" className="mr-1 bg-white">
                                  {day}
                                </Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="bg-purple-50 border-purple-200">
                          <CardContent className="pt-6">
                            <div className="flex items-center gap-2 mb-3">
                              <Lightning className="h-5 w-5 text-purple-600" />
                              <h3 className="font-semibold text-purple-900">Top Content Types</h3>
                            </div>
                            <div className="space-y-1">
                              {insights.bestContentTypes.slice(0, 3).map((type, idx) => (
                                <div key={idx} className="text-sm">
                                  <span className="font-medium">{type.type}</span>
                                  <span className="text-muted-foreground ml-2">({type.count} posts)</span>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      <Card className="bg-amber-50 border-amber-200">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2 text-amber-900">
                            <Lightbulb className="h-5 w-5" />
                            Recommendations
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {insights.recommendations.map((rec, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <TrendUp className="h-5 w-5 text-amber-600 mt-0.5" />
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-sm text-muted-foreground mt-4">
                            Based on analysis of {insights.analyzedPosts} posts
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </Layout>
  );
}
