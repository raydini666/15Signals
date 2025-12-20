import { cn } from "@/lib/utils";
import { ExternalLink, MessageSquare, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface DiscoveryItem {
  id: string | number;
  title: string;
  content: string;
  author?: string;
  source?: string;
  sourceUrl?: string;
  thumbnailUrl?: string;
  publishedAt?: string | Date;
  likes?: number;
  comments?: number;
  channel: 'linkedin' | 'reddit' | 'quora' | 'websites' | 'newsletters';
  matchedTopics?: string[];
  social_id?: string;
}

interface DiscoveryCardProps {
  item: DiscoveryItem;
  onComment?: (item: DiscoveryItem) => void;
  onOpen?: (item: DiscoveryItem) => void;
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

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

export default function DiscoveryCard({ item, onComment, onOpen }: DiscoveryCardProps) {
  const preview = truncateText(item.content, 180);
  const timeAgo = formatTimeAgo(item.publishedAt);
  
  const handleClick = () => {
    if (onOpen) {
      onOpen(item);
    } else if (item.sourceUrl) {
      window.open(item.sourceUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <article
      className="group flex gap-4 py-5 border-b border-border/50 hover:bg-accent/30 transition-colors cursor-pointer px-2 -mx-2 rounded-lg"
      onClick={handleClick}
      data-testid={`discovery-card-${item.id}`}
    >
      {item.thumbnailUrl && (
        <div className="flex-shrink-0 w-28 h-20 rounded-md overflow-hidden bg-muted">
          <img 
            src={item.thumbnailUrl} 
            alt=""
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}
      
      <div className="flex-1 min-w-0 space-y-1.5">
        <h3 className="font-semibold text-foreground leading-tight line-clamp-2 group-hover:text-primary transition-colors">
          {item.title || truncateText(item.content, 80)}
        </h3>
        
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {item.author && <span className="font-medium">{item.author}</span>}
          {item.author && item.source && <span>/</span>}
          {item.source && <span>{item.source}</span>}
          {timeAgo && (
            <>
              <span>/</span>
              <span>{timeAgo}</span>
            </>
          )}
        </div>
        
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
          {preview}
        </p>

        {(item.likes !== undefined || item.comments !== undefined) && (
          <div className="flex items-center gap-4 pt-1">
            {item.likes !== undefined && item.likes > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <ThumbsUp className="w-3 h-3" />
                {item.likes.toLocaleString()}
              </span>
            )}
            {item.comments !== undefined && item.comments > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <MessageSquare className="w-3 h-3" />
                {item.comments.toLocaleString()}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-shrink-0 flex items-start gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {onComment && item.channel === 'linkedin' && item.social_id && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              onComment(item);
            }}
            data-testid={`comment-btn-${item.id}`}
          >
            <MessageSquare className="w-4 h-4" />
          </Button>
        )}
        {item.sourceUrl && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              window.open(item.sourceUrl, '_blank', 'noopener,noreferrer');
            }}
            data-testid={`open-btn-${item.id}`}
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
        )}
      </div>
    </article>
  );
}
