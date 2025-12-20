import { cn } from "@/lib/utils";
import DiscoveryCard, { DiscoveryItem } from "./DiscoveryCard";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";

interface TopicSectionProps {
  name: string;
  keywords?: string[];
  items: DiscoveryItem[];
  onComment?: (item: DiscoveryItem) => void;
  onOpen?: (item: DiscoveryItem) => void;
  className?: string;
  showKeywords?: boolean;
  maxItems?: number;
}

export default function TopicSection({ 
  name, 
  keywords = [],
  items, 
  onComment,
  onOpen,
  className,
  showKeywords = false,
  maxItems
}: TopicSectionProps) {
  const displayItems = maxItems ? items.slice(0, maxItems) : items;
  const hasMore = maxItems && items.length > maxItems;

  if (items.length === 0) {
    return null;
  }

  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            {name}
          </h2>
          {showKeywords && keywords.length > 0 && (
            <div className="flex items-center gap-1">
              {keywords.slice(0, 3).map((kw, i) => (
                <Badge key={i} variant="outline" className="text-xs font-normal">
                  {kw}
                </Badge>
              ))}
              {keywords.length > 3 && (
                <span className="text-xs text-muted-foreground">+{keywords.length - 3}</span>
              )}
            </div>
          )}
        </div>
        {hasMore && (
          <button 
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            data-testid={`show-more-${name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            Show all {items.length}
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>
      
      <div className="space-y-0">
        {displayItems.map((item) => (
          <DiscoveryCard 
            key={item.id} 
            item={item}
            onComment={onComment}
            onOpen={onOpen}
          />
        ))}
      </div>
    </section>
  );
}
