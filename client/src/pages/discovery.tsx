import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { discoveryApi, api, sidekickApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, AlertCircle, Target, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { ScrollArea } from "@/components/ui/scroll-area";
import ChannelNav, { ChannelType } from "@/components/ChannelNav";
import DiscoveryCard, { DiscoveryItem } from "@/components/DiscoveryCard";
import TopicSection from "@/components/TopicSection";
import { CommentDialog } from "@/components/CommentDialog";
import { Card, CardContent } from "@/components/ui/card";

const DEMO_USER_ID = 1;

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

function NoTopicsState() {
  return (
    <Card className="border-dashed">
      <CardContent className="py-12 text-center">
        <Target className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No Topics Defined</h3>
        <p className="text-muted-foreground mb-6">
          Define your topics of interest in Training to discover relevant content.
        </p>
        <Button asChild>
          <Link href="/training">
            <Target className="w-4 h-4 mr-2" />
            Configure Topics
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-4 py-4 border-b border-border/50">
          <Skeleton className="w-28 h-20 rounded-md flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function normalizeLinkedInPost(post: any): DiscoveryItem {
  return {
    id: post.id || post.post_id || Math.random().toString(),
    title: post.title || '',
    content: post.text || post.content || '',
    author: post.author?.name || post.author_name || '',
    source: 'LinkedIn',
    sourceUrl: post.share_url || post.url,
    thumbnailUrl: post.thumbnail || post.image,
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
  return {
    id: post.id || Math.random().toString(),
    title: post.text || '',
    content: post.body || '',
    author: post.author?.name || '',
    source: post.subreddit ? `r/${post.subreddit}` : 'Reddit',
    sourceUrl: post.share_url,
    publishedAt: post.date,
    likes: post.reaction_counter || 0,
    comments: post.comment_counter || 0,
    channel: 'reddit',
    matchedTopics: post.matchedTopics || [],
  };
}

export default function DiscoveryPage() {
  const [activeTab, setActiveTab] = useState<'me' | 'explore'>('me');
  const [activeChannel, setActiveChannel] = useState<ChannelType>('all');
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [commentPost, setCommentPost] = useState<any>(null);

  const { data: accounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectedAccount = accounts.find(a => a.status === 'OK');

  const { data: topics = [] } = useQuery({
    queryKey: ['sidekick-topics', DEMO_USER_ID],
    queryFn: () => sidekickApi.topics.list(DEMO_USER_ID),
  });

  const activeTopics = topics.filter(t => t.isActive);

  const {
    data: linkedinData,
    isLoading: loadingLinkedin,
    refetch: refetchLinkedin,
    isRefetching: isRefetchingLinkedin,
  } = useQuery({
    queryKey: ['discover-posts', DEMO_USER_ID],
    queryFn: () => discoveryApi.getTopicPosts(DEMO_USER_ID, 50),
    enabled: !!connectedAccount,
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: quoraData,
    isLoading: loadingQuora,
    refetch: refetchQuora,
    isRefetching: isRefetchingQuora,
  } = useQuery({
    queryKey: ['discover-quora', DEMO_USER_ID],
    queryFn: () => discoveryApi.getQuoraPosts(DEMO_USER_ID, 30),
    enabled: activeChannel === 'all' || activeChannel === 'quora',
    staleTime: 10 * 60 * 1000,
  });

  const {
    data: redditData,
    isLoading: loadingReddit,
    refetch: refetchReddit,
    isRefetching: isRefetchingReddit,
  } = useQuery({
    queryKey: ['discover-reddit', DEMO_USER_ID],
    queryFn: () => discoveryApi.getRedditPosts(DEMO_USER_ID, 30),
    enabled: activeChannel === 'all' || activeChannel === 'reddit',
    staleTime: 10 * 60 * 1000,
  });

  const linkedinPosts = (linkedinData?.items || []).map(normalizeLinkedInPost);
  const quoraPosts = (quoraData?.items || []).map(normalizeQuoraPost);
  const redditPosts = (redditData?.items || []).map(normalizeRedditPost);

  const allPosts: DiscoveryItem[] = [...linkedinPosts, ...quoraPosts, ...redditPosts];

  const filteredPosts = activeChannel === 'all' 
    ? allPosts 
    : allPosts.filter(p => p.channel === activeChannel);

  const postsByTopic = activeTopics.map(topic => {
    const keywords = topic.keywords || [];
    return {
      topic,
      posts: filteredPosts.filter(post => {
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
      }),
    };
  }).filter(group => group.posts.length > 0);

  const handleRefresh = () => {
    refetchLinkedin();
    if (activeChannel === 'all' || activeChannel === 'quora') refetchQuora();
    if (activeChannel === 'all' || activeChannel === 'reddit') refetchReddit();
  };

  const handleComment = (item: DiscoveryItem) => {
    if (!item.social_id || item.channel !== 'linkedin') {
      return;
    }
    setCommentPost({
      social_id: item.social_id,
      text: item.content,
      author: { name: item.author },
    });
    setCommentDialogOpen(true);
  };

  const canComment = (item: DiscoveryItem) => item.channel === 'linkedin' && !!item.social_id;

  const isLoading = loadingLinkedin && linkedinPosts.length === 0;
  const isRefetching = isRefetchingLinkedin || isRefetchingQuora || isRefetchingReddit;
  const hasAnyPosts = allPosts.length > 0;

  if (!connectedAccount && !isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto p-4 md:p-8">
          <NoAccountState />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-heading font-bold">Today</h1>
          <p className="text-muted-foreground">
            The insights you need to keep ahead
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'me' | 'explore')}>
          <div className="flex items-center justify-between">
            <TabsList className="bg-transparent p-0 h-auto">
              <TabsTrigger 
                value="me" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-foreground text-muted-foreground px-0 mr-6"
                data-testid="tab-me"
              >
                Me
              </TabsTrigger>
              <TabsTrigger 
                value="explore"
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-foreground text-muted-foreground px-0"
                data-testid="tab-explore"
              >
                Explore
              </TabsTrigger>
            </TabsList>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefetching}
              data-testid="button-refresh"
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", isRefetching && "animate-spin")} />
              Refresh
            </Button>
          </div>

          <div className="mt-6">
            <ChannelNav 
              activeChannel={activeChannel} 
              onChannelChange={setActiveChannel}
            />
          </div>

          <TabsContent value="me" className="mt-6 space-y-8">
            {isLoading ? (
              <LoadingState />
            ) : activeTopics.length === 0 ? (
              <NoTopicsState />
            ) : postsByTopic.length === 0 ? (
              <div className="text-center py-12">
                <Sparkles className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Matches Found</h3>
                <p className="text-muted-foreground">
                  No posts match your topics yet. Try refreshing or adding more keywords.
                </p>
              </div>
            ) : (
              postsByTopic.map(({ topic, posts }) => (
                <TopicSection
                  key={topic.id}
                  name={topic.name}
                  keywords={topic.keywords}
                  items={posts}
                  onComment={handleComment}
                  maxItems={5}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="explore" className="mt-6">
            {isLoading ? (
              <LoadingState />
            ) : filteredPosts.length === 0 ? (
              <div className="text-center py-12">
                <Sparkles className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Content Found</h3>
                <p className="text-muted-foreground">
                  No posts available for this channel. Try selecting a different source.
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[calc(100vh-350px)]">
                <div className="space-y-0">
                  {filteredPosts.map(item => (
                    <DiscoveryCard
                      key={item.id}
                      item={item}
                      onComment={handleComment}
                    />
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
        </Tabs>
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
