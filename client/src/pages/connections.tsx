import { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { api, LinkedInConnection, CachedConnection, CachedFollower, discoveryApi, PostAnalysis } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConnectionsTableView } from "@/components/ConnectionsTableView";
import { FunnelStage } from "@/components/FunnelStageIndicator";
import { 
  LinkedinLogo,
  Spinner,
  Warning,
  MagnifyingGlass,
  UserCircle,
  Funnel,
  Target,
  Check,
  X,
  Buildings,
  Users,
  UserPlus,
  Clock,
  ArrowsClockwise,
  Database,
  CloudArrowDown,
  CaretDown,
  CaretUp,
  Article,
  ThumbsUp,
  ChatCircle,
  Sparkle,
  Brain,
  Lightbulb,
  SquaresFour,
  List
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const DEMO_USER_ID = 1;

const DEFAULT_ICP_KEYWORDS = {
  titles: ['ceo', 'founder', 'cto', 'vp', 'director', 'head of', 'chief', 'owner', 'president', 'partner'],
  industries: ['saas', 'b2b', 'software', 'tech', 'startup', 'consulting', 'agency', 'marketing'],
};

type ConnectionLike = LinkedInConnection | CachedConnection | CachedFollower;

function getEnrichmentKey(item: ConnectionLike): string {
  const anyItem = item as any;
  return anyItem.memberUrn || anyItem.publicIdentifier || anyItem.provider_id || anyItem.memberId || String(anyItem.id) || '';
}

function getConnectionHeadline(item: ConnectionLike): string {
  return (item.headline || '').toLowerCase();
}

function getConnectionName(item: ConnectionLike): string {
  if ('name' in item && item.name) return item.name;
  if ('firstName' in item || 'lastName' in item) {
    return `${(item as any).firstName || ''} ${(item as any).lastName || ''}`.trim();
  }
  if ('first_name' in item || 'last_name' in item) {
    return `${(item as any).first_name || ''} ${(item as any).last_name || ''}`.trim();
  }
  return 'Unknown';
}

function getConnectionProfilePicture(item: ConnectionLike): string | null {
  if ('profilePictureUrl' in item) return item.profilePictureUrl;
  if ('profile_picture_url' in item) return (item as any).profile_picture_url;
  return null;
}

function getConnectionPublicId(item: ConnectionLike): string | null {
  if ('publicIdentifier' in item) return item.publicIdentifier;
  if ('public_identifier' in item) return (item as any).public_identifier;
  return null;
}

function getConnectionLocation(item: ConnectionLike): string | null {
  return (item as any).location || null;
}

function getConnectionKey(item: ConnectionLike): string {
  if ('memberUrn' in item) return item.memberUrn;
  if ('provider_id' in item) return (item as any).provider_id;
  if ('id' in item && typeof item.id === 'string') return item.id;
  return `${Date.now()}-${Math.random()}`;
}

function matchesICP(connection: ConnectionLike, icpKeywords: typeof DEFAULT_ICP_KEYWORDS): boolean {
  const headline = getConnectionHeadline(connection);
  
  const titleMatch = icpKeywords.titles.some(t => headline.includes(t));
  const industryMatch = icpKeywords.industries.some(i => headline.includes(i));
  
  return titleMatch || industryMatch;
}

function getICPScore(connection: ConnectionLike, icpKeywords: typeof DEFAULT_ICP_KEYWORDS): number {
  let score = 0;
  const headline = getConnectionHeadline(connection);
  
  icpKeywords.titles.forEach(t => {
    if (headline.includes(t)) score += 30;
  });
  
  icpKeywords.industries.forEach(i => {
    if (headline.includes(i)) score += 20;
  });
  
  return Math.min(100, score);
}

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

interface PersonCardProps {
  person: ConnectionLike;
  idx: number;
  icpKeywords: typeof DEFAULT_ICP_KEYWORDS;
  showIcpScore?: boolean;
  unipileAccountId?: string;
  enrichmentResults?: Map<string, EnrichmentResult>;
  onRefreshTimeline?: () => void;
}

function PersonCard({ person, idx, icpKeywords, showIcpScore = true, unipileAccountId, enrichmentResults, onRefreshTimeline }: PersonCardProps) {
  const [showPosts, setShowPosts] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showEnriched, setShowEnriched] = useState(false);
  const icpScore = getICPScore(person, icpKeywords);
  const isICP = matchesICP(person, icpKeywords);
  const displayName = getConnectionName(person);
  const profilePicture = getConnectionProfilePicture(person);
  const publicIdentifier = getConnectionPublicId(person);
  const location = getConnectionLocation(person);
  
  const identifier = publicIdentifier || (person as any).provider_id || (person as any).memberId;
  const memberUrn = (person as any).memberUrn;
  
  // Get enrichment data for this profile - use consistent key generation
  const enrichmentKey = getEnrichmentKey(person);
  const enrichmentData = enrichmentResults?.get(enrichmentKey);
  const isEnriched = enrichmentData?.status === 'success' || enrichmentData?.status === 'already_enriched';
  
  const { data: postsData, isLoading: postsLoading, error: postsError } = useQuery({
    queryKey: ['user-posts', unipileAccountId, identifier],
    queryFn: () => discoveryApi.getUserPosts(unipileAccountId!, identifier, 10),
    enabled: (showPosts || showAnalysis) && !!unipileAccountId && !!identifier,
  });
  
  const posts = postsData?.items || [];
  
  const { data: analysisData, isLoading: analysisLoading, refetch: runAnalysis, isFetching: analysisFetching } = useQuery({
    queryKey: ['post-analysis', unipileAccountId, identifier],
    queryFn: () => discoveryApi.analyzePosts(posts, displayName),
    enabled: false,
  });
  
  return (
    <Card 
      className={cn(
        "hover:shadow-md transition-all",
        isICP && showIcpScore && "border-l-4 border-l-green-500"
      )}
      data-testid={`card-person-${idx}`}
    >
      <CardContent className="pt-6">
        <div className="flex items-start gap-3">
          {profilePicture ? (
            <img 
              src={profilePicture} 
              alt={displayName}
              className="w-12 h-12 rounded-full object-cover border"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
              <UserCircle className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-foreground truncate">
                {displayName}
              </h3>
              {isICP && showIcpScore && (
                <Badge variant="default" className="bg-primary text-white flex-shrink-0">
                  ICP
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {person.headline || 'No headline'}
            </p>
            {location && (
              <p className="text-xs text-muted-foreground mt-2">
                {location}
              </p>
            )}
            {showIcpScore && icpScore > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${icpScore}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground">{icpScore}%</span>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex gap-2 mt-4 flex-wrap">
          {publicIdentifier && (
            <a 
              href={`https://linkedin.com/in/${publicIdentifier}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[100px]"
            >
              <Button variant="outline" size="sm" className="w-full gap-2">
                <LinkedinLogo weight="fill" className="h-4 w-4" />
                Profile
              </Button>
            </a>
          )}
          {isEnriched && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1 min-w-[100px] gap-2 bg-blue-50"
              onClick={() => setShowEnriched(!showEnriched)}
              data-testid={`button-enriched-${idx}`}
            >
              <Sparkle className="h-4 w-4 text-blue-600" />
              Enriched
              {showEnriched ? <CaretUp className="h-3 w-3" /> : <CaretDown className="h-3 w-3" />}
            </Button>
          )}
          {unipileAccountId && identifier && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1 min-w-[100px] gap-2"
              onClick={() => setShowPosts(!showPosts)}
              data-testid={`button-view-posts-${idx}`}
            >
              <Article className="h-4 w-4" />
              Posts
              {showPosts ? <CaretUp className="h-3 w-3" /> : <CaretDown className="h-3 w-3" />}
            </Button>
          )}
          {unipileAccountId && identifier && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1 min-w-[100px] gap-2"
              onClick={() => {
                setShowAnalysis(!showAnalysis);
              }}
              data-testid={`button-analyze-${idx}`}
            >
              <Brain className="h-4 w-4" />
              Analyze
              {showAnalysis ? <CaretUp className="h-3 w-3" /> : <CaretDown className="h-3 w-3" />}
            </Button>
          )}
        </div>
        
        {showEnriched && isEnriched && enrichmentData?.data && (
          <div className="mt-4 pt-4 border-t">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left side - Profile Data */}
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-3">Profile Data</p>
                <div className="space-y-2 text-sm">
                  {(enrichmentData.data.first_name || enrichmentData.data.last_name) && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Full Name:</span>
                      <span className="font-medium">{enrichmentData.data.first_name} {enrichmentData.data.last_name}</span>
                    </div>
                  )}
                  {enrichmentData.data.headline && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Headline:</span>
                      <span className="font-medium text-right text-xs">{enrichmentData.data.headline}</span>
                    </div>
                  )}
                  {enrichmentData.data.location && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location:</span>
                      <span className="font-medium">{enrichmentData.data.location}</span>
                    </div>
                  )}
                  {enrichmentData.data.connections_count && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Connections:</span>
                      <span className="font-medium">{enrichmentData.data.connections_count.toLocaleString()}</span>
                    </div>
                  )}
                  {enrichmentData.data.follower_count && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Followers:</span>
                      <span className="font-medium">{enrichmentData.data.follower_count.toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Right side - Engagement Timeline */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-muted-foreground font-medium">Engagement Timeline</p>
                  {(!enrichmentData.engagementTimeline || enrichmentData.engagementTimeline.length === 0) && onRefreshTimeline && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-xs gap-1"
                      onClick={onRefreshTimeline}
                      data-testid={`button-fetch-timeline-${idx}`}
                    >
                      <ArrowsClockwise className="h-3 w-3" />
                      Fetch Timeline
                    </Button>
                  )}
                </div>
                {enrichmentData.engagementTimeline && enrichmentData.engagementTimeline.length > 0 ? (
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                    {enrichmentData.engagementTimeline.map((item: EngagementTimelineItem, i: number) => (
                      <div key={i} className="bg-muted/50 rounded p-2 text-xs">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">
                            {item.reactionType === 'like' ? '👍' : 
                             item.reactionType === 'celebrate' ? '🎉' : 
                             item.reactionType === 'support' ? '💪' : 
                             item.reactionType === 'love' ? '❤️' : 
                             item.reactionType === 'insightful' ? '💡' : 
                             item.reactionType === 'funny' ? '😄' : '👍'}
                          </span>
                          <span className="font-medium truncate">{item.postAuthor || 'Reacted to a post'}</span>
                          <span className="text-muted-foreground ml-auto text-[10px]">
                            {item.date ? new Date(item.date).toLocaleDateString() : ''}
                          </span>
                        </div>
                        {item.postContent && (
                          <p className="text-muted-foreground line-clamp-2">{item.postContent}</p>
                        )}
                        {item.postUrl && (
                          <a 
                            href={item.postUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline text-[10px]"
                          >
                            View post →
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">No engagement data available</p>
                )}
              </div>
            </div>
          </div>
        )}

        {showPosts && (
          <div className="mt-4 pt-4 border-t">
            {postsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Spinner className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : postsError ? (
              <div className="text-center py-4 text-sm text-muted-foreground">
                <Warning className="h-5 w-5 mx-auto mb-2" />
                Could not load posts
              </div>
            ) : posts.length === 0 ? (
              <p className="text-center py-4 text-sm text-muted-foreground">
                No recent posts found
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                <p className="text-xs text-muted-foreground font-medium">Recent Posts ({posts.length})</p>
                {posts.map((post: any, i: number) => (
                  <div key={post.id || i} className="bg-muted/50 rounded-lg p-3 text-sm">
                    <p className="line-clamp-3">{post.text || 'No content'}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="h-3 w-3" />
                        {post.reaction_counter || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <ChatCircle className="h-3 w-3" />
                        {post.comment_counter || 0}
                      </span>
                      {post.parsed_datetime && (
                        <span>{formatTimeAgo(post.parsed_datetime)}</span>
                      )}
                    </div>
                    {post.share_url && (
                      <a 
                        href={post.share_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline mt-2 inline-block"
                      >
                        View on LinkedIn →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        
        {showAnalysis && (
          <div className="mt-4 pt-4 border-t">
            {postsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Spinner className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">Loading posts for analysis...</span>
              </div>
            ) : posts.length === 0 ? (
              <p className="text-center py-4 text-sm text-muted-foreground">
                No posts to analyze
              </p>
            ) : analysisFetching || analysisLoading ? (
              <div className="flex items-center justify-center py-4">
                <Spinner className="h-5 w-5 animate-spin text-primary" />
                <span className="ml-2 text-sm text-muted-foreground">Analyzing with AI...</span>
              </div>
            ) : analysisData ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  <h4 className="font-medium text-sm">AI Analysis</h4>
                </div>
                
                {analysisData.summary && (
                  <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
                    {analysisData.summary}
                  </p>
                )}
                
                {analysisData.topics && analysisData.topics.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Topics</p>
                    <div className="flex flex-wrap gap-1">
                      {analysisData.topics.map((topic, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {analysisData.expertise && analysisData.expertise.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Expertise Areas</p>
                    <div className="flex flex-wrap gap-1">
                      {analysisData.expertise.map((exp, i) => (
                        <Badge key={i} variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                          {exp}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {analysisData.contentStyle && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Content Style:</span>
                    <Badge variant="outline">{analysisData.contentStyle}</Badge>
                  </div>
                )}
                
                {analysisData.engagementOpportunities && analysisData.engagementOpportunities.length > 0 && (
                  <div className="bg-primary/5 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Lightbulb className="h-4 w-4 text-primary" />
                      <p className="text-xs font-medium">Engagement Opportunities</p>
                    </div>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      {analysisData.engagementOpportunities.map((opp, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-primary">•</span>
                          {opp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <Button 
                  size="sm" 
                  onClick={() => runAnalysis()}
                  disabled={posts.length === 0}
                  className="gap-2"
                >
                  <Sparkle className="h-4 w-4" />
                  Analyze Posts with AI
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface EngagementTimelineItem {
  reactionType: string;
  postAuthor: string;
  postAuthorUrl?: string;
  postContent: string;
  postUrl?: string;
  date: string;
}

interface EnrichmentResult {
  memberUrn: string;
  status: 'pending' | 'loading' | 'success' | 'error' | 'already_enriched';
  data?: any;
  engagementTimeline?: EngagementTimelineItem[];
  error?: string;
}

export default function ConnectionsPage() {
  const [activeTab, setActiveTab] = useState("connections");
  const [viewMode, setViewMode] = useState<"cards" | "table">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [showICPOnly, setShowICPOnly] = useState(false);
  const [icpKeywords, setIcpKeywords] = useState(DEFAULT_ICP_KEYWORDS);
  const [showIcpSettings, setShowIcpSettings] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [industryInput, setIndustryInput] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [enrichmentResults, setEnrichmentResults] = useState<Map<string, EnrichmentResult>>(new Map());
  const [isEnriching, setIsEnriching] = useState(false);
  const [engagementDialogOpen, setEngagementDialogOpen] = useState(false);
  const [engagementAnalysis, setEngagementAnalysis] = useState<any>(null);
  const [analyzingEngagement, setAnalyzingEngagement] = useState(false);
  const [currentAnalysisConnection, setCurrentAnalysisConnection] = useState<any>(null);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviteTarget, setInviteTarget] = useState<any>(null);
  const [sendingInvite, setSendingInvite] = useState(false);
  const queryClient = useQueryClient();

  const { data: linkedinAccounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectedAccount = linkedinAccounts.find(acc => acc.status === 'OK');

  // Sync status to check if we have cached data
  const { data: syncStatus, isLoading: syncStatusLoading } = useQuery({
    queryKey: ['sync-status', connectedAccount?.id],
    queryFn: () => api.linkedin.getSyncStatus(DEMO_USER_ID, connectedAccount!.id),
    enabled: !!connectedAccount,
  });

  // Cached connections from local database
  const { data: connectionsData, isLoading: connectionsLoading, error: connectionsError } = useQuery({
    queryKey: ['cached-connections', connectedAccount?.id],
    queryFn: () => api.linkedin.getCachedConnections(DEMO_USER_ID, connectedAccount!.id, 200),
    enabled: !!connectedAccount && syncStatus?.hasSyncedBefore,
  });

  // Cached followers from local database
  const { data: followersData, isLoading: followersLoading, error: followersError } = useQuery({
    queryKey: ['cached-followers', connectedAccount?.id],
    queryFn: () => api.linkedin.getCachedFollowers(DEMO_USER_ID, connectedAccount!.id, 200),
    enabled: !!connectedAccount && syncStatus?.hasSyncedBefore,
  });

  // Invitations still come from live API (no caching needed)
  const { data: invitationsData, isLoading: invitationsLoading, error: invitationsError } = useQuery({
    queryKey: ['linkedin-invitations', connectedAccount?.unipileAccountId],
    queryFn: () => api.linkedin.getPendingInvitations(DEMO_USER_ID, connectedAccount!.unipileAccountId),
    enabled: !!connectedAccount,
  });

  // Load existing enrichments from database
  const { data: existingEnrichments } = useQuery({
    queryKey: ['enrichments', connectedAccount?.id],
    queryFn: async () => {
      const response = await fetch(`/api/enrichment/all/${connectedAccount!.id}`);
      if (!response.ok) throw new Error('Failed to load enrichments');
      return response.json();
    },
    enabled: !!connectedAccount,
  });

  // Populate enrichmentResults from database on load
  useEffect(() => {
    if (existingEnrichments?.enrichments?.length > 0) {
      const newResults = new Map<string, EnrichmentResult>();
      for (const enrichment of existingEnrichments.enrichments) {
        newResults.set(enrichment.memberUrn, {
          memberUrn: enrichment.memberUrn,
          status: 'already_enriched',
          data: enrichment.data,
          engagementTimeline: enrichment.engagementTimeline || [],
        });
      }
      setEnrichmentResults(prev => {
        // Merge with any existing results from current session
        const merged = new Map(newResults);
        prev.forEach((value, key) => merged.set(key, value));
        return merged;
      });
    }
  }, [existingEnrichments]);

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: () => api.linkedin.syncRelationships(DEMO_USER_ID, connectedAccount!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
      queryClient.invalidateQueries({ queryKey: ['cached-connections'] });
      queryClient.invalidateQueries({ queryKey: ['cached-followers'] });
    },
  });

  const connections = connectionsData?.items || [];
  const followers = followersData?.items || [];
  const invitations = invitationsData?.items || [];

  const filterAndSort = (items: ConnectionLike[]) => {
    return items
      .filter(item => {
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const name = getConnectionName(item).toLowerCase();
          const headline = getConnectionHeadline(item);
          return name.includes(query) || headline.includes(query);
        }
        return true;
      })
      .filter(item => {
        if (showICPOnly) {
          return matchesICP(item, icpKeywords);
        }
        return true;
      })
      .sort((a, b) => getICPScore(b, icpKeywords) - getICPScore(a, icpKeywords));
  };

  const filteredConnections = useMemo(() => filterAndSort(connections), [connections, searchQuery, showICPOnly, icpKeywords]);
  const filteredFollowers = useMemo(() => filterAndSort(followers), [followers, searchQuery, showICPOnly, icpKeywords]);
  
  const needsInitialSync = connectedAccount && !syncStatus?.hasSyncedBefore && !syncStatusLoading;

  const icpMatches = connections.filter(c => matchesICP(c, icpKeywords)).length;

  const addTitleKeyword = () => {
    if (titleInput.trim() && !icpKeywords.titles.includes(titleInput.trim().toLowerCase())) {
      setIcpKeywords(prev => ({
        ...prev,
        titles: [...prev.titles, titleInput.trim().toLowerCase()]
      }));
      setTitleInput('');
    }
  };

  const addIndustryKeyword = () => {
    if (industryInput.trim() && !icpKeywords.industries.includes(industryInput.trim().toLowerCase())) {
      setIcpKeywords(prev => ({
        ...prev,
        industries: [...prev.industries, industryInput.trim().toLowerCase()]
      }));
      setIndustryInput('');
    }
  };

  const removeKeyword = (type: 'titles' | 'industries', keyword: string) => {
    setIcpKeywords(prev => ({
      ...prev,
      [type]: prev[type].filter(k => k !== keyword)
    }));
  };

  const toggleSelectionMode = () => {
    if (selectionMode) {
      setSelectionMode(false);
      setSelectedIds(new Set());
    } else {
      setSelectionMode(true);
    }
  };

  const handleBulkEnrich = async () => {
    if (selectedIds.size === 0 || !connectedAccount) return;
    
    setIsEnriching(true);
    
    // Get selected profiles
    const currentItems = activeTab === 'connections' ? filteredConnections : filteredFollowers;
    const selectedProfiles = currentItems.filter(item => {
      const id = (item as any).memberUrn || (item as any).publicIdentifier || String((item as any).id);
      return selectedIds.has(id);
    });

    // Set all selected as loading
    const newResults = new Map(enrichmentResults);
    selectedProfiles.forEach(profile => {
      const id = (profile as any).memberUrn || (profile as any).publicIdentifier || String((profile as any).id);
      newResults.set(id, { memberUrn: id, status: 'loading' });
    });
    setEnrichmentResults(newResults);

    try {
      const response = await fetch('/api/enrichment/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: DEMO_USER_ID,
          linkedinAccountId: connectedAccount.id,
          profiles: selectedProfiles.map(profile => ({
            memberUrn: (profile as any).memberUrn,
            publicIdentifier: (profile as any).publicIdentifier,
            targetName: (profile as any).name || `${(profile as any).firstName || ''} ${(profile as any).lastName || ''}`.trim(),
          })),
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        const updatedResults = new Map(enrichmentResults);
        data.results.forEach((result: any) => {
          const id = result.memberUrn || result.publicIdentifier;
          updatedResults.set(id, {
            memberUrn: id,
            status: result.status === 'already_enriched' ? 'already_enriched' : result.status,
            data: result.data,
            error: result.error,
          });
        });
        setEnrichmentResults(updatedResults);
        
        toast.success(
          `Enriched ${data.summary.success} profiles${data.summary.alreadyEnriched > 0 ? ` (${data.summary.alreadyEnriched} already enriched)` : ''}${data.summary.errors > 0 ? `, ${data.summary.errors} failed` : ''}`
        );
        
        if (data.summary.skipped > 0) {
          toast.warning(`${data.summary.skipped} profiles skipped due to monthly limit`);
        }
      } else {
        toast.error(data.error || 'Failed to enrich profiles');
        // Clear loading states
        const clearedResults = new Map(enrichmentResults);
        selectedProfiles.forEach(profile => {
          const id = (profile as any).memberUrn || (profile as any).publicIdentifier || String((profile as any).id);
          clearedResults.set(id, { memberUrn: id, status: 'error', error: data.error });
        });
        setEnrichmentResults(clearedResults);
      }
    } catch (error: any) {
      console.error('Bulk enrichment error:', error);
      toast.error('Failed to enrich profiles');
    } finally {
      setIsEnriching(false);
      setSelectionMode(false);
      setSelectedIds(new Set());
    }
  };

  const handleAnalyzeEngagements = async (connection: any, forceRefresh = false) => {
    if (!connectedAccount) return;
    
    const publicId = connection.publicIdentifier;
    if (!publicId) {
      toast.error('Cannot analyze: missing profile identifier');
      return;
    }

    const profileName = `${connection.firstName || ''} ${connection.lastName || ''}`.trim() || publicId;
    setCurrentAnalysisConnection(connection);
    setEngagementDialogOpen(true);
    setEngagementAnalysis(null);

    // First, try to fetch cached data (unless forcing refresh)
    if (!forceRefresh) {
      try {
        const cachedResponse = await fetch(`/api/enrichment/engagement-analysis/${connectedAccount.id}/${encodeURIComponent(publicId)}`);
        if (cachedResponse.ok) {
          const cachedData = await cachedResponse.json();
          setEngagementAnalysis({
            profileName,
            cached: true,
            ...cachedData,
          });
          return; // Use cached data
        }
      } catch (error) {
        // No cached data, continue to fetch fresh
      }
    }

    // Fetch fresh data from Apify
    setAnalyzingEngagement(true);
    try {
      const profileUrl = `https://www.linkedin.com/in/${publicId}/`;
      const response = await fetch('/api/enrichment/engagement-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          linkedinAccountId: connectedAccount.id,
          profileUrl,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setEngagementAnalysis({
          profileName,
          cached: false,
          ...data,
        });
        toast.success(`Analyzed ${data.postsAnalyzed} posts`);
      } else {
        toast.error(data.error || 'Failed to analyze engagements');
        setEngagementDialogOpen(false);
      }
    } catch (error: any) {
      console.error('Engagement analysis error:', error);
      toast.error('Failed to analyze engagements');
      setEngagementDialogOpen(false);
    } finally {
      setAnalyzingEngagement(false);
    }
  };

  const handleOpenInviteDialog = (person: any) => {
    setInviteTarget(person);
    setInviteMessage('');
    setInviteDialogOpen(true);
  };

  const handleSendInvite = async () => {
    if (!connectedAccount || !inviteTarget?.publicIdentifier) return;
    
    setSendingInvite(true);
    try {
      const response = await fetch('/api/linkedin/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: DEMO_USER_ID,
          unipileAccountId: connectedAccount.unipileAccountId,
          publicIdentifier: inviteTarget.publicIdentifier,
          message: inviteMessage || undefined,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Connection invitation sent!');
        setInviteDialogOpen(false);
      } else {
        toast.error(data.error || 'Failed to send invitation');
      }
    } catch (error: any) {
      console.error('Send invite error:', error);
      toast.error('Failed to send invitation');
    } finally {
      setSendingInvite(false);
    }
  };

  const isLoading = activeTab === 'connections' ? connectionsLoading : 
                    activeTab === 'followers' ? followersLoading : invitationsLoading;
  const error = activeTab === 'connections' ? connectionsError : 
                activeTab === 'followers' ? followersError : invitationsError;

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold" data-testid="text-page-title">
              Network
            </h1>
            <p className="text-muted-foreground">
              Browse your professional network, followers, and engagement pipeline.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {connectedAccount && (
              <Button 
                variant="outline" 
                className="gap-2 bg-card"
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending || syncStatus?.syncInProgress}
                data-testid="button-sync"
              >
                {syncMutation.isPending || syncStatus?.syncInProgress ? (
                  <Spinner className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowsClockwise className="h-4 w-4" />
                )}
                {syncMutation.isPending || syncStatus?.syncInProgress ? 'Syncing...' : 'Sync Network'}
              </Button>
            )}
            {connectedAccount && viewMode === "table" && (activeTab === 'connections' || activeTab === 'followers') && (
              <Button 
                variant={selectionMode ? "default" : "outline"} 
                className="gap-2 bg-card"
                onClick={toggleSelectionMode}
                data-testid="button-enrich-profiles"
              >
                <Sparkle className="h-4 w-4" />
                {selectionMode ? 'Cancel Selection' : 'Enrich Profiles'}
              </Button>
            )}
            <Button 
              variant={showIcpSettings ? "default" : "outline"} 
              className="gap-2 bg-card"
              onClick={() => setShowIcpSettings(!showIcpSettings)}
              data-testid="button-icp-settings"
            >
              <Target className="h-4 w-4" />
              ICP Settings
            </Button>
          </div>
        </div>

        {/* Connection Analytics Card */}
        {connectedAccount && !needsInitialSync && (
          <div className="rounded-2xl p-6 md:p-8 bg-gradient-to-br from-[#1e1b4b] via-[#4c1d95] to-[#7c3aed] text-white relative overflow-hidden shadow-xl">
            {/* Decorative background elements */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500/30 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-violet-400/20 rounded-full blur-2xl" />
            </div>
            <div className="relative flex flex-col md:flex-row items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-lg">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 3V21H21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M7 16L11 10L15 14L21 6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="7" cy="16" r="2" fill="white"/>
                    <circle cx="11" cy="10" r="2" fill="white"/>
                    <circle cx="15" cy="14" r="2" fill="white"/>
                    <circle cx="21" cy="6" r="2" fill="white"/>
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold mb-2">Connection Analytics</h2>
                  <p className="text-white/70 text-sm max-w-lg leading-relaxed">
                    Deep dive into your network performance. Analyze connection acceptance rates, engagement velocity, and demographic breakdowns.
                  </p>
                </div>
              </div>
              <Link href="/analytics">
                <Button className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white border-0 gap-2 shadow-lg px-5" data-testid="button-view-full-report">
                  View Full Report
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Initial sync prompt */}
        {needsInitialSync && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="py-8 text-center">
              <CloudArrowDown className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Sync Your Network</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Download your LinkedIn connections and followers to your local database for faster loading and offline access.
              </p>
              <Button 
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending}
                className="gap-2"
                data-testid="button-initial-sync"
              >
                {syncMutation.isPending ? (
                  <Spinner className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowsClockwise className="h-4 w-4" />
                )}
                {syncMutation.isPending ? 'Syncing...' : 'Start Sync'}
              </Button>
            </CardContent>
          </Card>
        )}

        {!connectedAccount ? (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="py-12 text-center">
              <Warning weight="fill" className="h-12 w-12 text-amber-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Connect LinkedIn to See Your Network</h3>
              <p className="text-muted-foreground mb-6">
                Link your LinkedIn account to browse your network and identify ICP matches.
              </p>
              <Link href="/settings">
                <Button className="gap-2">
                  <LinkedinLogo weight="fill" className="h-4 w-4" />
                  Connect LinkedIn
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {showIcpSettings && (
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader>
                  <h3 className="font-semibold flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Ideal Customer Profile (ICP) Keywords
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Define keywords to identify connections that match your target audience.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Job Titles</label>
                    <div className="flex gap-2 mb-2">
                      <Input 
                        placeholder="e.g., VP Sales, CMO..."
                        value={titleInput}
                        onChange={(e) => setTitleInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addTitleKeyword()}
                        data-testid="input-icp-title"
                      />
                      <Button onClick={addTitleKeyword} size="sm">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {icpKeywords.titles.map(t => (
                        <Badge key={t} variant="secondary" className="gap-1">
                          {t}
                          <button onClick={() => removeKeyword('titles', t)} className="hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Industries / Keywords</label>
                    <div className="flex gap-2 mb-2">
                      <Input 
                        placeholder="e.g., fintech, healthcare..."
                        value={industryInput}
                        onChange={(e) => setIndustryInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addIndustryKeyword()}
                        data-testid="input-icp-industry"
                      />
                      <Button onClick={addIndustryKeyword} size="sm">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {icpKeywords.industries.map(i => (
                        <Badge key={i} variant="secondary" className="gap-1">
                          {i}
                          <button onClick={() => removeKeyword('industries', i)} className="hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              {activeTab !== 'invitations' && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center">
                      <Users className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-semibold tracking-tight">
                        {(activeTab === 'connections' ? connections.length : followers.length).toLocaleString()}
                      </p>
                      <p className="text-xs text-slate-500">
                        Total {activeTab === 'connections' ? 'Connections' : 'Followers'}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-full bg-green-50 flex items-center justify-center">
                      <Target className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-semibold tracking-tight">{icpMatches.toLocaleString()}</p>
                      <p className="text-xs text-slate-500">ICP Matches</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-full bg-purple-50 flex items-center justify-center">
                      <Buildings className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-semibold tracking-tight">
                        {Math.round((icpMatches / Math.max(connections.length, 1)) * 100)}%
                      </p>
                      <p className="text-xs text-slate-500">Match Rate</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-full bg-violet-50 flex items-center justify-center">
                      <Check className="h-5 w-5 text-violet-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-semibold tracking-tight">
                        {(activeTab === 'connections' ? filteredConnections.length : filteredFollowers.length).toLocaleString()}
                      </p>
                      <p className="text-xs text-slate-500">Showing</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Search bar and filters row */}
              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                <div className="flex gap-2 w-full lg:w-auto flex-wrap items-center">
                  <div className="relative flex-1 lg:w-48">
                    <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input 
                      placeholder="Search contact..." 
                      className="pl-9 h-10 rounded-xl bg-slate-50 border-slate-200 focus:ring-2 focus:ring-primary/30"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      data-testid="input-search"
                    />
                  </div>
                  <Button variant="outline" className="h-10 rounded-xl gap-2 bg-white border-slate-200 text-slate-600 hover:bg-slate-50" data-testid="button-date-filter">
                    <Clock className="h-4 w-4" />
                    Last 7 Days
                    <CaretDown className="h-3 w-3 ml-1" />
                  </Button>
                  {activeTab !== 'invitations' && (
                    <Button 
                      variant="outline"
                      className={cn(
                        "h-10 rounded-xl gap-2",
                        showICPOnly 
                          ? "bg-primary/10 border-primary/40 text-primary hover:bg-primary/20" 
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      )}
                      onClick={() => setShowICPOnly(!showICPOnly)}
                      data-testid="button-filter-icp"
                    >
                      <Funnel className="h-4 w-4" />
                      Show ICP
                    </Button>
                  )}
                </div>
                
                {/* Tabs as inline text links with counts */}
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setActiveTab('connections')}
                    className={cn(
                      "text-sm font-medium transition-colors flex items-center gap-2",
                      activeTab === 'connections' 
                        ? "text-foreground" 
                        : "text-slate-400 hover:text-slate-600"
                    )}
                    data-testid="tab-connections"
                  >
                    Connections
                    <span className={cn(
                      "text-xs font-semibold",
                      activeTab === 'connections' ? "text-primary" : "text-slate-400"
                    )}>
                      {connections.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('followers')}
                    className={cn(
                      "text-sm font-medium transition-colors flex items-center gap-2",
                      activeTab === 'followers' 
                        ? "text-foreground" 
                        : "text-slate-400 hover:text-slate-600"
                    )}
                    data-testid="tab-followers"
                  >
                    Followers
                    <span className={cn(
                      "text-xs font-semibold",
                      activeTab === 'followers' ? "text-primary" : "text-slate-400"
                    )}>
                      {followers.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('invitations')}
                    className={cn(
                      "text-sm font-medium transition-colors flex items-center gap-2",
                      activeTab === 'invitations' 
                        ? "text-foreground" 
                        : "text-slate-400 hover:text-slate-600"
                    )}
                    data-testid="tab-invitations"
                  >
                    Invitations
                    <span className={cn(
                      "text-xs font-semibold",
                      activeTab === 'invitations' ? "text-primary" : "text-slate-400"
                    )}>
                      {invitations.length}
                    </span>
                  </button>
                </div>
              </div>

              <TabsContent value="connections" className="mt-0">
                {connectionsLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <Spinner className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : connectionsError ? (
                  <Card className="border-red-200 bg-red-50">
                    <CardContent className="py-8 text-center">
                      <Warning weight="fill" className="h-12 w-12 text-red-500 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Unable to Load Connections</h3>
                      <p className="text-muted-foreground">
                        There was an issue fetching your LinkedIn connections. Please try again later.
                      </p>
                    </CardContent>
                  </Card>
                ) : filteredConnections.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <UserCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Connections Found</h3>
                      <p className="text-muted-foreground">
                        {searchQuery || showICPOnly 
                          ? "Try adjusting your search or filters"
                          : "Your LinkedIn connection data will appear here once synced."}
                      </p>
                    </CardContent>
                  </Card>
                ) : viewMode === "table" ? (
                  <ConnectionsTableView 
                    connections={filteredConnections as any}
                    onUpdateStage={async (connectionId, stage) => {
                      try {
                        await fetch(`/api/linkedin/connection/${connectionId}/stage`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ funnelStage: stage }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['cached-connections'] });
                      } catch (error) {
                        console.error('Failed to update stage:', error);
                      }
                    }}
                    onEnrich={async (connection: any) => {
                      try {
                        const response = await fetch('/api/enrichment/enrich', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            userId: DEMO_USER_ID,
                            linkedinAccountId: connectedAccount?.id,
                            publicIdentifier: connection.publicIdentifier,
                            memberUrn: connection.memberUrn,
                            targetName: `${connection.firstName || ''} ${connection.lastName || ''}`.trim(),
                          }),
                        });
                        const data = await response.json();
                        if (data.success || data.alreadyEnriched) {
                          toast.success(`Profile enriched!${data.remaining !== undefined ? ` (${data.remaining} enrichments remaining)` : ''}`);
                          const newResults = new Map(enrichmentResults);
                          const id = getEnrichmentKey(connection);
                          newResults.set(id, { 
                            memberUrn: id, 
                            status: data.alreadyEnriched ? 'already_enriched' : 'success', 
                            data: data.data,
                            engagementTimeline: data.engagementTimeline || []
                          });
                          setEnrichmentResults(newResults);
                        } else {
                          toast.error(data.error || 'Failed to enrich profile');
                        }
                      } catch (error) {
                        console.error('Failed to enrich profile:', error);
                        toast.error('Failed to enrich profile');
                      }
                    }}
                    onRefreshTimeline={async (connection: any) => {
                      try {
                        toast.info('Fetching engagement timeline...');
                        const response = await fetch('/api/enrichment/enrich', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            userId: DEMO_USER_ID,
                            linkedinAccountId: connectedAccount?.id,
                            publicIdentifier: connection.publicIdentifier,
                            memberUrn: connection.memberUrn,
                            targetName: `${connection.firstName || ''} ${connection.lastName || ''}`.trim(),
                            force: true,
                          }),
                        });
                        const data = await response.json();
                        if (data.success) {
                          toast.success('Engagement timeline fetched!');
                          const newResults = new Map(enrichmentResults);
                          const id = getEnrichmentKey(connection);
                          newResults.set(id, { 
                            memberUrn: id, 
                            status: 'success', 
                            data: data.data,
                            engagementTimeline: data.engagementTimeline || []
                          });
                          setEnrichmentResults(newResults);
                        } else {
                          toast.error(data.error || 'Failed to fetch timeline');
                        }
                      } catch (error) {
                        console.error('Failed to fetch timeline:', error);
                        toast.error('Failed to fetch timeline');
                      }
                    }}
                    onAnalyzeEngagements={handleAnalyzeEngagements}
                    onInviteToConnect={handleOpenInviteDialog}
                    isLoading={connectionsLoading}
                    selectionMode={selectionMode}
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    enrichmentResults={enrichmentResults}
                  />
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredConnections.map((conn, idx) => (
                      <PersonCard 
                        key={getConnectionKey(conn)} 
                        person={conn} 
                        idx={idx} 
                        icpKeywords={icpKeywords}
                        unipileAccountId={connectedAccount?.unipileAccountId}
                        enrichmentResults={enrichmentResults}
                        onRefreshTimeline={async () => {
                          try {
                            toast.info('Fetching engagement timeline...');
                            const response = await fetch('/api/enrichment/enrich', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                userId: DEMO_USER_ID,
                                linkedinAccountId: connectedAccount?.id,
                                publicIdentifier: (conn as any).publicIdentifier,
                                memberUrn: (conn as any).memberUrn,
                                targetName: `${(conn as any).firstName || ''} ${(conn as any).lastName || ''}`.trim(),
                                force: true,
                              }),
                            });
                            const data = await response.json();
                            if (data.success) {
                              toast.success('Engagement timeline fetched!');
                              const newResults = new Map(enrichmentResults);
                              const id = getEnrichmentKey(conn);
                              newResults.set(id, { 
                                memberUrn: id, 
                                status: 'success', 
                                data: data.data,
                                engagementTimeline: data.engagementTimeline || []
                              });
                              setEnrichmentResults(newResults);
                            } else {
                              toast.error(data.error || 'Failed to fetch timeline');
                            }
                          } catch (error) {
                            console.error('Failed to fetch timeline:', error);
                            toast.error('Failed to fetch timeline');
                          }
                        }}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="followers" className="mt-0">
                {followersLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <Spinner className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : followersError ? (
                  <Card className="border-red-200 bg-red-50">
                    <CardContent className="py-8 text-center">
                      <Warning weight="fill" className="h-12 w-12 text-red-500 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Unable to Load Followers</h3>
                      <p className="text-muted-foreground">
                        There was an issue fetching your LinkedIn followers. Please try again later.
                      </p>
                    </CardContent>
                  </Card>
                ) : filteredFollowers.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <UserCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Followers Found</h3>
                      <p className="text-muted-foreground">
                        {searchQuery || showICPOnly 
                          ? "Try adjusting your search or filters"
                          : "Your LinkedIn follower data will appear here once synced."}
                      </p>
                    </CardContent>
                  </Card>
                ) : viewMode === "table" ? (
                  <ConnectionsTableView 
                    connections={filteredFollowers as any}
                    onUpdateStage={async (followerId, stage) => {
                      try {
                        await fetch(`/api/linkedin/follower/${followerId}/stage`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ funnelStage: stage }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['cached-followers'] });
                      } catch (error) {
                        console.error('Failed to update stage:', error);
                      }
                    }}
                    onEnrich={async (follower: any) => {
                      try {
                        const response = await fetch('/api/enrichment/enrich', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            userId: DEMO_USER_ID,
                            linkedinAccountId: connectedAccount?.id,
                            publicIdentifier: follower.publicIdentifier,
                            memberUrn: follower.memberUrn,
                            targetName: follower.name || '',
                          }),
                        });
                        const data = await response.json();
                        if (data.success || data.alreadyEnriched) {
                          toast.success(`Profile enriched!${data.remaining !== undefined ? ` (${data.remaining} enrichments remaining)` : ''}`);
                          const newResults = new Map(enrichmentResults);
                          const id = getEnrichmentKey(follower);
                          newResults.set(id, { 
                            memberUrn: id, 
                            status: data.alreadyEnriched ? 'already_enriched' : 'success', 
                            data: data.data,
                            engagementTimeline: data.engagementTimeline || []
                          });
                          setEnrichmentResults(newResults);
                        } else {
                          toast.error(data.error || 'Failed to enrich profile');
                        }
                      } catch (error) {
                        console.error('Failed to enrich profile:', error);
                        toast.error('Failed to enrich profile');
                      }
                    }}
                    onRefreshTimeline={async (follower: any) => {
                      try {
                        toast.info('Fetching engagement timeline...');
                        const response = await fetch('/api/enrichment/enrich', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            userId: DEMO_USER_ID,
                            linkedinAccountId: connectedAccount?.id,
                            publicIdentifier: follower.publicIdentifier,
                            memberUrn: follower.memberUrn,
                            targetName: follower.name || '',
                            force: true,
                          }),
                        });
                        const data = await response.json();
                        if (data.success) {
                          toast.success('Engagement timeline fetched!');
                          const newResults = new Map(enrichmentResults);
                          const id = getEnrichmentKey(follower);
                          newResults.set(id, { 
                            memberUrn: id, 
                            status: 'success', 
                            data: data.data,
                            engagementTimeline: data.engagementTimeline || []
                          });
                          setEnrichmentResults(newResults);
                        } else {
                          toast.error(data.error || 'Failed to fetch timeline');
                        }
                      } catch (error) {
                        console.error('Failed to fetch timeline:', error);
                        toast.error('Failed to fetch timeline');
                      }
                    }}
                    onAnalyzeEngagements={handleAnalyzeEngagements}
                    onInviteToConnect={handleOpenInviteDialog}
                    isLoading={followersLoading}
                    selectionMode={selectionMode}
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    enrichmentResults={enrichmentResults}
                  />
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredFollowers.map((follower, idx) => (
                      <PersonCard 
                        key={getConnectionKey(follower)} 
                        person={follower} 
                        idx={idx} 
                        icpKeywords={icpKeywords}
                        unipileAccountId={connectedAccount?.unipileAccountId}
                        enrichmentResults={enrichmentResults}
                        onRefreshTimeline={async () => {
                          try {
                            toast.info('Fetching engagement timeline...');
                            const response = await fetch('/api/enrichment/enrich', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                userId: DEMO_USER_ID,
                                linkedinAccountId: connectedAccount?.id,
                                publicIdentifier: (follower as any).publicIdentifier,
                                memberUrn: (follower as any).memberUrn,
                                targetName: (follower as any).name || '',
                                force: true,
                              }),
                            });
                            const data = await response.json();
                            if (data.success) {
                              toast.success('Engagement timeline fetched!');
                              const newResults = new Map(enrichmentResults);
                              const id = getEnrichmentKey(follower);
                              newResults.set(id, { 
                                memberUrn: id, 
                                status: 'success', 
                                data: data.data,
                                engagementTimeline: data.engagementTimeline || []
                              });
                              setEnrichmentResults(newResults);
                            } else {
                              toast.error(data.error || 'Failed to fetch timeline');
                            }
                          } catch (error) {
                            console.error('Failed to fetch timeline:', error);
                            toast.error('Failed to fetch timeline');
                          }
                        }}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="invitations" className="mt-0">
                {invitationsLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <Spinner className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : invitationsError ? (
                  <Card className="border-red-200 bg-red-50">
                    <CardContent className="py-8 text-center">
                      <Warning weight="fill" className="h-12 w-12 text-red-500 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Unable to Load Invitations</h3>
                      <p className="text-muted-foreground">
                        There was an issue fetching your pending invitations. Please try again later.
                      </p>
                    </CardContent>
                  </Card>
                ) : invitations.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Pending Invitations</h3>
                      <p className="text-muted-foreground">
                        You don't have any pending connection invitations.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {invitations.map((invitation: any, idx: number) => (
                      <Card 
                        key={invitation.id || idx}
                        className="hover:shadow-md transition-all"
                        data-testid={`card-invitation-${idx}`}
                      >
                        <CardContent className="pt-6">
                          <div className="flex items-start gap-3">
                            {invitation.profile_picture_url ? (
                              <img 
                                src={invitation.profile_picture_url} 
                                alt={`${invitation.first_name} ${invitation.last_name}`}
                                className="w-12 h-12 rounded-full object-cover border"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                                <UserCircle className="h-6 w-6 text-muted-foreground" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-foreground truncate">
                                {invitation.first_name || ''} {invitation.last_name || ''}
                              </h3>
                              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {invitation.headline || 'No headline'}
                              </p>
                              <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                <span>Sent {formatTimeAgo(invitation.sent_at || invitation.created_at)}</span>
                              </div>
                            </div>
                          </div>
                          {invitation.public_identifier && (
                            <a 
                              href={`https://linkedin.com/in/${invitation.public_identifier}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block mt-4"
                            >
                              <Button variant="outline" size="sm" className="w-full gap-2">
                                <LinkedinLogo weight="fill" className="h-4 w-4" />
                                View Profile
                              </Button>
                            </a>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>

      {/* Floating Action Bar for Bulk Enrichment */}
      {selectionMode && selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t shadow-lg z-50 animate-in slide-in-from-bottom duration-300">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{selectedIds.size} profile{selectedIds.size !== 1 ? 's' : ''} selected</p>
                  <p className="text-xs text-muted-foreground">
                    Ready to enrich with detailed information
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedIds(new Set());
                }}
                data-testid="button-clear-selection"
              >
                Clear Selection
              </Button>
              <Button
                onClick={handleBulkEnrich}
                disabled={isEnriching}
                className="gap-2"
                data-testid="button-enrich-selected"
              >
                {isEnriching ? (
                  <>
                    <Spinner className="h-4 w-4 animate-spin" />
                    Enriching...
                  </>
                ) : (
                  <>
                    <Sparkle className="h-4 w-4" />
                    Enrich Selected
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={engagementDialogOpen} onOpenChange={setEngagementDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              Engagement Analysis
              {engagementAnalysis?.profileName && (
                <span className="font-normal text-muted-foreground">
                  - {engagementAnalysis.profileName}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {analyzingEngagement ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Spinner className="h-8 w-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Analyzing engagement patterns...</p>
              <p className="text-xs text-muted-foreground mt-1">This may take a minute</p>
            </div>
          ) : engagementAnalysis ? (
            <div className="space-y-6">
              {engagementAnalysis.cached && (
                <div className="flex items-center justify-between bg-muted/50 rounded-lg p-3">
                  <div className="text-sm text-muted-foreground">
                    Showing cached results from {engagementAnalysis.analyzedAt ? new Date(engagementAnalysis.analyzedAt).toLocaleDateString() : 'previous analysis'}
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => currentAnalysisConnection && handleAnalyzeEngagements(currentAnalysisConnection, true)}
                    className="gap-2"
                  >
                    <ArrowsClockwise className="h-4 w-4" />
                    Refresh
                  </Button>
                </div>
              )}
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-primary">{engagementAnalysis.postsAnalyzed}</div>
                    <div className="text-xs text-muted-foreground">Posts Analyzed</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{engagementAnalysis.totalReactions}</div>
                    <div className="text-xs text-muted-foreground">Total Reactions</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{engagementAnalysis.totalComments}</div>
                    <div className="text-xs text-muted-foreground">Total Comments</div>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <h3 className="font-semibold mb-3">Top Engagers (who they interact with most)</h3>
                {engagementAnalysis.topEngagers?.length > 0 ? (
                  <div className="space-y-2">
                    {engagementAnalysis.topEngagers.map((engager: any, idx: number) => (
                      <div 
                        key={idx} 
                        className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-bold text-primary">{idx + 1}</span>
                          </div>
                          <div>
                            <a 
                              href={engager.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium hover:text-primary hover:underline"
                            >
                              {engager.name}
                            </a>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1 text-blue-600">
                            <ThumbsUp className="h-4 w-4" />
                            <span>{engager.reactions}</span>
                          </div>
                          <div className="flex items-center gap-1 text-green-600">
                            <ChatCircle className="h-4 w-4" />
                            <span>{engager.comments}</span>
                          </div>
                          <Badge variant="secondary">
                            {engager.totalEngagements} total
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No engagement data found</p>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Invite to Connect
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {inviteTarget && (
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                {inviteTarget.profilePictureUrl ? (
                  <img 
                    src={inviteTarget.profilePictureUrl} 
                    alt="" 
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <UserCircle className="w-10 h-10 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">
                    {inviteTarget.firstName} {inviteTarget.lastName || inviteTarget.name}
                  </p>
                  <p className="text-sm text-muted-foreground truncate max-w-[250px]">
                    {inviteTarget.headline}
                  </p>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Add a note (optional)</label>
              <textarea
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                placeholder="Hi! I'd like to connect with you on LinkedIn."
                className="w-full min-h-[100px] p-3 border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                maxLength={300}
              />
              <p className="text-xs text-muted-foreground text-right">
                {inviteMessage.length}/300 characters
              </p>
            </div>
            
            <div className="flex gap-3 justify-end">
              <Button 
                variant="outline" 
                onClick={() => setInviteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSendInvite}
                disabled={sendingInvite}
                className="gap-2"
              >
                {sendingInvite ? (
                  <>
                    <Spinner className="h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Send Invitation
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
