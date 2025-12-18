import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { api, LinkedInPost, linkPreviewApi, LinkPreviewData } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  LinkedinLogo,
  Spinner,
  Warning,
  ThumbsUp,
  ChatCircle,
  ShareNetwork,
  ArrowSquareOut,
  ChartLineUp,
  Eye,
  CaretDown,
  CaretUp,
  UserCircle,
  LinkSimple
} from "@phosphor-icons/react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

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
  const likes = post.reaction_counter || 0;
  const comments = post.comment_counter || 0;
  const shares = post.repost_counter || 0;
  return likes + comments * 2 + shares * 3;
}

function extractUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
  const matches = text.match(urlRegex) || [];
  return Array.from(new Set(matches));
}

interface LinkPreviewProps {
  url: string;
}

function LinkPreview({ url }: LinkPreviewProps) {
  const { data: preview, isLoading, error } = useQuery({
    queryKey: ['link-preview', url],
    queryFn: () => linkPreviewApi.get(url),
    staleTime: 1000 * 60 * 60,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="border rounded-lg p-4 bg-muted/30 animate-pulse flex gap-4 mt-3">
        <div className="w-24 h-24 bg-muted rounded shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-3 bg-muted rounded w-1/2" />
          <div className="h-3 bg-muted rounded w-1/4" />
        </div>
      </div>
    );
  }

  if (error || !preview) {
    return null;
  }

  return (
    <a 
      href={preview.url} 
      target="_blank" 
      rel="noopener noreferrer"
      className="block border rounded-lg overflow-hidden hover:shadow-md transition-shadow mt-3 bg-card"
      data-testid="link-preview"
    >
      <div className="flex">
        {preview.image ? (
          <div className="w-28 h-28 shrink-0 bg-muted">
            <img 
              src={preview.image} 
              alt={preview.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        ) : (
          <div className="w-28 h-28 shrink-0 bg-muted flex items-center justify-center">
            <LinkSimple className="w-8 h-8 text-muted-foreground" />
          </div>
        )}
        <div className="flex-1 p-3 min-w-0">
          <h4 className="font-semibold text-sm line-clamp-2 text-foreground">
            {preview.title}
          </h4>
          {preview.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
              {preview.description}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
            <LinkSimple className="w-3 h-3" />
            {preview.domain}
          </p>
        </div>
      </div>
    </a>
  );
}

interface PostCommentsProps {
  postId: string;
  unipileAccountId: string;
  commentsCount: number;
}

function PostComments({ postId, unipileAccountId, commentsCount }: PostCommentsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const { data: commentsData, isLoading, error } = useQuery({
    queryKey: ['post-comments', postId],
    queryFn: () => api.linkedin.getPostComments(DEMO_USER_ID, unipileAccountId, postId),
    enabled: isOpen && !!postId && !!unipileAccountId,
  });

  const comments = commentsData?.items || [];

  if (commentsCount === 0) {
    return null;
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-between mt-2 text-muted-foreground hover:text-foreground"
          data-testid={`button-toggle-comments-${postId}`}
        >
          <span className="flex items-center gap-2">
            <ChatCircle className="h-4 w-4" />
            View {commentsCount} comment{commentsCount !== 1 ? 's' : ''}
          </span>
          {isOpen ? <CaretUp className="h-4 w-4" /> : <CaretDown className="h-4 w-4" />}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-3 space-y-3 border-t pt-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <Spinner className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              Unable to load comments
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              No comments found
            </div>
          ) : (
            comments.map((comment: any, idx: number) => (
              <div 
                key={comment.id || idx} 
                className="flex gap-3 p-3 bg-muted/50 rounded-lg"
                data-testid={`comment-${postId}-${idx}`}
              >
                {comment.author?.profile_picture_url || comment.author_profile_picture ? (
                  <img 
                    src={comment.author?.profile_picture_url || comment.author_profile_picture}
                    alt={comment.author?.name || comment.author_name || 'Commenter'}
                    className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <UserCircle className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">
                      {comment.author?.name || comment.author_name || 'Unknown'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatTimeAgo(comment.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/80 mt-1 whitespace-pre-wrap">
                    {comment.text || comment.content || 'No content'}
                  </p>
                  {(comment.likes_count > 0) && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                      <ThumbsUp className="h-3 w-3" />
                      <span>{comment.likes_count}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

interface EnrichedComment {
  id: string;
  text?: string;
  created_at?: string;
  relationship?: 'connection' | 'follower' | 'none';
  author?: {
    name?: string;
    headline?: string;
    profile_picture_url?: string;
    public_identifier?: string;
    relationship?: 'connection' | 'follower' | 'none';
  };
}

interface PostEngagersProps {
  postId: string;
  unipileAccountId: string;
  commentsCount: number;
}

function PostEngagers({ postId, unipileAccountId, commentsCount }: PostEngagersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: commentsData, isLoading } = useQuery({
    queryKey: ['post-comments', postId],
    queryFn: () => api.linkedin.getPostComments(DEMO_USER_ID, unipileAccountId, postId),
    enabled: commentsCount > 0 && !!postId && !!unipileAccountId,
  });

  const comments: EnrichedComment[] = commentsData?.items || [];
  const totalCommenters = comments.length;
  const displayCommenters = comments.slice(0, 5);

  if (commentsCount === 0) {
    return null;
  }

  return (
    <div className="mt-4 pt-4 border-t">
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-red-600">Who engaged</span>
            {isLoading ? (
              <Spinner className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : totalCommenters > 0 ? (
              <div className="flex items-center -space-x-2">
                {displayCommenters.map((comment, idx) => (
                  <Avatar key={idx} className="h-8 w-8 border-2 border-background">
                    <AvatarImage src={comment.author?.profile_picture_url} />
                    <AvatarFallback className="text-xs bg-primary/10">
                      {(comment.author?.name || 'U').slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {totalCommenters > 5 && (
                  <div className="h-8 w-8 rounded-full bg-muted border-2 border-background flex items-center justify-center text-xs font-medium">
                    +{totalCommenters - 5}
                  </div>
                )}
              </div>
            ) : null}
          </div>
          {totalCommenters > 0 && (
            <CollapsibleTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                {isExpanded ? <CaretUp className="h-3 w-3" /> : <CaretDown className="h-3 w-3" />}
                {isExpanded ? 'Hide details' : `View ${totalCommenters} commenter${totalCommenters > 1 ? 's' : ''}`}
              </Button>
            </CollapsibleTrigger>
          )}
        </div>
        <CollapsibleContent>
          <div className="mt-4 space-y-3">
            {comments.map((comment, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={comment.author?.profile_picture_url} />
                  <AvatarFallback className="bg-primary/10">
                    {(comment.author?.name || 'U').slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-red-600 text-sm">{comment.author?.name || 'Unknown'}</span>
                    {comment.author?.relationship === 'connection' && (
                      <Badge variant="outline" className="text-[10px] h-5 bg-red-100 text-red-700 border-red-200 font-bold">
                        1st Connection
                      </Badge>
                    )}
                    {comment.author?.relationship === 'follower' && (
                      <Badge variant="outline" className="text-[10px] h-5 bg-red-100 text-red-700 border-red-200 font-bold">
                        Follower
                      </Badge>
                    )}
                  </div>
                  {comment.author?.headline && (
                    <p className="text-xs text-red-600 truncate mt-0.5 font-bold">
                      {comment.author.headline}
                    </p>
                  )}
                  <p className="text-sm text-foreground/80 mt-2 line-clamp-2">
                    {comment.text || 'No content'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatTimeAgo(comment.created_at)}
                  </p>
                </div>
                {comment.author?.public_identifier && (
                  <a 
                    href={`https://linkedin.com/in/${comment.author.public_identifier}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <ArrowSquareOut className="h-4 w-4" />
                    </Button>
                  </a>
                )}
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

export default function MyPostsPage() {
  const [sortBy, setSortBy] = useState<'recent' | 'engagement'>('recent');

  const { data: linkedinAccounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectedAccount = linkedinAccounts.find(acc => acc.status === 'OK');

  const { data: postsData, isLoading: postsLoading, error: postsError } = useQuery({
    queryKey: ['my-linkedin-posts', connectedAccount?.unipileAccountId],
    queryFn: () => api.linkedin.getMyPosts(DEMO_USER_ID, connectedAccount!.unipileAccountId, 30),
    enabled: !!connectedAccount,
  });

  const { data: profile } = useQuery({
    queryKey: ['linkedin-profile', connectedAccount?.unipileAccountId],
    queryFn: () => api.linkedin.getProfile(DEMO_USER_ID, connectedAccount!.unipileAccountId),
    enabled: !!connectedAccount,
  });

  const posts = postsData?.items || [];
  
  const sortedPosts = [...posts].sort((a, b) => {
    if (sortBy === 'engagement') {
      return getEngagementRate(b) - getEngagementRate(a);
    }
    return new Date(b.parsed_datetime || 0).getTime() - new Date(a.parsed_datetime || 0).getTime();
  });

  const totalLikes = posts.reduce((sum, p) => sum + (p.reaction_counter || 0), 0);
  const totalComments = posts.reduce((sum, p) => sum + (p.comment_counter || 0), 0);
  const totalShares = posts.reduce((sum, p) => sum + (p.repost_counter || 0), 0);
  const avgEngagement = posts.length > 0 ? Math.round((totalLikes + totalComments + totalShares) / posts.length) : 0;

  return (
    <Layout>
      <div className="space-y-4 animate-in fade-in duration-500 max-w-5xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-heading font-bold text-primary" data-testid="text-page-title">
            My Posts
          </h1>
          <Link href="/analytics">
            <Button variant="outline" size="sm" className="gap-2">
              <ChartLineUp className="h-4 w-4" />
              Analytics
            </Button>
          </Link>
        </div>

        {!connectedAccount ? (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="py-12 text-center">
              <Warning weight="fill" className="h-12 w-12 text-amber-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Connect LinkedIn to See Your Posts</h3>
              <p className="text-muted-foreground mb-6">
                Link your LinkedIn account to view and track all your posts with engagement metrics.
              </p>
              <Link href="/settings">
                <Button className="gap-2">
                  <LinkedinLogo weight="fill" className="h-4 w-4" />
                  Connect LinkedIn
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : postsLoading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : postsError ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-8 text-center">
              <Warning weight="fill" className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to Load Posts</h3>
              <p className="text-muted-foreground">
                There was an issue fetching your LinkedIn posts. Please try again later.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex items-center justify-between flex-wrap gap-4 py-3 px-4 bg-muted/30 rounded-lg border">
              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-blue-600" />
                  <span className="font-semibold">{posts.length}</span>
                  <span className="text-muted-foreground">posts</span>
                </div>
                <div className="flex items-center gap-2">
                  <ThumbsUp className="h-4 w-4 text-green-600" />
                  <span className="font-semibold">{totalLikes.toLocaleString()}</span>
                  <span className="text-muted-foreground">likes</span>
                </div>
                <div className="flex items-center gap-2">
                  <ChatCircle className="h-4 w-4 text-purple-600" />
                  <span className="font-semibold">{totalComments.toLocaleString()}</span>
                  <span className="text-muted-foreground">comments</span>
                </div>
                <div className="flex items-center gap-2">
                  <ChartLineUp className="h-4 w-4 text-orange-600" />
                  <span className="font-semibold">{avgEngagement}</span>
                  <span className="text-muted-foreground">avg score</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={sortBy === 'recent' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSortBy('recent')}
                  data-testid="button-sort-recent"
                >
                  Recent
                </Button>
                <Button
                  variant={sortBy === 'engagement' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSortBy('engagement')}
                  data-testid="button-sort-engagement"
                >
                  Top Engagement
                </Button>
              </div>
            </div>

            {sortedPosts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <LinkedinLogo className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Posts Found</h3>
                  <p className="text-muted-foreground">
                    You haven't published any LinkedIn posts yet. Start creating content to build your authority!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {sortedPosts.map((post, idx) => (
                  <Card key={post.id || idx} className="hover:shadow-md transition-shadow" data-testid={`card-post-${idx}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3 mb-3">
                        {profile?.profile_picture_url ? (
                          <img 
                            src={profile.profile_picture_url} 
                            alt="Profile" 
                            className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#0A66C2] flex items-center justify-center flex-shrink-0">
                            <LinkedinLogo weight="fill" className="h-6 w-6 text-white" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">
                            {profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'You'}
                          </p>
                          <p className="text-xs text-muted-foreground">{post.date || formatTimeAgo(post.parsed_datetime)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "text-xs",
                              getEngagementRate(post) >= 100 ? "border-green-300 bg-green-50 text-green-700" :
                              getEngagementRate(post) >= 50 ? "border-blue-300 bg-blue-50 text-blue-700" :
                              "border-gray-200 bg-gray-50 text-gray-600"
                            )}
                          >
                            Score: {getEngagementRate(post)}
                          </Badge>
                          {post.share_url && (
                            <a href={post.share_url} target="_blank" rel="noopener noreferrer">
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <ArrowSquareOut className="h-4 w-4" />
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-sm text-foreground/90 line-clamp-4 whitespace-pre-wrap mb-4">
                        {post.text || 'No content'}
                      </p>
                      
                      {post.attachments && post.attachments.length > 0 && (
                        <div className="mb-4 rounded-lg overflow-hidden border">
                          {post.attachments[0].type === 'video' ? (
                            <div className="bg-muted aspect-video flex items-center justify-center">
                              <span className="text-muted-foreground text-sm">Video content</span>
                            </div>
                          ) : (
                            <img 
                              src={post.attachments[0].url} 
                              alt="Post media"
                              className="w-full max-h-96 object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          )}
                        </div>
                      )}
                      
                      {post.text && extractUrls(post.text).slice(0, 1).map((url) => (
                        <LinkPreview key={url} url={url} />
                      ))}
                      
                      <div className="flex items-center gap-4 pt-4 mt-4 border-t">
                        <button className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground">
                          <ThumbsUp className="h-5 w-5" />
                          <span className="font-medium">{(post.reaction_counter || 0).toLocaleString()}</span>
                          <span className="text-sm hidden sm:inline">Likes</span>
                        </button>
                        <button className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground">
                          <ChatCircle className="h-5 w-5" />
                          <span className="font-medium">{post.comment_counter || 0}</span>
                          <span className="text-sm hidden sm:inline">Comments</span>
                        </button>
                        <button className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground">
                          <ShareNetwork className="h-5 w-5" />
                          <span className="font-medium">{post.repost_counter || 0}</span>
                          <span className="text-sm hidden sm:inline">Reposts</span>
                        </button>
                      </div>
                      
                      {connectedAccount && post.id && (
                        <PostEngagers 
                          postId={post.id} 
                          unipileAccountId={connectedAccount.unipileAccountId}
                          commentsCount={post.comment_counter || 0}
                        />
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
