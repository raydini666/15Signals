import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { discoveryApi, api, sidekickApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { 
  RefreshCw, AlertCircle, Sparkles, Plus, 
  TrendingUp, Users, Zap, ChevronLeft, ChevronRight,
  Check, MoreHorizontal, Filter, Bookmark
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CommentDialog } from "@/components/CommentDialog";
import { Card, CardContent } from "@/components/ui/card";

const DEMO_USER_ID = 1;

export interface DiscoveryItem {
  id: string;
  title: string;
  content: string;
  author: string;
  source: string;
  sourceUrl?: string;
  thumbnailUrl?: string;
  publishedAt?: string;
  likes?: number;
  comments?: number;
  channel: 'linkedin' | 'quora' | 'reddit';
  matchedTopics?: string[];
  social_id?: string;
  trendTag?: string;
}

type TabType = 'forYou' | 'explore' | 'readLater';
type ChannelType = 'all' | 'linkedin' | 'quora' | 'reddit';
type SmartFeedType = 'all' | 'highEngagement' | 'influencer' | 'breaking';

function NoAccountState() {
  return (
    <Card className="border-dashed">
      <CardContent className="py-12 text-center">
        <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">LinkedIn Not Connected</h3>
        <p className="text-muted-foreground mb-6">
          Connect your LinkedIn account to discover posts for engagement.
        </p>
        <Button asChild>
          <Link href="/settings">Connect LinkedIn</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="w-32 h-24 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface StoryCardProps {
  item: DiscoveryItem;
  onComment: (item: DiscoveryItem) => void;
  onSave?: (item: DiscoveryItem) => void;
  isSaved?: boolean;
}

function StoryCard({ item, onComment, onSave, isSaved }: StoryCardProps) {
  const engagement = (item.likes || 0) + (item.comments || 0);
  const engagementLabel = engagement >= 1000 
    ? `${(engagement / 1000).toFixed(1)}K engagement`
    : engagement >= 100 
    ? `${engagement}+ engagement`
    : engagement > 0 
    ? `${engagement} engagement`
    : null;

  const timeAgo = item.publishedAt ? formatTimeAgo(item.publishedAt) : '';
  const canComment = item.channel === 'linkedin' && !!item.social_id;

  return (
    <div 
      className="flex gap-4 py-4 group hover:bg-muted/30 rounded-lg px-2 -mx-2 transition-colors"
      data-testid={`story-card-${item.id}`}
    >
      {item.thumbnailUrl ? (
        <div className="w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
          <img 
            src={item.thumbnailUrl} 
            alt="" 
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-32 h-24 flex-shrink-0 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded bg-slate-600/50" />
        </div>
      )}
      
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-base leading-snug mb-1 line-clamp-2">
          {item.title || item.content?.slice(0, 80)}
        </h3>
        
        <div className="flex items-center gap-2 text-sm mb-2">
          {item.trendTag && (
            <>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-500 font-medium">{item.trendTag}</span>
              <span className="text-muted-foreground">•</span>
            </>
          )}
          {engagementLabel && (
            <span className="text-muted-foreground">{engagementLabel}</span>
          )}
        </div>
        
        {item.content && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
            {item.content}
          </p>
        )}
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{item.source}</span>
            {timeAgo && (
              <>
                <span>•</span>
                <span>{timeAgo}</span>
              </>
            )}
          </div>
          
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onSave && (
              <Button 
                variant="ghost" 
                size="sm" 
                className={cn("h-7 w-7 p-0", isSaved && "text-primary")}
                onClick={() => onSave(item)}
                data-testid={`button-save-${item.id}`}
              >
                <Bookmark className={cn("w-3.5 h-3.5", isSaved && "fill-current")} />
              </Button>
            )}
            {canComment && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 px-2 text-xs"
                onClick={() => onComment(item)}
                data-testid={`button-comment-${item.id}`}
              >
                Comment
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return '1d ago';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return `${Math.floor(diffDays / 30)}mo ago`;
}

function getDateGroup(dateStr?: string): 'today' | 'yesterday' | 'earlier' {
  if (!dateStr) return 'earlier';
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  
  if (date >= today) return 'today';
  if (date >= yesterday) return 'yesterday';
  return 'earlier';
}

interface ContentSuggestion {
  pillar: string;
  headline: string;
  angle: string;
}

interface SidebarProps {
  topics: Array<{ id: number; name: string; keywords?: string[]; isActive: boolean }>;
  topicCounts: Record<number, number>;
  selectedTopicId: number | null;
  onTopicSelect: (id: number | null) => void;
  smartFeed: SmartFeedType;
  onSmartFeedChange: (feed: SmartFeedType) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  filterText: string;
  onFilterChange: (text: string) => void;
  suggestedContentTopics?: ContentSuggestion[];
  personaTitle?: string;
}

function DiscoverySidebar({
  topics,
  topicCounts,
  selectedTopicId,
  onTopicSelect,
  smartFeed,
  onSmartFeedChange,
  isCollapsed,
  onToggleCollapse,
  filterText,
  onFilterChange,
  suggestedContentTopics,
  personaTitle,
}: SidebarProps) {
  const smartFeeds = [
    { id: 'highEngagement' as const, label: 'High Engagement', icon: TrendingUp },
    { id: 'influencer' as const, label: 'Influencer Posts', icon: Users },
    { id: 'breaking' as const, label: 'Breaking News', icon: Zap },
  ];

  return (
    <div 
      className={cn(
        "flex-shrink-0 border-r border-border bg-card transition-all duration-300 relative",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <Button
        variant="ghost"
        size="sm"
        className="absolute -right-3 top-4 w-6 h-6 p-0 rounded-full border bg-background shadow-sm z-10"
        onClick={onToggleCollapse}
        data-testid="button-toggle-sidebar"
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
      </Button>

      <div className="p-4 space-y-6">
        {!isCollapsed && (
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Filter feed..."
              value={filterText}
              onChange={(e) => onFilterChange(e.target.value)}
              className="pl-9 h-9 bg-muted/50"
              data-testid="input-filter-feed"
            />
          </div>
        )}

        <div className="space-y-2">
          {!isCollapsed && (
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
              Your Topics
            </h4>
          )}
          <div className="space-y-1">
            {topics.filter(t => t.isActive).map(topic => (
              <button
                key={topic.id}
                onClick={() => onTopicSelect(selectedTopicId === topic.id ? null : topic.id)}
                className={cn(
                  "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors",
                  selectedTopicId === topic.id 
                    ? "bg-primary/10 text-primary" 
                    : "hover:bg-muted text-foreground"
                )}
                data-testid={`topic-filter-${topic.id}`}
              >
                <div className={cn(
                  "w-2 h-2 rounded-full flex-shrink-0",
                  selectedTopicId === topic.id ? "bg-primary" : "bg-emerald-500"
                )} />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left truncate">{topic.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {topicCounts[topic.id] || 0}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
          
          {!isCollapsed && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              asChild
            >
              <Link href="/training">
                <Plus className="w-4 h-4 mr-2" />
                Add Topic
              </Link>
            </Button>
          )}
        </div>

        <div className="space-y-2">
          {!isCollapsed && (
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
              Smart Feeds
            </h4>
          )}
          <div className="space-y-1">
            {smartFeeds.map(feed => (
              <button
                key={feed.id}
                onClick={() => onSmartFeedChange(smartFeed === feed.id ? 'all' : feed.id)}
                className={cn(
                  "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors",
                  smartFeed === feed.id 
                    ? "bg-primary/10 text-primary" 
                    : "hover:bg-muted text-foreground"
                )}
                data-testid={`smart-feed-${feed.id}`}
              >
                <feed.icon className="w-4 h-4 flex-shrink-0" />
                {!isCollapsed && (
                  <span className="flex-1 text-left">{feed.label}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {!isCollapsed && suggestedContentTopics && suggestedContentTopics.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
              Sidekick Suggestions
            </h4>
            {personaTitle && (
              <p className="text-xs text-muted-foreground px-2 italic">
                As "{personaTitle}"
              </p>
            )}
            <div className="space-y-1.5">
              {suggestedContentTopics.slice(0, 4).map((topic, idx) => (
                <div
                  key={idx}
                  className="px-2 py-2 rounded-md bg-emerald-50 border border-emerald-100 space-y-1"
                  data-testid={`sidebar-suggestion-${idx}`}
                >
                  <p className="text-xs font-medium text-emerald-900 line-clamp-2">
                    {topic.headline}
                  </p>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      {topic.pillar}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {suggestedContentTopics.length > 4 && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground hover:text-foreground text-xs"
                asChild
              >
                <Link href="/knowledge-briefing">
                  +{suggestedContentTopics.length - 4} more suggestions
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function normalizeLinkedInPost(post: any): DiscoveryItem {
  // Extract thumbnail from various possible locations
  let thumbnailUrl = post.thumbnail || post.image || post.thumbnailUrl;
  
  // LinkedIn posts often have attachments array with images/videos
  if (!thumbnailUrl && post.attachments?.length > 0) {
    const attachment = post.attachments[0];
    thumbnailUrl = attachment.url || attachment.image_url || attachment.preview_url;
  }
  
  return {
    id: post.id || post.post_id || Math.random().toString(),
    title: post.title || '',
    content: post.text || post.content || '',
    author: post.author?.name || post.author_name || '',
    source: post.author?.name || 'LinkedIn',
    sourceUrl: post.share_url || post.url,
    thumbnailUrl,
    publishedAt: post.date || post.published_at,
    likes: post.reaction_counter || post.likes || 0,
    comments: post.comment_counter || post.comments || 0,
    channel: 'linkedin',
    matchedTopics: post.matchedTopics || [],
    social_id: post.social_id,
  };
}

function normalizeQuoraPost(post: any): DiscoveryItem {
  const textData = post.text || {};
  const title = typeof textData === 'string' ? textData : (textData.title || '');
  const url = typeof textData === 'object' ? textData.url : (post.share_url || post.url);
  
  return {
    id: post.id || Math.random().toString(),
    title: title,
    content: post.answer || post.content || '',
    author: post.author?.name || textData.authorName || '',
    source: 'Quora',
    sourceUrl: url,
    publishedAt: typeof textData === 'object' ? textData.postedTime : post.date,
    likes: post.reaction_counter || 0,
    comments: post.comment_counter || textData.commentCount || 0,
    channel: 'quora',
    matchedTopics: post.matchedTopics || [],
  };
}

function normalizeRedditPost(post: any): DiscoveryItem {
  // Extract thumbnail from Reddit data - it can be in various fields
  let thumbnailUrl = post.thumbnail || post.thumbnailUrl || post.preview_url;
  
  // Reddit thumbnails can be 'self', 'default', 'nsfw' which are not valid URLs
  if (thumbnailUrl && (thumbnailUrl === 'self' || thumbnailUrl === 'default' || thumbnailUrl === 'nsfw' || !thumbnailUrl.startsWith('http'))) {
    thumbnailUrl = undefined;
  }
  
  return {
    id: post.id || Math.random().toString(),
    title: post.text || '',
    content: post.body || '',
    author: post.author?.name || '',
    source: post.subreddit ? `r/${post.subreddit}` : 'Reddit',
    sourceUrl: post.share_url,
    thumbnailUrl,
    publishedAt: post.date,
    likes: post.reaction_counter || 0,
    comments: post.comment_counter || 0,
    channel: 'reddit',
    matchedTopics: post.matchedTopics || [],
  };
}

export default function DiscoveryPage() {
  const [activeTab, setActiveTab] = useState<TabType>('forYou');
  const [activeChannel, setActiveChannel] = useState<ChannelType>('all');
  const [smartFeed, setSmartFeed] = useState<SmartFeedType>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [commentPost, setCommentPost] = useState<any>(null);
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());

  const { data: accounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectedAccount = accounts.find(a => a.status === 'OK');

  const { data: topics = [] } = useQuery({
    queryKey: ['sidekick-topics', DEMO_USER_ID],
    queryFn: () => sidekickApi.topics.list(DEMO_USER_ID),
  });

  const { data: businessProfile } = useQuery({
    queryKey: ['business-profile', DEMO_USER_ID],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/business-profile/${DEMO_USER_ID}`);
        if (!res.ok) return null;
        const data = await res.json();
        return data?.profile || data;
      } catch {
        return null;
      }
    },
  });

  // All social media fetching is MANUAL - users must click refresh to load content
  const {
    data: linkedinData,
    isLoading: loadingLinkedin,
    refetch: refetchLinkedin,
    isRefetching: isRefetchingLinkedin,
  } = useQuery({
    queryKey: ['discover-posts', DEMO_USER_ID],
    queryFn: () => discoveryApi.getTopicPosts(DEMO_USER_ID, 50),
    enabled: false, // Manual mode - don't auto-fetch
    staleTime: 10 * 60 * 1000,
  });

  const {
    data: quoraData,
    refetch: refetchQuora,
    isRefetching: isRefetchingQuora,
  } = useQuery({
    queryKey: ['discover-quora', DEMO_USER_ID],
    queryFn: () => discoveryApi.getQuoraPosts(DEMO_USER_ID, 30),
    enabled: false, // Manual mode - don't auto-fetch
    staleTime: 10 * 60 * 1000,
  });

  const {
    data: redditData,
    refetch: refetchReddit,
    isRefetching: isRefetchingReddit,
  } = useQuery({
    queryKey: ['discover-reddit', DEMO_USER_ID],
    queryFn: () => discoveryApi.getRedditPosts(DEMO_USER_ID, 30),
    enabled: false, // Manual mode - don't auto-fetch
    staleTime: 10 * 60 * 1000,
  });

  const linkedinPosts = useMemo(() => 
    (linkedinData?.items || []).map(normalizeLinkedInPost), 
    [linkedinData]
  );
  
  const quoraPosts = useMemo(() => 
    (quoraData?.items || []).map(normalizeQuoraPost), 
    [quoraData]
  );

  const redditPosts = useMemo(() => 
    (redditData?.items || []).map(normalizeRedditPost), 
    [redditData]
  );

  const allPosts: DiscoveryItem[] = useMemo(() => 
    [...linkedinPosts, ...quoraPosts, ...redditPosts],
    [linkedinPosts, quoraPosts, redditPosts]
  );

  const topicCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    topics.forEach(topic => {
      const keywords = topic.keywords || [];
      counts[topic.id] = allPosts.filter(post => {
        const matchedTopics = post.matchedTopics || [];
        const title = (typeof post.title === 'string' ? post.title : '').toLowerCase();
        const content = (typeof post.content === 'string' ? post.content : '').toLowerCase();
        
        return matchedTopics.some(mt => 
          mt.toLowerCase() === topic.name.toLowerCase() ||
          keywords.some(kw => mt.toLowerCase().includes(kw.toLowerCase()))
        ) ||
        keywords.some(kw => {
          const keyword = kw.toLowerCase();
          return title.includes(keyword) || content.includes(keyword);
        });
      }).length;
    });
    return counts;
  }, [topics, allPosts]);

  const filteredPosts = useMemo(() => {
    let posts = allPosts;

    // Tab-specific filtering
    if (activeTab === 'readLater') {
      // Show only saved posts
      posts = posts.filter(p => savedPostIds.has(p.id));
    } else if (activeTab === 'explore') {
      // Explore: show all posts without topic filtering
      // Skip topic filter for explore tab
    } else {
      // For You: Apply topic filter only when a specific topic is selected
      if (selectedTopicId !== null) {
        const topic = topics.find(t => t.id === selectedTopicId);
        if (topic) {
          const keywords = topic.keywords || [];
          posts = posts.filter(post => {
            const matchedTopics = post.matchedTopics || [];
            const title = (typeof post.title === 'string' ? post.title : '').toLowerCase();
            const content = (typeof post.content === 'string' ? post.content : '').toLowerCase();
            
            return matchedTopics.some(mt => 
              mt.toLowerCase() === topic.name.toLowerCase() ||
              keywords.some(kw => mt.toLowerCase().includes(kw.toLowerCase()))
            ) ||
            keywords.some(kw => {
              const keyword = kw.toLowerCase();
              return title.includes(keyword) || content.includes(keyword);
            });
          });
        }
      }
      // When no topic selected, show all posts (personalized feed based on API results)
    }

    // Channel filter (applies to all tabs)
    if (activeChannel !== 'all') {
      posts = posts.filter(p => p.channel === activeChannel);
    }

    // Smart feed filters
    if (smartFeed === 'highEngagement') {
      posts = posts.filter(p => ((p.likes || 0) + (p.comments || 0)) >= 50);
    } else if (smartFeed === 'influencer') {
      // Influencer posts: high engagement authors (posts with 200+ engagement indicate influential authors)
      posts = posts.filter(p => ((p.likes || 0) + (p.comments || 0)) >= 200);
    } else if (smartFeed === 'breaking') {
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      posts = posts.filter(p => p.publishedAt && new Date(p.publishedAt).getTime() > oneDayAgo);
    }

    // Text filter
    if (filterText) {
      const search = filterText.toLowerCase();
      posts = posts.filter(p => 
        p.title?.toLowerCase().includes(search) || 
        p.content?.toLowerCase().includes(search) ||
        p.author?.toLowerCase().includes(search)
      );
    }

    // Sort by date (newest first)
    return posts.sort((a, b) => {
      const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [allPosts, activeTab, activeChannel, selectedTopicId, topics, smartFeed, filterText, savedPostIds]);

  const groupedPosts = useMemo(() => {
    const groups: { today: DiscoveryItem[]; yesterday: DiscoveryItem[]; earlier: DiscoveryItem[] } = {
      today: [],
      yesterday: [],
      earlier: [],
    };
    
    filteredPosts.forEach(post => {
      const group = getDateGroup(post.publishedAt);
      groups[group].push(post);
    });
    
    return groups;
  }, [filteredPosts]);

  const handleRefresh = () => {
    refetchLinkedin();
    refetchQuora();
    refetchReddit();
  };

  const handleComment = (item: DiscoveryItem) => {
    if (!item.social_id || item.channel !== 'linkedin') return;
    setCommentPost({
      social_id: item.social_id,
      text: item.content,
      author: { name: item.author },
    });
    setCommentDialogOpen(true);
  };

  const handleSave = (item: DiscoveryItem) => {
    setSavedPostIds(prev => {
      const next = new Set(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.add(item.id);
      }
      return next;
    });
  };

  const isLoading = loadingLinkedin && linkedinPosts.length === 0;
  const isRefetching = isRefetchingLinkedin || isRefetchingQuora || isRefetchingReddit;

  if (!connectedAccount && !isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto p-4 md:p-8">
          <NoAccountState />
        </div>
      </Layout>
    );
  }

  const renderStories = (posts: DiscoveryItem[], sectionTitle: string) => {
    if (posts.length === 0) return null;
    
    return (
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {sectionTitle}
        </h3>
        <div className="space-y-1">
          {posts.map(item => (
            <StoryCard
              key={item.id}
              item={item}
              onComment={handleComment}
              onSave={handleSave}
              isSaved={savedPostIds.has(item.id)}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-64px)]">
        <DiscoverySidebar
          topics={topics}
          topicCounts={topicCounts}
          selectedTopicId={selectedTopicId}
          onTopicSelect={setSelectedTopicId}
          smartFeed={smartFeed}
          onSmartFeedChange={setSmartFeed}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          filterText={filterText}
          onFilterChange={setFilterText}
          suggestedContentTopics={Array.isArray(businessProfile?.suggestedContentTopics) ? businessProfile.suggestedContentTopics as ContentSuggestion[] : undefined}
          personaTitle={businessProfile?.personaTitle || undefined}
        />

        <div className="flex-1 overflow-hidden">
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 border-b border-border">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-heading font-bold">Today</h1>
                
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">CHANNELS</span>
                  <div className="flex items-center bg-muted rounded-lg p-1 gap-1">
                    <Button
                      variant={activeChannel === 'all' ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setActiveChannel('all')}
                      data-testid="channel-all"
                    >
                      All
                    </Button>
                    <Button
                      variant={activeChannel === 'linkedin' ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setActiveChannel('linkedin')}
                      data-testid="channel-linkedin"
                    >
                      <svg className="w-3.5 h-3.5 mr-1" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                      LinkedIn
                    </Button>
                    <Button
                      variant={activeChannel === 'quora' ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setActiveChannel('quora')}
                      data-testid="channel-quora"
                    >
                      <svg className="w-3.5 h-3.5 mr-1" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12.033 19.27c-.966-1.628-2.073-3.266-4.092-3.266-.376 0-.756.057-1.124.17l-.548-.973c.864-.748 2.063-1.166 3.477-1.166 2.169 0 3.593 1.085 4.706 2.675.343-1.023.527-2.258.527-3.71 0-4.62-1.814-7.51-5.01-7.51-3.186 0-5.01 2.89-5.01 7.51 0 4.61 1.824 7.5 5.01 7.5.72 0 1.387-.09 2.003-.27l.06.04zm-2.04 1.82C4.72 21.09 0 17.01 0 10.5 0 4.1 4.72 0 9.99 0s9.99 4.1 9.99 10.5c0 3.03-.947 5.64-2.528 7.57.754 1.053 1.537 1.72 2.537 1.72.613 0 .97-.2 1.32-.57l.848.55c-.46.87-1.61 2.23-3.77 2.23-2.16 0-3.61-1.16-4.87-2.91-.53.08-1.07.13-1.62.13-.59 0-1.14-.06-1.67-.14l-.23-.01z" />
                      </svg>
                      Quora
                    </Button>
                    <Button
                      variant={activeChannel === 'reddit' ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setActiveChannel('reddit')}
                      data-testid="channel-reddit"
                    >
                      <svg className="w-3.5 h-3.5 mr-1" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
                      </svg>
                      Reddit
                    </Button>
                  </div>
                  
                  <div className="flex items-center gap-1 border-l pl-3">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0"
                      data-testid="button-mark-read"
                    >
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0"
                      onClick={handleRefresh}
                      disabled={isRefetching}
                      data-testid="button-refresh"
                    >
                      <RefreshCw className={cn("w-4 h-4", isRefetching && "animate-spin")} />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0"
                      data-testid="button-more"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-6">
                {(['forYou', 'explore', 'readLater'] as TabType[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "text-sm font-medium pb-2 border-b-2 transition-colors",
                      activeTab === tab 
                        ? "border-foreground text-foreground" 
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                    data-testid={`tab-${tab}`}
                  >
                    {tab === 'forYou' ? 'For You' : tab === 'explore' ? 'Explore' : 'Read Later'}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <ScrollArea className="flex-1 px-6 py-4">
              {isLoading ? (
                <LoadingState />
              ) : filteredPosts.length === 0 ? (
                <div className="text-center py-12">
                  <Sparkles className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Stories Found</h3>
                  <p className="text-muted-foreground">
                    {selectedTopicId 
                      ? "No posts match this topic. Try selecting a different filter."
                      : "No posts available. Try refreshing or adjusting your filters."}
                  </p>
                </div>
              ) : (
                <div className="space-y-8 pb-8">
                  {renderStories(groupedPosts.today, 'Top Stories')}
                  {renderStories(groupedPosts.yesterday, 'Yesterday')}
                  {renderStories(groupedPosts.earlier, 'Earlier')}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </div>

      <CommentDialog
        isOpen={commentDialogOpen}
        onClose={() => setCommentDialogOpen(false)}
        post={commentPost}
        userId={DEMO_USER_ID}
        unipileAccountId={connectedAccount?.unipileAccountId || ''}
      />
    </Layout>
  );
}
