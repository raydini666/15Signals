import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { discoveryApi, DiscoveredPost, QuoraPost, RedditPost, api, ContentKit, intelligenceApi, TrendingContent, researchApi, ResearchBriefing, Headline, HeadlinesResponse, TrendsResponse, TrendData, RelatedQueries } from "@/lib/api";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Filter, MessageSquare, ThumbsUp, ExternalLink, MessageCircle, RefreshCw, Sparkles, AlertCircle, Target, Eye, X, Wand2, Copy, Check, Lightbulb, Hash, Clock, FileText, Globe, TrendingUp, Newspaper, Bookmark, BookmarkCheck, Zap, Menu, PanelLeftClose, PanelLeft, Brain, ExternalLinkIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import FeedSidebar from "@/components/FeedSidebar";
import FeedArticleCard from "@/components/FeedArticleCard";
import DraftComposerModal from "@/components/DraftComposerModal";
import { CommentDialog } from "@/components/CommentDialog";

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
              <div className="flex items-center gap-3 text-sm text-muted-foreground pb-2 border-b">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {contentKit.estimatedReadTime} min read
                </span>
                <Badge variant="secondary" className="text-xs font-normal">{contentKit.suggestedFormat}</Badge>
                <Badge variant="secondary" className="text-xs font-normal capitalize">{contentKit.difficulty}</Badge>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Headlines / Hooks</h4>
                <div className="space-y-2">
                  {contentKit.headlines.map((headline, i) => (
                    <div key={i} className="group flex items-start gap-2 p-3 bg-muted/30 rounded-lg border border-border/50 hover:border-border transition-colors">
                      <span className="flex-1 text-sm">{headline}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => copyToClipboard(headline, i)}
                        data-testid={`button-copy-headline-${i}`}
                      >
                        {copiedIndex === i ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Key Talking Points</h4>
                <ul className="space-y-2.5">
                  {contentKit.talkingPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 mt-2 flex-shrink-0"></span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Contrarian Take</h4>
                <div className="group flex items-start gap-2 p-4 bg-muted/30 rounded-lg border border-border/50 hover:border-border transition-colors">
                  <span className="flex-1 text-sm italic text-foreground/80">{contentKit.contrarianTake}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => copyToClipboard(contentKit.contrarianTake, 100)}
                    data-testid="button-copy-contrarian"
                  >
                    {copiedIndex === 100 ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Call to Action</h4>
                <div className="group flex items-start gap-2 p-3 bg-muted/30 rounded-lg border border-border/50 hover:border-border transition-colors">
                  <span className="flex-1 text-sm">{contentKit.callToAction}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => copyToClipboard(contentKit.callToAction, 101)}
                    data-testid="button-copy-cta"
                  >
                    {copiedIndex === 101 ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Hashtags</h4>
                <div className="flex flex-wrap gap-1.5">
                  {contentKit.hashtags.map((tag, i) => (
                    <Badge 
                      key={i} 
                      variant="outline" 
                      className="cursor-pointer text-xs font-normal hover:bg-muted transition-colors"
                      onClick={() => copyToClipboard(tag.startsWith('#') ? tag : `#${tag}`, 200 + i)}
                    >
                      {tag.startsWith('#') ? tag : `#${tag}`}
                      {copiedIndex === 200 + i && <Check className="h-3 w-3 ml-1 text-green-600" />}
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

interface PostCardProps {
  post: DiscoveredPost;
  onGenerateKit?: (post: DiscoveredPost) => void;
  onComment?: (post: DiscoveredPost) => void;
}

function PostCard({ post, onGenerateKit, onComment }: PostCardProps) {
  const authorName = post.author?.name || 'Unknown';
  const headline = post.author?.headline || '';
  const text = post.text || '';
  const truncatedText = text.length > 300 ? text.substring(0, 300) + '...' : text;
  
  return (
    <Card 
      className="group flex flex-col h-full card-hover"
      data-testid={`card-post-${post.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="secondary" className="text-xs font-medium">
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
              <Badge key={i} variant="outline" className="text-xs font-normal">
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
          <span className="flex items-center gap-1 text-muted-foreground">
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
            className="h-8 px-3 text-muted-foreground hover:text-foreground"
            onClick={() => onComment?.(post)}
            data-testid={`button-draft-reply-${post.id}`}
          >
            Reply
            <MessageCircle className="ml-1.5 h-3 w-3" />
          </Button>
          {onGenerateKit && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-8 px-3 gap-1.5"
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
      className="group flex flex-col h-full card-hover"
      data-testid={`card-quora-${post.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="secondary" className="text-xs font-medium">
            Quora
          </Badge>
          <span className="text-xs text-muted-foreground">{formatTimeAgo(post.date)}</span>
        </div>
        {post.matchedTopics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {post.matchedTopics.map((topic, i) => (
              <Badge key={i} variant="outline" className="text-xs font-normal">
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
          <span className="flex items-center gap-1 text-muted-foreground">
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
            className="h-8 px-3 text-muted-foreground hover:text-foreground"
            data-testid={`button-answer-quora-${post.id}`}
          >
            Answer
            <MessageCircle className="ml-1.5 h-3 w-3" />
          </Button>
          {onGenerateKit && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-8 px-3 gap-1.5"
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
  const title = post.text || '';
  const body = post.body || '';
  const truncatedTitle = title.length > 150 ? title.substring(0, 150) + '...' : title;
  const truncatedBody = body.length > 200 ? body.substring(0, 200) + '...' : body;
  
  return (
    <Card 
      className="group flex flex-col h-full card-hover"
      data-testid={`card-reddit-${post.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="secondary" className="text-xs font-medium">
            r/{post.subreddit || 'reddit'}
          </Badge>
          <span className="text-xs text-muted-foreground">{formatTimeAgo(post.date)}</span>
        </div>
        {post.matchedTopics && post.matchedTopics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {post.matchedTopics.map((topic, i) => (
              <Badge key={i} variant="outline" className="text-xs font-normal">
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
            {post.reaction_counter || 0}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> 
            {post.comment_counter || 0}
          </span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <Sparkles className="w-3 h-3" />
            {post.relevanceScore || 0}
          </span>
        </div>
        
        <div className="flex gap-2">
          {post.share_url && (
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 px-2"
              asChild
              data-testid={`button-view-reddit-${post.id}`}
            >
              <a href={post.share_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          )}
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-8 px-3 text-muted-foreground hover:text-foreground"
            data-testid={`button-comment-reddit-${post.id}`}
          >
            Comment
            <MessageCircle className="ml-1.5 h-3 w-3" />
          </Button>
          {onGenerateKit && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-8 px-3 gap-1.5"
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

function TrendingContentCard({ item, onSave }: { item: TrendingContent; onSave?: (id: number) => void }) {
  const getSourceIcon = () => {
    switch (item.source) {
      case 'web_search': return <Globe className="w-3.5 h-3.5" />;
      case 'newsletter': return <Newspaper className="w-3.5 h-3.5" />;
      case 'rss': return <FileText className="w-3.5 h-3.5" />;
      default: return <Globe className="w-3.5 h-3.5" />;
    }
  };

  const getSourceLabel = () => {
    switch (item.source) {
      case 'web_search': return 'Web';
      case 'newsletter': return 'Newsletter';
      case 'rss': return 'RSS Feed';
      default: return item.source;
    }
  };

  const getVelocityBadge = () => {
    if (!item.velocity) return null;
    switch (item.velocity) {
      case 'rising':
        return <Badge variant="default" className="text-xs gap-1"><TrendingUp className="w-3 h-3" /> Rising</Badge>;
      case 'stable':
        return <Badge variant="secondary" className="text-xs">Stable</Badge>;
      default:
        return null;
    }
  };

  const truncatedContent = item.content.length > 200 
    ? item.content.substring(0, 200) + '...' 
    : item.content;

  return (
    <Card 
      className="group flex flex-col h-full card-hover"
      data-testid={`card-trending-${item.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-medium gap-1">
              {getSourceIcon()}
              {getSourceLabel()}
            </Badge>
            {getVelocityBadge()}
          </div>
          {item.publishedAt && (
            <span className="text-xs text-muted-foreground">{formatTimeAgo(item.publishedAt)}</span>
          )}
        </div>
        {item.title && (
          <h4 className="text-sm font-semibold line-clamp-2">{item.title}</h4>
        )}
        {item.authorName && (
          <p className="text-xs text-muted-foreground">by {item.authorName}</p>
        )}
      </CardHeader>
      
      <CardContent className="pb-4 flex-1">
        <p className="text-sm text-muted-foreground leading-relaxed">
          {truncatedContent}
        </p>
        {item.topics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {item.topics.slice(0, 3).map((topic, i) => (
              <Badge key={i} variant="outline" className="text-xs font-normal">
                {topic}
              </Badge>
            ))}
          </div>
        )}
        {item.clusterId && (
          <div className="mt-2">
            <Badge variant="secondary" className="text-xs gap-1">
              <Zap className="w-3 h-3" />
              {item.clusterId}
            </Badge>
          </div>
        )}
      </CardContent>

      <CardFooter className="bg-muted/30 py-3 flex justify-between items-center border-t mt-auto">
        <div className="flex gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            {item.relevanceScore}%
          </span>
        </div>
        
        <div className="flex gap-2">
          {item.id && onSave && (
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 px-2"
              onClick={() => onSave(item.id!)}
              data-testid={`button-save-trending-${item.id}`}
            >
              {item.isSaved ? <BookmarkCheck className="h-3.5 w-3.5 text-primary" /> : <Bookmark className="h-3.5 w-3.5" />}
            </Button>
          )}
          {item.sourceUrl && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-8 px-3"
              asChild
              data-testid={`button-view-trending-${item.id}`}
            >
              <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3 mr-1.5" />
                Read
              </a>
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

function ResearchBriefingCard({ briefing }: { briefing: ResearchBriefing }) {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <Card className="border-l-4 border-l-purple-500">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-500" />
            <Badge variant="secondary" className="text-xs">AI Research</Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            {formatTimeAgo(briefing.createdAt)}
          </span>
        </div>
        <h3 className="text-lg font-semibold mt-2">{briefing.title || briefing.topic}</h3>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground leading-relaxed">
          {briefing.summary}
        </p>
        
        {briefing.keyInsights && briefing.keyInsights.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-yellow-500" />
              Key Insights
            </h4>
            <ul className="space-y-1.5">
              {briefing.keyInsights.slice(0, expanded ? undefined : 3).map((insightItem, i) => {
                const insightText = typeof insightItem === 'string' ? insightItem : insightItem.insight;
                const importance = typeof insightItem === 'object' ? insightItem.importance : null;
                return (
                  <li key={i} className="text-sm text-muted-foreground flex gap-2">
                    <span className={importance === 'high' ? 'text-yellow-500' : 'text-primary'}>•</span>
                    {insightText}
                    {importance === 'high' && (
                      <Badge variant="outline" className="text-[10px] h-4 ml-1">High</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
            {briefing.keyInsights.length > 3 && !expanded && (
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => setExpanded(true)}>
                Show {briefing.keyInsights.length - 3} more insights
              </Button>
            )}
          </div>
        )}
        
        {briefing.contentIdeas && briefing.contentIdeas.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-primary" />
              Content Ideas
            </h4>
            <div className="flex flex-wrap gap-2">
              {briefing.contentIdeas.map((idea, i) => (
                <Badge key={i} variant="outline" className="text-xs font-normal">
                  {idea}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {briefing.sources && briefing.sources.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-500" />
              Sources ({briefing.sources.length})
            </h4>
            <div className="space-y-2">
              {briefing.sources.slice(0, expanded ? undefined : 3).map((source, i) => (
                <a
                  key={i}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 rounded-md bg-muted/30 hover:bg-muted/50 transition-colors group"
                >
                  <div className="flex items-start gap-2">
                    <ExternalLinkIcon className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground group-hover:text-primary line-clamp-1">
                        {source.title || 'Source'}
                      </p>
                      {source.snippet && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                          {source.snippet}
                        </p>
                      )}
                    </div>
                  </div>
                </a>
              ))}
              {briefing.sources.length > 3 && !expanded && (
                <Button variant="ghost" size="sm" onClick={() => setExpanded(true)}>
                  Show {briefing.sources.length - 3} more sources
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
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
    <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
  
  // Feedly-style sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeFeedView, setActiveFeedView] = useState("all");
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  
  // Comment dialog state
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [commentPost, setCommentPost] = useState<any>(null);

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
    
    if (platform === 'reddit') {
      const redditPost = post as RedditPost;
      postText = `${redditPost.text || ''}\n\n${redditPost.body || ''}`;
      authorName = redditPost.author?.name || '';
    } else if (platform === 'quora') {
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

  // Intelligence / Trending content - web search, newsletters, RSS
  const [refreshTrending, setRefreshTrending] = useState(false);
  const { 
    data: trendingData, 
    isLoading: loadingTrending,
    refetch: refetchTrending,
    isRefetching: isRefetchingTrending,
  } = useQuery({
    queryKey: ['intelligence-trending', DEMO_USER_ID, refreshTrending, submittedTopic],
    queryFn: () => intelligenceApi.getTrending(DEMO_USER_ID, {
      refresh: refreshTrending,
      topics: submittedTopic ? [submittedTopic] : undefined,
    }),
    enabled: activeTab === 'intelligence',
    staleTime: 15 * 60 * 1000,
  });

  const saveTrendingMutation = useMutation({
    mutationFn: (contentId: number) => intelligenceApi.toggleSave(contentId),
    onSuccess: () => refetchTrending(),
  });

  // Research briefings from AI agent
  const {
    data: researchBriefings = [],
    isLoading: loadingBriefings,
    refetch: refetchBriefings,
    isRefetching: isRefetchingBriefings,
  } = useQuery({
    queryKey: ['research-briefings', DEMO_USER_ID],
    queryFn: () => researchApi.getBriefings(DEMO_USER_ID),
    enabled: activeFeedView === 'research',
    staleTime: 5 * 60 * 1000,
  });

  // Top headlines from topics
  const {
    data: headlinesData,
    isLoading: loadingHeadlines,
    refetch: refetchHeadlines,
    isRefetching: isRefetchingHeadlines,
  } = useQuery({
    queryKey: ['headlines', DEMO_USER_ID],
    queryFn: () => researchApi.getHeadlines(DEMO_USER_ID),
    enabled: activeFeedView === 'headlines',
    staleTime: 10 * 60 * 1000,
  });

  const headlines = headlinesData?.headlines || [];
  const headlineTopics = headlinesData?.topics || [];

  // Google Trends data
  const {
    data: trendsData,
    isLoading: loadingTrends,
    refetch: refetchTrends,
    isRefetching: isRefetchingTrends,
  } = useQuery({
    queryKey: ['trends', DEMO_USER_ID],
    queryFn: () => researchApi.getTrends(DEMO_USER_ID),
    enabled: activeFeedView === 'trends',
    staleTime: 30 * 60 * 1000, // Cache for 30 mins
  });

  const searchTrends = trendsData?.trends || [];
  const relatedQueries = trendsData?.relatedQueries || [];
  const trendTopics = trendsData?.topics || [];

  const trendingItems = trendingData?.items || [];
  const isTrendingCached = trendingData?.cached || false;

  // Filter trending items based on sidebar selection
  const filteredTrendingItems = trendingItems.filter(item => {
    if (activeFeedView === 'all' || activeFeedView === 'today') return true;
    if (activeFeedView === 'saved') return item.isSaved;
    if (activeFeedView === 'recent') return item.isRead;
    if (activeFeedView === 'web') return item.source === 'web_search';
    if (activeFeedView === 'newsletter') return item.source === 'newsletter';
    if (activeFeedView === 'rss') return item.source === 'rss';
    if (activeFeedView === 'linkedin') return item.source === 'linkedin';
    if (activeFeedView === 'quora') return item.source === 'quora';
    if (activeFeedView === 'reddit') return item.source === 'reddit';
    if (activeFeedView.startsWith('topic-')) {
      const topicId = Number(activeFeedView.replace('topic-', ''));
      const topic = topics.find(t => t.id === topicId);
      if (topic) {
        return item.topics?.some(t => 
          topic.keywords.some(k => t.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(t.toLowerCase()))
        );
      }
    }
    return true;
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
    } else if (activeTab === 'intelligence') {
      setRefreshTrending(true);
      refetchTrending().finally(() => setRefreshTrending(false));
    } else {
      refetchFeed();
    }
  };

  const handleOpenComment = (article: any) => {
    setCommentPost(article);
    setCommentDialogOpen(true);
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

        <div className="space-y-0">
            <div className="flex h-[calc(100vh-280px)] -mx-4 md:-mx-8">
              {/* Feedly-style Sidebar */}
              <div className={cn(
                "transition-all duration-200 flex-shrink-0",
                sidebarOpen ? "w-64" : "w-0 overflow-hidden"
              )}>
                <FeedSidebar 
                  activeView={activeFeedView}
                  onViewChange={setActiveFeedView}
                  topics={topics}
                  savedCount={trendingItems.filter(i => i.isSaved).length}
                  className="h-full"
                />
              </div>

              {/* Main Content Area */}
              <div className="flex-1 flex flex-col min-w-0">
                {/* Header Bar */}
                <div className="flex items-center justify-between px-4 py-3 border-b bg-background/95 backdrop-blur">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSidebarOpen(!sidebarOpen)}
                      className="h-8 w-8"
                      data-testid="button-toggle-sidebar"
                    >
                      {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
                    </Button>
                    <h2 className="font-semibold">
                      {activeFeedView === 'all' ? 'All Content' : 
                       activeFeedView === 'today' ? 'Today' :
                       activeFeedView === 'saved' ? 'Read Later' :
                       activeFeedView === 'recent' ? 'Recently Read' :
                       activeFeedView === 'research' ? 'AI Research' :
                       activeFeedView === 'headlines' ? 'Top Headlines' :
                       activeFeedView === 'trends' ? 'Search Trends' :
                       activeFeedView === 'web' ? 'Web Search' :
                       activeFeedView === 'newsletter' ? 'Newsletters' :
                       activeFeedView === 'rss' ? 'RSS Feeds' :
                       activeFeedView.startsWith('topic-') ? topics.find(t => t.id === Number(activeFeedView.replace('topic-', '')))?.name || 'Topic' :
                       activeFeedView}
                    </h2>
                    <Badge variant="secondary" className="text-xs">
                      {activeFeedView === 'research' ? researchBriefings.length : 
                       activeFeedView === 'headlines' ? headlines.length :
                       activeFeedView === 'trends' ? searchTrends.length + ' topics' :
                       filteredTrendingItems.length} items
                    </Badge>
                    {isTrendingCached && (
                      <Badge variant="outline" className="text-xs">cached</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { 
                        if (activeFeedView === 'research') {
                          refetchBriefings();
                        } else if (activeFeedView === 'headlines') {
                          refetchHeadlines();
                        } else if (activeFeedView === 'trends') {
                          refetchTrends();
                        } else {
                          setRefreshTrending(true); 
                          refetchTrending().finally(() => setRefreshTrending(false)); 
                        }
                      }}
                      disabled={isRefetchingTrending || isRefetchingBriefings || isRefetchingHeadlines || isRefetchingTrends}
                      data-testid="button-refresh-intelligence"
                    >
                      <RefreshCw className={cn("h-4 w-4 mr-2", (isRefetchingTrending || isRefetchingBriefings || isRefetchingHeadlines || isRefetchingTrends) && "animate-spin")} />
                      Refresh
                    </Button>
                  </div>
                </div>

                {/* Article List */}
                <ScrollArea className="flex-1">
                  <div className="p-4 space-y-2">
                    {activeFeedView === 'headlines' ? (
                      loadingHeadlines || isRefetchingHeadlines ? (
                        Array.from({ length: 10 }).map((_, i) => (
                          <div key={i} className="p-3 border rounded-lg">
                            <Skeleton className="h-5 w-full" />
                          </div>
                        ))
                      ) : headlines.length === 0 ? (
                        <Card className="border-dashed">
                          <CardContent className="py-12 text-center">
                            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-semibold mb-2">No Headlines Found</h3>
                            <p className="text-muted-foreground mb-4">
                              Configure your topics in Training to find relevant headlines.
                            </p>
                            <Button asChild>
                              <Link href="/training">
                                <Target className="w-4 h-4 mr-2" />
                                Configure Topics
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        <div className="space-y-1">
                          {headlineTopics.length > 0 && (
                            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                              <span className="text-sm text-muted-foreground">Topics:</span>
                              {headlineTopics.map((topic, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{topic}</Badge>
                              ))}
                            </div>
                          )}
                          {headlines.map((headline, idx) => (
                            <a
                              key={idx}
                              href={headline.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                              data-testid={`headline-${idx}`}
                            >
                              <span className="text-muted-foreground font-medium min-w-[24px]">{idx + 1}.</span>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-red-600 group-hover:underline line-clamp-2">
                                  {headline.title}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">{headline.source}</Badge>
                                  {headline.publishedAt && (
                                    <span className="text-xs text-muted-foreground">{formatTimeAgo(headline.publishedAt)}</span>
                                  )}
                                </div>
                              </div>
                              <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                            </a>
                          ))}
                        </div>
                      )
                    ) : activeFeedView === 'trends' ? (
                      loadingTrends || isRefetchingTrends ? (
                        <div className="space-y-4">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <Card key={i}>
                              <CardHeader>
                                <Skeleton className="h-6 w-32" />
                              </CardHeader>
                              <CardContent>
                                <Skeleton className="h-32 w-full" />
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : searchTrends.length === 0 ? (
                        <Card className="border-dashed">
                          <CardContent className="py-12 text-center">
                            <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-semibold mb-2">No Trends Data</h3>
                            <p className="text-muted-foreground mb-4">
                              Configure your topics in Training to see Google Search trends.
                            </p>
                            <Button asChild>
                              <Link href="/training">
                                <Target className="w-4 h-4 mr-2" />
                                Configure Topics
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        <div className="space-y-6">
                          {trendTopics.length > 0 && (
                            <div className="flex items-center gap-2 pb-3 border-b">
                              <span className="text-sm text-muted-foreground">Topics analyzed:</span>
                              {trendTopics.map((topic, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{topic}</Badge>
                              ))}
                            </div>
                          )}
                          
                          {searchTrends.map((trend, idx) => (
                            <Card key={idx}>
                              <CardHeader className="pb-2">
                                <div className="flex items-center gap-2">
                                  <TrendingUp className="w-5 h-5 text-green-500" />
                                  <h3 className="font-semibold text-red-600">{trend.topic}</h3>
                                  <Badge variant="outline" className="text-xs">Last 7 days</Badge>
                                </div>
                              </CardHeader>
                              <CardContent>
                                <div className="h-24 flex items-end gap-1">
                                  {trend.data.slice(-24).map((point, i) => {
                                    const maxValue = Math.max(...trend.data.map(d => d.value), 1);
                                    const height = (point.value / maxValue) * 100;
                                    return (
                                      <div
                                        key={i}
                                        className="flex-1 bg-green-500/20 hover:bg-green-500/40 transition-colors rounded-t"
                                        style={{ height: `${Math.max(height, 2)}%` }}
                                        title={`${point.time}: ${point.value}`}
                                      />
                                    );
                                  })}
                                </div>
                                <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                                  <span>{trend.data[0]?.time || ''}</span>
                                  <span>{trend.data[trend.data.length - 1]?.time || ''}</span>
                                </div>
                              </CardContent>
                            </Card>
                          ))}

                          {relatedQueries.length > 0 && (
                            <Card>
                              <CardHeader className="pb-2">
                                <h3 className="font-semibold">Related Queries</h3>
                                <p className="text-sm text-muted-foreground">What people are also searching for</p>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-4">
                                  {relatedQueries.map((rq, idx) => (
                                    <div key={idx}>
                                      <h4 className="text-sm font-medium text-red-600 mb-2">{rq.topic}</h4>
                                      <div className="flex flex-wrap gap-2">
                                        {rq.queries.map((query, i) => (
                                          <Badge key={i} variant="outline" className="text-xs">
                                            {query}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      )
                    ) : activeFeedView === 'research' ? (
                      loadingBriefings || isRefetchingBriefings ? (
                        Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="p-4 border rounded-lg space-y-3">
                            <div className="flex gap-2">
                              <Skeleton className="w-6 h-6 rounded" />
                              <Skeleton className="h-6 w-24" />
                            </div>
                            <Skeleton className="h-6 w-3/4" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-2/3" />
                          </div>
                        ))
                      ) : researchBriefings.length === 0 ? (
                        <Card className="border-dashed">
                          <CardContent className="py-12 text-center">
                            <Brain className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-semibold mb-2">No Research Yet</h3>
                            <p className="text-muted-foreground mb-4">
                              Run your first research from the Settings page to discover insights about your topics.
                            </p>
                            <Button asChild>
                              <Link href="/settings">
                                <Brain className="w-4 h-4 mr-2" />
                                Go to Settings
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        researchBriefings.map((briefing) => (
                          <ResearchBriefingCard key={briefing.id} briefing={briefing} />
                        ))
                      )
                    ) : loadingTrending || isRefetchingTrending ? (
                      Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex gap-4 p-4 border rounded-lg">
                          <Skeleton className="w-24 h-24 rounded-md flex-shrink-0" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-5 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-4 w-full" />
                          </div>
                        </div>
                      ))
                    ) : filteredTrendingItems.length === 0 ? (
                      <Card className="border-dashed">
                        <CardContent className="py-12 text-center">
                          <Globe className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                          <h3 className="text-lg font-semibold mb-2">No Content Found</h3>
                          <p className="text-muted-foreground mb-4">
                            {activeFeedView === 'saved' 
                              ? "You haven't saved any articles yet. Click the bookmark icon on any article to save it for later."
                              : "Configure your topics in Training to discover trending content."}
                          </p>
                          {activeFeedView !== 'saved' && (
                            <div className="flex gap-3 justify-center">
                              <Button variant="outline" asChild>
                                <Link href="/training">
                                  <Target className="w-4 h-4 mr-2" />
                                  Configure Topics
                                </Link>
                              </Button>
                              <Button onClick={() => refetchTrending()}>
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Search Now
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ) : (
                      filteredTrendingItems.map((item, idx) => (
                        <FeedArticleCard
                          key={item.id || idx}
                          article={{
                            id: item.id || idx,
                            title: item.title || null,
                            content: item.content,
                            sourceUrl: item.sourceUrl || null,
                            source: item.source,
                            authorName: item.authorName || null,
                            publishedAt: item.publishedAt,
                            thumbnailUrl: item.thumbnailUrl,
                            relevanceScore: item.relevanceScore,
                            engagementScore: item.engagementScore,
                            likes: item.likes,
                            comments: item.comments,
                            velocity: item.velocity,
                            topics: item.topics,
                            isSaved: item.isSaved,
                            isRead: item.isRead,
                            social_id: (item as any).social_id,
                          }}
                          onSave={(id) => saveTrendingMutation.mutate(id)}
                          onDraft={(article) => {
                            setSelectedArticle(article);
                            setDraftModalOpen(true);
                          }}
                          onComment={(article) => handleOpenComment(article)}
                          onClick={(article) => {
                            if (article.sourceUrl) {
                              window.open(article.sourceUrl, '_blank');
                            }
                          }}
                        />
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>
        </div>
      </div>
      
      <ContentKitModal 
        isOpen={contentKitOpen}
        onClose={() => setContentKitOpen(false)}
        contentKit={currentContentKit}
        isLoading={contentKitMutation.isPending}
        postText={selectedPostText}
      />

      <DraftComposerModal
        isOpen={draftModalOpen}
        onClose={() => {
          setDraftModalOpen(false);
          setSelectedArticle(null);
        }}
        article={selectedArticle}
        userId={DEMO_USER_ID}
      />

      <CommentDialog
        isOpen={commentDialogOpen}
        onClose={() => {
          setCommentDialogOpen(false);
          setCommentPost(null);
        }}
        post={commentPost}
        unipileAccountId={connectedAccount?.unipileAccountId || ''}
        userId={DEMO_USER_ID}
      />
    </Layout>
  );
}
