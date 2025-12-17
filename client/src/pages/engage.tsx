import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { discoveryApi, DiscoveredPost, QuoraPost, RedditPost, api, ContentKit } from "@/lib/api";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Filter, MessageSquare, ThumbsUp, ExternalLink, MessageCircle, RefreshCw, Sparkles, AlertCircle, Target, Eye, X, Wand2, Copy, Check, Lightbulb, Hash, Clock, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

const DEMO_USER_ID = 1;

function formatTimeAgo(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffDays > 0) return `${diffDays}d ago`;
  if (diffHours > 0) return `${diffHours}h ago`;
  if (diffMins > 0) return `${diffMins}m ago`;
  return 'Just now';
}

interface ContentKitModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentKit: ContentKit | null;
  isLoading: boolean;
  postText?: string;
}

function ContentKitModal({ isOpen, onClose, contentKit, isLoading, postText }: ContentKitModalProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            Content Kit
          </DialogTitle>
          <DialogDescription>
            AI-generated content ideas based on this topic
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[65vh] pr-4">
          {isLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : contentKit ? (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {contentKit.estimatedReadTime} min read
                </span>
                <Badge variant="outline">{contentKit.suggestedFormat}</Badge>
                <Badge variant={contentKit.difficulty === 'easy' ? 'secondary' : contentKit.difficulty === 'medium' ? 'outline' : 'destructive'}>
                  {contentKit.difficulty}
                </Badge>
              </div>

              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-yellow-500" />
                  Headlines / Hooks
                </h4>
                <div className="space-y-2">
                  {contentKit.headlines.map((headline, i) => (
                    <div key={i} className="group flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
                      <span className="flex-1 text-sm">{headline}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100"
                        onClick={() => copyToClipboard(headline, i)}
                        data-testid={`button-copy-headline-${i}`}
                      >
                        {copiedIndex === i ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-500" />
                  Key Talking Points
                </h4>
                <ul className="space-y-2">
                  {contentKit.talkingPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-primary font-bold mt-0.5">•</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-500" />
                  Contrarian Take
                </h4>
                <div className="group flex items-start gap-2 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <span className="flex-1 text-sm italic">{contentKit.contrarianTake}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 group-hover:opacity-100"
                    onClick={() => copyToClipboard(contentKit.contrarianTake, 100)}
                    data-testid="button-copy-contrarian"
                  >
                    {copiedIndex === 100 ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Call to Action</h4>
                <div className="group flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
                  <span className="flex-1 text-sm">{contentKit.callToAction}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 group-hover:opacity-100"
                    onClick={() => copyToClipboard(contentKit.callToAction, 101)}
                    data-testid="button-copy-cta"
                  >
                    {copiedIndex === 101 ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Hash className="h-4 w-4 text-primary" />
                  Hashtags
                </h4>
                <div className="flex flex-wrap gap-2">
                  {contentKit.hashtags.map((tag, i) => (
                    <Badge 
                      key={i} 
                      variant="secondary" 
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                      onClick={() => copyToClipboard(tag.startsWith('#') ? tag : `#${tag}`, 200 + i)}
                    >
                      {tag.startsWith('#') ? tag : `#${tag}`}
                      {copiedIndex === 200 + i && <Check className="h-3 w-3 ml-1" />}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <AlertCircle className="h-8 w-8 mx-auto mb-2" />
              <p>No content kit generated</p>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function PostCard({ post, onGenerateKit }: { post: DiscoveredPost; onGenerateKit?: (post: DiscoveredPost) => void }) {
  const authorName = post.author?.name || 'Unknown';
  const headline = post.author?.headline || '';
  const text = post.text || '';
  const truncatedText = text.length > 300 ? text.substring(0, 300) + '...' : text;
  
  return (
    <Card 
      className="hover:shadow-lg transition-all duration-300 border-t-4 border-t-transparent hover:border-t-primary cursor-pointer group flex flex-col h-full"
      data-testid={`card-post-${post.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200 font-semibold">
            LinkedIn
          </Badge>
          <span className="text-xs text-muted-foreground">{formatTimeAgo(post.parsed_datetime || post.date)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium text-foreground">{authorName}</span>
          {headline && (
            <>
              <span className="text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground truncate max-w-48">{headline}</span>
            </>
          )}
        </div>
        {post.matchedTopics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {post.matchedTopics.map((topic, i) => (
              <Badge key={i} variant="secondary" className="text-xs bg-primary/10 text-primary">
                <Target className="w-3 h-3 mr-1" />
                {topic}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="pb-4 flex-1">
        <p className="text-sm leading-relaxed text-muted-foreground line-clamp-5">
          {truncatedText}
        </p>
        {post.matchedKeywords.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {post.matchedKeywords.slice(0, 5).map((kw, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {kw}
              </Badge>
            ))}
            {post.matchedKeywords.length > 5 && (
              <Badge variant="outline" className="text-xs">
                +{post.matchedKeywords.length - 5} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="bg-muted/30 py-3 flex justify-between items-center border-t mt-auto">
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <ThumbsUp className="w-3 h-3" />
            {post.reaction_counter || 0}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> 
            {post.comment_counter || 0}
          </span>
          <span className="flex items-center gap-1 text-primary font-medium">
            <Sparkles className="w-3 h-3" />
            {post.relevanceScore}
          </span>
        </div>
        
        <div className="flex gap-2">
          {post.share_url && (
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 px-2"
              asChild
              data-testid={`button-view-post-${post.id}`}
            >
              <a href={post.share_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          )}
          <Button 
            size="sm" 
            variant="ghost" 
            className="hover:text-primary hover:bg-primary/10 h-8 px-2"
            data-testid={`button-draft-reply-${post.id}`}
          >
            Draft Reply
            <MessageCircle className="ml-2 h-3 w-3" />
          </Button>
          {onGenerateKit && (
            <Button 
              size="sm" 
              variant="default" 
              className="h-8 px-3 gap-1"
              onClick={() => onGenerateKit(post)}
              data-testid={`button-content-kit-${post.id}`}
            >
              <Wand2 className="h-3 w-3" />
              Content Kit
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

function QuoraPostCard({ post, onGenerateKit }: { post: QuoraPost; onGenerateKit?: (post: QuoraPost) => void }) {
  const authorName = post.author?.name || 'Quora User';
  const text = post.text || '';
  const answer = post.answer || '';
  const truncatedText = text.length > 200 ? text.substring(0, 200) + '...' : text;
  const truncatedAnswer = answer.length > 150 ? answer.substring(0, 150) + '...' : answer;
  
  return (
    <Card 
      className="hover:shadow-lg transition-all duration-300 border-t-4 border-t-transparent hover:border-t-orange-500 cursor-pointer group flex flex-col h-full"
      data-testid={`card-quora-${post.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="outline" className="bg-orange-100 text-orange-700 border-orange-200 font-semibold">
            Quora
          </Badge>
          <span className="text-xs text-muted-foreground">{formatTimeAgo(post.date)}</span>
        </div>
        {post.matchedTopics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {post.matchedTopics.map((topic, i) => (
              <Badge key={i} variant="secondary" className="text-xs bg-orange-500/10 text-orange-700">
                <Target className="w-3 h-3 mr-1" />
                {topic}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="pb-4 flex-1">
        <p className="text-sm font-medium leading-relaxed text-foreground mb-3">
          {truncatedText}
        </p>
        {truncatedAnswer && (
          <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{authorName}:</span> {truncatedAnswer}
          </div>
        )}
        {post.matchedKeywords.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {post.matchedKeywords.slice(0, 4).map((kw, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {kw}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="bg-muted/30 py-3 flex justify-between items-center border-t mt-auto">
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <ThumbsUp className="w-3 h-3" />
            {post.reaction_counter || 0}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> 
            {post.comment_counter || 0} answers
          </span>
          {post.view_count && post.view_count > 0 && (
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" /> 
              {post.view_count}
            </span>
          )}
          <span className="flex items-center gap-1 text-orange-600 font-medium">
            <Sparkles className="w-3 h-3" />
            {post.relevanceScore}
          </span>
        </div>
        
        <div className="flex gap-2">
          {post.share_url && (
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 px-2"
              asChild
              data-testid={`button-view-quora-${post.id}`}
            >
              <a href={post.share_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          )}
          <Button 
            size="sm" 
            variant="ghost" 
            className="hover:text-orange-600 hover:bg-orange-50 h-8 px-2"
            data-testid={`button-answer-quora-${post.id}`}
          >
            Answer
            <MessageCircle className="ml-2 h-3 w-3" />
          </Button>
          {onGenerateKit && (
            <Button 
              size="sm" 
              variant="default" 
              className="h-8 px-3 gap-1 bg-orange-600 hover:bg-orange-700"
              onClick={() => onGenerateKit(post)}
              data-testid={`button-content-kit-quora-${post.id}`}
            >
              <Wand2 className="h-3 w-3" />
              Content Kit
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

function RedditPostCard({ post, onGenerateKit }: { post: RedditPost; onGenerateKit?: (post: RedditPost) => void }) {
  const title = post.title || '';
  const body = post.selftext || '';
  const truncatedTitle = title.length > 150 ? title.substring(0, 150) + '...' : title;
  const truncatedBody = body.length > 200 ? body.substring(0, 200) + '...' : body;
  
  return (
    <Card 
      className="hover:shadow-lg transition-all duration-300 border-t-4 border-t-transparent hover:border-t-red-500 cursor-pointer group flex flex-col h-full"
      data-testid={`card-reddit-${post.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200 font-semibold">
            r/{post.subreddit || 'reddit'}
          </Badge>
          <span className="text-xs text-muted-foreground">{formatTimeAgo(post.created_utc)}</span>
        </div>
        {post.matchedTopics && post.matchedTopics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {post.matchedTopics.map((topic, i) => (
              <Badge key={i} variant="secondary" className="text-xs bg-red-500/10 text-red-700">
                <Target className="w-3 h-3 mr-1" />
                {topic}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="pb-4 flex-1">
        <p className="text-sm font-medium leading-relaxed text-foreground mb-2">
          {truncatedTitle}
        </p>
        {truncatedBody && (
          <p className="text-xs text-muted-foreground">
            {truncatedBody}
          </p>
        )}
        {post.matchedKeywords && post.matchedKeywords.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {post.matchedKeywords.slice(0, 4).map((kw, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {kw}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="bg-muted/30 py-3 flex justify-between items-center border-t mt-auto">
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <ThumbsUp className="w-3 h-3" />
            {post.score || 0}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> 
            {post.num_comments || 0}
          </span>
          <span className="flex items-center gap-1 text-red-600 font-medium">
            <Sparkles className="w-3 h-3" />
            {post.relevanceScore || 0}
          </span>
        </div>
        
        <div className="flex gap-2">
          {post.url && (
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 px-2"
              asChild
              data-testid={`button-view-reddit-${post.id}`}
            >
              <a href={post.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          )}
          <Button 
            size="sm" 
            variant="ghost" 
            className="hover:text-red-600 hover:bg-red-50 h-8 px-2"
            data-testid={`button-comment-reddit-${post.id}`}
          >
            Comment
            <MessageCircle className="ml-2 h-3 w-3" />
          </Button>
          {onGenerateKit && (
            <Button 
              size="sm" 
              variant="default" 
              className="h-8 px-3 gap-1 bg-red-600 hover:bg-red-700"
              onClick={() => onGenerateKit(post)}
              data-testid={`button-content-kit-reddit-${post.id}`}
            >
              <Wand2 className="h-3 w-3" />
              Content Kit
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

function EmptyTopicsState() {
  return (
    <Card className="border-dashed">
      <CardContent className="py-12 text-center">
        <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No Topics Configured</h3>
        <p className="text-muted-foreground mb-6">
          Set up your topics in the Training section to discover relevant posts for engagement.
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
          <Link href="/settings">
            Connect LinkedIn
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function LoadingState() {
  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="flex flex-col h-full">
          <CardHeader className="pb-3">
            <div className="flex justify-between">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-4 w-40 mt-2" />
          </CardHeader>
          <CardContent className="pb-4 flex-1">
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
          <CardFooter className="bg-muted/30 py-3 border-t">
            <Skeleton className="h-4 w-24" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

export default function EngagePage() {
  const [activeTab, setActiveTab] = useState("topics");
  const [topicSearch, setTopicSearch] = useState("");
  const [submittedTopic, setSubmittedTopic] = useState("");
  const [contentKitOpen, setContentKitOpen] = useState(false);
  const [currentContentKit, setCurrentContentKit] = useState<ContentKit | null>(null);
  const [selectedPostText, setSelectedPostText] = useState("");

  const contentKitMutation = useMutation({
    mutationFn: (params: { postText: string; platform: string; authorName?: string; topicContext?: string }) =>
      discoveryApi.generateContentKit({
        userId: DEMO_USER_ID,
        postText: params.postText,
        platform: params.platform,
        authorName: params.authorName,
        topicContext: params.topicContext,
      }),
    onSuccess: (data) => {
      setCurrentContentKit(data);
    },
  });

  const handleGenerateContentKit = (post: DiscoveredPost | QuoraPost | RedditPost, platform: string) => {
    let postText = '';
    let authorName = '';
    
    if ('title' in post && platform === 'reddit') {
      const redditPost = post as RedditPost;
      postText = `${redditPost.title}\n\n${redditPost.selftext || ''}`;
      authorName = redditPost.author || '';
    } else if ('answer' in post && platform === 'quora') {
      const quoraPost = post as QuoraPost;
      postText = `${quoraPost.text || ''}\n\n${quoraPost.answer || ''}`;
      authorName = quoraPost.author?.name || '';
    } else {
      const linkedinPost = post as DiscoveredPost;
      postText = linkedinPost.text || '';
      authorName = linkedinPost.author?.name || '';
    }
    
    setSelectedPostText(postText);
    setCurrentContentKit(null);
    setContentKitOpen(true);
    contentKitMutation.mutate({
      postText,
      platform,
      authorName,
      topicContext: (post as any).matchedTopics?.join(', '),
    });
  };

  const { data: accounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });
  
  const connectedAccount = accounts.find(a => a.status === 'OK');

  const { 
    data: discoveryData, 
    isLoading: loadingDiscovery, 
    refetch: refetchDiscovery,
    isRefetching 
  } = useQuery({
    queryKey: ['discover-posts', DEMO_USER_ID],
    queryFn: () => discoveryApi.getTopicPosts(DEMO_USER_ID, 50),
    enabled: !!connectedAccount,
    staleTime: 5 * 60 * 1000,
  });

  const { 
    data: feedData, 
    isLoading: loadingFeed,
    refetch: refetchFeed,
  } = useQuery({
    queryKey: ['discover-feed', DEMO_USER_ID],
    queryFn: () => discoveryApi.getFeed(DEMO_USER_ID, 30),
    enabled: !!connectedAccount && activeTab === 'feed',
    staleTime: 5 * 60 * 1000,
  });

  // Quora search - uses submitted topic if available
  const { 
    data: quoraData, 
    isLoading: loadingQuora,
    refetch: refetchQuora,
    isRefetching: isRefetchingQuora,
  } = useQuery({
    queryKey: ['discover-quora', DEMO_USER_ID, submittedTopic],
    queryFn: () => discoveryApi.getQuoraPosts(DEMO_USER_ID, 20, submittedTopic || undefined),
    enabled: activeTab === 'quora',
    staleTime: 10 * 60 * 1000,
  });

  // Reddit search - uses submitted topic if available
  const { 
    data: redditData, 
    isLoading: loadingReddit,
    refetch: refetchReddit,
    isRefetching: isRefetchingReddit,
  } = useQuery({
    queryKey: ['discover-reddit', DEMO_USER_ID, submittedTopic],
    queryFn: () => discoveryApi.getRedditPosts(DEMO_USER_ID, 20, submittedTopic || undefined),
    enabled: activeTab === 'reddit',
    staleTime: 10 * 60 * 1000,
  });

  // LinkedIn topic search
  const { 
    data: topicSearchData, 
    isLoading: loadingTopicSearch,
    isFetching: isFetchingTopicSearch,
  } = useQuery({
    queryKey: ['discover-search', DEMO_USER_ID, submittedTopic],
    queryFn: () => discoveryApi.searchByTopic(DEMO_USER_ID, submittedTopic, 50),
    enabled: !!connectedAccount && !!submittedTopic && activeTab === 'topics',
    staleTime: 5 * 60 * 1000,
  });

  // If user has searched for a topic, show those results; otherwise show Sidekick topic posts
  const topicPosts = submittedTopic 
    ? (topicSearchData?.items || []) 
    : (discoveryData?.items || []);
  const feedPosts = feedData?.items || [];
  const quoraPosts = quoraData?.items || [];
  const redditPosts = redditData?.items || [];
  const topics = discoveryData?.topics || [];
  const hasNoTopics = !submittedTopic && discoveryData?.message?.includes('No active topics');
  const hasNoQuoraTopics = !submittedTopic && quoraData?.message?.includes('No active topics');
  const hasNoRedditTopics = !submittedTopic && redditData?.message?.includes('No active topics');
  const isSearching = loadingTopicSearch || isFetchingTopicSearch;

  const handleRefresh = () => {
    if (activeTab === 'topics') {
      refetchDiscovery();
    } else if (activeTab === 'quora') {
      refetchQuora();
    } else if (activeTab === 'reddit') {
      refetchReddit();
    } else {
      refetchFeed();
    }
  };

  if (!connectedAccount && !loadingDiscovery) {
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
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary">Discover & Engage</h1>
            <p className="text-muted-foreground">
              Find posts matching your topics and build authority through strategic engagement.
            </p>
          </div>
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              setSubmittedTopic(topicSearch.trim());
            }}
            className="flex gap-2 items-center"
          >
            <div className="relative">
              <Target className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Enter topic to find posts..."
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                className="pl-9 pr-8 w-72"
                data-testid="input-topic-search"
              />
              {topicSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setTopicSearch("");
                    setSubmittedTopic("");
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  data-testid="button-clear-topic"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button 
              type="submit"
              size="sm"
              disabled={!topicSearch.trim() || isSearching}
              data-testid="button-find-posts"
            >
              {isSearching ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Find Posts
            </Button>
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={handleRefresh}
              disabled={isRefetching}
              data-testid="button-refresh-posts"
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", isRefetching && "animate-spin")} />
              Refresh
            </Button>
          </form>
        </div>

        {topics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-muted-foreground">Active topics:</span>
            {topics.map(topic => (
              <Badge key={topic.id} variant="secondary" className="text-xs">
                {topic.name} ({topic.keywords.length} keywords)
              </Badge>
            ))}
          </div>
        )}

        {submittedTopic && (
          <div className="text-sm text-muted-foreground bg-primary/10 px-3 py-2 rounded-md flex items-center justify-between">
            <span>
              Showing posts for topic: "<span className="font-medium text-primary">{submittedTopic}</span>"
              {topicSearchData && ` (${topicPosts.length} of ${topicSearchData.totalFeedPosts || 0} feed posts)`}
            </span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => { setTopicSearch(""); setSubmittedTopic(""); }}
            >
              <X className="h-4 w-4 mr-1" /> Clear
            </Button>
          </div>
        )}

        <Tabs defaultValue="topics" onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="topics" data-testid="tab-topics">
              <Target className="w-4 h-4 mr-2" />
              LinkedIn ({topicPosts.length})
            </TabsTrigger>
            <TabsTrigger value="quora" data-testid="tab-quora" className="text-orange-600">
              <MessageSquare className="w-4 h-4 mr-2" />
              Quora ({quoraPosts.length})
            </TabsTrigger>
            <TabsTrigger value="reddit" data-testid="tab-reddit" className="text-red-500">
              <MessageCircle className="w-4 h-4 mr-2" />
              Reddit ({redditPosts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="topics" className="space-y-6">
            {(loadingDiscovery || isSearching) ? (
              <LoadingState />
            ) : !submittedTopic && hasNoTopics ? (
              <EmptyTopicsState />
            ) : topicPosts.length === 0 && submittedTopic ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Posts Found for "{submittedTopic}"</h3>
                  <p className="text-muted-foreground mb-4">
                    We scanned {topicSearchData?.totalFeedPosts || 0} posts but didn't find matches for this topic.
                  </p>
                  <Button variant="outline" onClick={() => { setTopicSearch(""); setSubmittedTopic(""); }}>
                    Clear Topic
                  </Button>
                </CardContent>
              </Card>
            ) : topicPosts.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Matching Posts Found</h3>
                  <p className="text-muted-foreground mb-4">
                    We scanned {discoveryData?.totalFeedPosts || 0} posts but didn't find matches for your topics.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Try adding more keywords to your topics or check back later.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="text-sm text-muted-foreground">
                  Found {topicPosts.length} posts matching your topics out of {discoveryData?.totalFeedPosts || 0} feed posts
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {topicPosts.map((post) => (
                    <PostCard key={post.id} post={post} onGenerateKit={(p) => handleGenerateContentKit(p, 'linkedin')} />
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="quora" className="space-y-6">
            {loadingQuora || isRefetchingQuora ? (
              <LoadingState />
            ) : hasNoQuoraTopics ? (
              <EmptyTopicsState />
            ) : quoraPosts.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Quora Questions Found</h3>
                  <p className="text-muted-foreground mb-4">
                    We searched Quora but didn't find questions matching your topics.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Try adding more keywords to your topics or check back later.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="text-sm text-muted-foreground">
                  Found {quoraPosts.length} Quora questions matching your topics
                  {quoraData?.searchQuery && (
                    <span className="ml-2 text-xs">
                      (searched: "{quoraData.searchQuery}")
                    </span>
                  )}
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {quoraPosts.map((post) => (
                    <QuoraPostCard key={post.id} post={post} onGenerateKit={(p) => handleGenerateContentKit(p, 'quora')} />
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="reddit" className="space-y-6">
            {loadingReddit || isRefetchingReddit ? (
              <LoadingState />
            ) : hasNoRedditTopics ? (
              <EmptyTopicsState />
            ) : redditPosts.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Reddit Posts Found</h3>
                  <p className="text-muted-foreground mb-4">
                    {submittedTopic 
                      ? `We searched Reddit but didn't find posts matching "${submittedTopic}".`
                      : "Enter a topic above to search Reddit for relevant posts."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="text-sm text-muted-foreground">
                  Found {redditPosts.length} Reddit posts matching your topic
                  {redditData?.searchQuery && (
                    <span className="ml-2 text-xs">
                      (searched: "{redditData.searchQuery}")
                    </span>
                  )}
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {redditPosts.map((post) => (
                    <RedditPostCard key={post.id} post={post} onGenerateKit={(p) => handleGenerateContentKit(p, 'reddit')} />
                  ))}
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
      
      <ContentKitModal 
        isOpen={contentKitOpen}
        onClose={() => setContentKitOpen(false)}
        contentKit={currentContentKit}
        isLoading={contentKitMutation.isPending}
        postText={selectedPostText}
      />
    </Layout>
  );
}
