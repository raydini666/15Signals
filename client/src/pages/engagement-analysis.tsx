import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { api, engagementApi, EngagementPattern, AnalysisProgress } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  MagnifyingGlass,
  Spinner,
  Warning,
  Lightning,
  Users,
  ChartLineUp,
  Target,
  CaretDown,
  CaretUp,
  ChatCircle,
  Tag
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const DEMO_USER_ID = 1;

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function EngagementPatternCard({ pattern, linkedinAccountId }: { pattern: EngagementPattern; linkedinAccountId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  
  const { data: comments, isLoading: loadingComments } = useQuery({
    queryKey: ['connection-comments', linkedinAccountId, pattern.memberUrn],
    queryFn: () => engagementApi.getComments(linkedinAccountId, pattern.memberUrn),
    enabled: isOpen,
  });

  const scoreColor = pattern.engagementScore >= 70 ? "text-green-600" :
                     pattern.engagementScore >= 40 ? "text-blue-600" : "text-gray-600";

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="hover:shadow-md transition-shadow" data-testid={`card-pattern-${pattern.id}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">
                  {pattern.memberUrn.split(':').pop()?.substring(0, 20) || 'Connection'}
                </CardTitle>
                <Badge variant="outline" className={cn("text-xs", scoreColor)}>
                  Score: {pattern.engagementScore}
                </Badge>
              </div>
              {pattern.summary && (
                <CardDescription className="mt-1 line-clamp-2">
                  {pattern.summary}
                </CardDescription>
              )}
            </div>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-toggle-comments">
                {isOpen ? <CaretUp className="h-4 w-4" /> : <CaretDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <div className="flex flex-wrap gap-2 mb-3">
            {pattern.topics.slice(0, 5).map((topic, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                <Tag className="h-3 w-3 mr-1" />
                {topic}
              </Badge>
            ))}
          </div>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <ChatCircle className="h-4 w-4" />
              <span>{pattern.commentCount} comments</span>
            </div>
            {pattern.engagementFrequency && (
              <div className="flex items-center gap-1">
                <Lightning className="h-4 w-4" />
                <span>{pattern.engagementFrequency} engager</span>
              </div>
            )}
            {pattern.avgCommentLength && (
              <span>~{pattern.avgCommentLength} chars/comment</span>
            )}
          </div>

          {pattern.industries.length > 0 && (
            <div className="mt-2 text-xs text-muted-foreground">
              Industries: {pattern.industries.join(', ')}
            </div>
          )}
          
          <CollapsibleContent className="mt-4">
            {loadingComments ? (
              <div className="flex items-center justify-center py-4">
                <Spinner className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : comments && comments.length > 0 ? (
              <div className="space-y-3 border-t pt-4">
                <h4 className="font-medium text-sm">Recent Comments</h4>
                {comments.slice(0, 5).map((comment) => (
                  <div key={comment.id} className="bg-muted/50 rounded-lg p-3 text-sm">
                    <p className="text-foreground">{comment.commentText}</p>
                    {comment.postAuthorName && (
                      <p className="text-xs text-muted-foreground mt-2">
                        On post by {comment.postAuthorName}
                      </p>
                    )}
                    {comment.commentedAt && (
                      <p className="text-xs text-muted-foreground">
                        {formatDate(comment.commentedAt)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No comments found for this connection
              </p>
            )}
          </CollapsibleContent>
        </CardContent>
      </Card>
    </Collapsible>
  );
}

export default function EngagementAnalysisPage() {
  const queryClient = useQueryClient();
  const [pollingEnabled, setPollingEnabled] = useState(false);

  const { data: accounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectedAccount = accounts.find(a => a.status === 'OK');

  const { data: patterns = [], isLoading: loadingPatterns, refetch: refetchPatterns } = useQuery({
    queryKey: ['engagement-patterns', connectedAccount?.id],
    queryFn: () => connectedAccount ? engagementApi.getPatterns(connectedAccount.id, 50) : [],
    enabled: !!connectedAccount,
  });

  const { data: latestRun } = useQuery({
    queryKey: ['latest-analysis-run', connectedAccount?.id],
    queryFn: () => connectedAccount ? engagementApi.getLatestRun(connectedAccount.id) : null,
    enabled: !!connectedAccount,
  });

  const { data: progress } = useQuery({
    queryKey: ['analysis-progress', connectedAccount?.id],
    queryFn: () => connectedAccount ? engagementApi.getProgress(connectedAccount.id) : Promise.resolve({ status: "idle" as const, totalConnections: 0, processedConnections: 0, failedConnections: 0 }),
    refetchInterval: pollingEnabled ? 2000 : false,
    enabled: !!connectedAccount,
  });

  useEffect(() => {
    if (progress?.status === 'running') {
      setPollingEnabled(true);
    } else if (progress?.status === 'completed' || progress?.status === 'failed') {
      setPollingEnabled(false);
      refetchPatterns();
    }
  }, [progress?.status, refetchPatterns]);

  const startAnalysisMutation = useMutation({
    mutationFn: () => {
      if (!connectedAccount) throw new Error('No connected account');
      return engagementApi.startAnalysis(connectedAccount.id, connectedAccount.unipileAccountId, 20);
    },
    onSuccess: () => {
      setPollingEnabled(true);
      queryClient.invalidateQueries({ queryKey: ['analysis-progress', connectedAccount?.id] });
    },
  });

  const isAnalyzing = progress?.status === 'running';
  const progressPercent = progress?.totalConnections 
    ? Math.round((progress.processedConnections / progress.totalConnections) * 100)
    : 0;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Engagement Analysis</h1>
          <p className="text-muted-foreground">
            Analyze your connections' engagement patterns to find the best opportunities for strategic interactions
          </p>
        </div>

        {!connectedAccount ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Warning className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No LinkedIn Account Connected</h3>
              <p className="text-muted-foreground mb-4">
                Connect your LinkedIn account to analyze your network's engagement patterns.
              </p>
              <Button onClick={() => window.location.href = '/settings'}>
                Go to Settings
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MagnifyingGlass className="h-5 w-5" />
                      Analyze Connections
                    </CardTitle>
                    <CardDescription>
                      Fetch and analyze comments from your connections to identify engagement patterns
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => startAnalysisMutation.mutate()}
                    disabled={isAnalyzing || startAnalysisMutation.isPending}
                    data-testid="button-start-analysis"
                  >
                    {isAnalyzing ? (
                      <>
                        <Spinner className="h-4 w-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Lightning className="h-4 w-4 mr-2" />
                        Analyze Connections
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              
              {isAnalyzing && progress && (
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>
                        Processing: {progress.currentConnection || 'Starting...'}
                      </span>
                      <span>
                        {progress.processedConnections} / {progress.totalConnections}
                      </span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                    {progress.failedConnections > 0 && (
                      <p className="text-xs text-orange-600">
                        {progress.failedConnections} failed (will retry next time)
                      </p>
                    )}
                  </div>
                </CardContent>
              )}

              {latestRun && !isAnalyzing && (
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground">
                    Last analysis: {formatDate(latestRun.startedAt)} - 
                    Processed {latestRun.processedConnections} connections
                  </p>
                </CardContent>
              )}
            </Card>

            {startAnalysisMutation.isError && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="py-4">
                  <p className="text-sm text-red-700">
                    {startAnalysisMutation.error?.message || 'Failed to start analysis'}
                  </p>
                </CardContent>
              </Card>
            )}

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Users className="h-5 w-5" />
                Connection Patterns
                {patterns.length > 0 && (
                  <Badge variant="secondary">{patterns.length}</Badge>
                )}
              </h2>
            </div>

            {loadingPatterns ? (
              <div className="flex items-center justify-center py-12">
                <Spinner className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : patterns.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Patterns Yet</h3>
                  <p className="text-muted-foreground">
                    Click "Analyze Connections" to fetch and analyze your network's engagement behavior.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {patterns.map((pattern) => (
                  <EngagementPatternCard 
                    key={pattern.id} 
                    pattern={pattern} 
                    linkedinAccountId={connectedAccount.id}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
