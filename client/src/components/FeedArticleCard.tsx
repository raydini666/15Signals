import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Bookmark, 
  BookmarkCheck,
  ExternalLink, 
  MessageSquare,
  Clock,
  Sparkles,
  Globe,
  Newspaper,
  Rss,
  Target,
  TrendingUp,
  ThumbsUp
} from "lucide-react";

interface FeedArticle {
  id: number;
  title: string | null;
  content: string;
  sourceUrl: string | null;
  source: string;
  authorName: string | null;
  publishedAt: Date | string | null;
  thumbnailUrl?: string | null;
  relevanceScore: number;
  engagementScore?: number;
  likes?: number;
  comments?: number;
  velocity?: string;
  topics?: string[];
  isSaved?: boolean;
  isRead?: boolean;
}

interface FeedArticleCardProps {
  article: FeedArticle & { social_id?: string };
  onSave?: (id: number) => void;
  onDraft?: (article: FeedArticle) => void;
  onComment?: (article: FeedArticle & { social_id?: string }) => void;
  onClick?: (article: FeedArticle) => void;
}

function formatTimeAgo(dateString?: string | Date | null): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffDays > 0) return `${diffDays}d`;
  if (diffHours > 0) return `${diffHours}h`;
  if (diffMins > 0) return `${diffMins}m`;
  return 'now';
}

function getSourceIcon(source: string) {
  switch (source) {
    case 'web_search':
      return <Globe className="w-3.5 h-3.5 text-blue-500" />;
    case 'newsletter':
      return <Newspaper className="w-3.5 h-3.5 text-purple-500" />;
    case 'rss':
      return <Rss className="w-3.5 h-3.5 text-orange-500" />;
    case 'linkedin':
      return <Target className="w-3.5 h-3.5 text-blue-600" />;
    case 'quora':
      return <MessageSquare className="w-3.5 h-3.5 text-red-500" />;
    case 'reddit':
      return <MessageSquare className="w-3.5 h-3.5 text-orange-600" />;
    default:
      return <Globe className="w-3.5 h-3.5" />;
  }
}

function getSourceName(source: string) {
  switch (source) {
    case 'web_search': return 'Web';
    case 'newsletter': return 'Newsletter';
    case 'rss': return 'RSS';
    case 'linkedin': return 'LinkedIn';
    case 'quora': return 'Quora';
    case 'reddit': return 'Reddit';
    case 'custom_crawl': return 'Custom';
    default: return source;
  }
}

export default function FeedArticleCard({ 
  article, 
  onSave, 
  onDraft,
  onComment,
  onClick 
}: FeedArticleCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const truncatedContent = article.content.length > 200 
    ? article.content.slice(0, 200) + '...' 
    : article.content;

  const handleClick = () => {
    if (onClick) onClick(article);
  };

  return (
    <div
      className={cn(
        "group flex gap-4 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-all cursor-pointer",
        article.isRead && "opacity-70"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
      data-testid={`article-card-${article.id}`}
    >
      {article.thumbnailUrl && (
        <div className="flex-shrink-0 w-24 h-24 md:w-32 md:h-24 rounded-md overflow-hidden bg-muted">
          <img 
            src={article.thumbnailUrl} 
            alt="" 
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium text-sm md:text-base line-clamp-2 group-hover:text-primary transition-colors">
            {article.title || 'Untitled'}
          </h3>
          
          <div className={cn(
            "flex gap-1 flex-shrink-0 transition-opacity",
            isHovered ? "opacity-100" : "opacity-0"
          )}>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.stopPropagation();
                onSave?.(article.id);
              }}
              data-testid={`button-save-${article.id}`}
            >
              {article.isSaved ? (
                <BookmarkCheck className="h-4 w-4 text-primary" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.stopPropagation();
                onDraft?.(article);
              }}
              data-testid={`button-draft-${article.id}`}
            >
              <Sparkles className="h-4 w-4" />
            </Button>
            {article.source === 'linkedin' && article.social_id && onComment && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={(e) => {
                  e.stopPropagation();
                  onComment(article);
                }}
                data-testid={`button-comment-${article.id}`}
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
          {getSourceIcon(article.source)}
          <span>{article.authorName || getSourceName(article.source)}</span>
          {article.publishedAt && (
            <>
              <span>·</span>
              <span>{formatTimeAgo(article.publishedAt)}</span>
            </>
          )}
          {article.velocity === 'rising' && (
            <>
              <span>·</span>
              <span className="flex items-center gap-0.5 text-green-600">
                <TrendingUp className="w-3 h-3" />
                Rising
              </span>
            </>
          )}
        </div>

        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
          {truncatedContent}
        </p>

        <div className="flex items-center gap-3 mt-auto pt-2">
          {article.likes !== undefined && article.likes > 0 && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ThumbsUp className="w-3 h-3" />
              {article.likes}
            </span>
          )}
          {article.comments !== undefined && article.comments > 0 && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MessageSquare className="w-3 h-3" />
              {article.comments}
            </span>
          )}
          {article.relevanceScore > 0 && (
            <Badge variant="secondary" className="text-xs h-5">
              {article.relevanceScore}% match
            </Badge>
          )}
          {article.topics && article.topics.length > 0 && (
            <div className="flex gap-1 ml-auto">
              {article.topics.slice(0, 2).map((topic, i) => (
                <Badge key={i} variant="outline" className="text-xs h-5">
                  {topic}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {article.sourceUrl && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "flex-shrink-0 h-8 w-8 transition-opacity",
            isHovered ? "opacity-100" : "opacity-0"
          )}
          onClick={(e) => {
            e.stopPropagation();
            window.open(article.sourceUrl!, '_blank');
          }}
          data-testid={`button-external-${article.id}`}
        >
          <ExternalLink className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
