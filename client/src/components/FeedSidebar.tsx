import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronDown, 
  ChevronRight, 
  Globe, 
  Newspaper, 
  MessageSquare, 
  MessageCircle, 
  Bookmark, 
  Clock, 
  Search,
  Rss,
  Plus,
  Settings,
  TrendingUp,
  Target,
  Brain,
  FileText
} from "lucide-react";

interface FeedSource {
  id: string;
  name: string;
  icon?: React.ReactNode;
  count?: number;
  color?: string;
}

interface FeedCategory {
  id: string;
  name: string;
  sources: FeedSource[];
  isExpanded?: boolean;
}

interface FeedSidebarProps {
  activeView: string;
  onViewChange: (view: string) => void;
  topics?: Array<{ id: number; name: string; keywords: string[] }>;
  savedCount?: number;
  recentCount?: number;
  className?: string;
}

export default function FeedSidebar({ 
  activeView, 
  onViewChange, 
  topics = [],
  savedCount = 0,
  recentCount = 0,
  className 
}: FeedSidebarProps) {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    feeds: true,
    topics: true,
  });

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  const feedSources: FeedCategory[] = [
    {
      id: "feeds",
      name: "Feeds",
      sources: [
        { id: "all", name: "All", icon: <Globe className="w-4 h-4" />, count: 0 },
        { id: "web", name: "Web Search", icon: <Globe className="w-4 h-4 text-blue-500" /> },
        { id: "newsletter", name: "Newsletters", icon: <Newspaper className="w-4 h-4 text-purple-500" /> },
        { id: "rss", name: "RSS Feeds", icon: <Rss className="w-4 h-4 text-orange-500" /> },
        { id: "linkedin", name: "LinkedIn", icon: <Target className="w-4 h-4 text-blue-600" /> },
        { id: "quora", name: "Quora", icon: <MessageSquare className="w-4 h-4 text-red-500" /> },
        { id: "reddit", name: "Reddit", icon: <MessageCircle className="w-4 h-4 text-orange-600" /> },
      ]
    }
  ];

  return (
    <div className={cn("flex flex-col h-full bg-sidebar border-r", className)}>
      <div className="p-4 border-b">
        <h2 className="font-heading font-semibold text-lg">Content Feed</h2>
        <p className="text-xs text-muted-foreground">Discover trending content</p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          <Button
            variant={activeView === "today" ? "secondary" : "ghost"}
            className="w-full justify-start gap-2 mb-1"
            onClick={() => onViewChange("today")}
            data-testid="sidebar-today"
          >
            <TrendingUp className="w-4 h-4" />
            Today
          </Button>

          <Button
            variant={activeView === "search" ? "secondary" : "ghost"}
            className="w-full justify-start gap-2 mb-1"
            onClick={() => onViewChange("search")}
            data-testid="sidebar-search"
          >
            <Search className="w-4 h-4" />
            Search
          </Button>

          <Button
            variant={activeView === "research" ? "secondary" : "ghost"}
            className="w-full justify-start gap-2 mb-1"
            onClick={() => onViewChange("research")}
            data-testid="sidebar-research"
          >
            <Brain className="w-4 h-4 text-purple-500" />
            AI Research
          </Button>

          <Button
            variant={activeView === "headlines" ? "secondary" : "ghost"}
            className="w-full justify-start gap-2 mb-1"
            onClick={() => onViewChange("headlines")}
            data-testid="sidebar-headlines"
          >
            <FileText className="w-4 h-4 text-red-500" />
            Top Headlines
          </Button>

          <Button
            variant={activeView === "trends" ? "secondary" : "ghost"}
            className="w-full justify-start gap-2 mb-1"
            onClick={() => onViewChange("trends")}
            data-testid="sidebar-trends"
          >
            <TrendingUp className="w-4 h-4 text-green-500" />
            Search Trends
          </Button>

          <Button
            variant={activeView === "recent" ? "secondary" : "ghost"}
            className="w-full justify-start gap-2 mb-4"
            onClick={() => onViewChange("recent")}
            data-testid="sidebar-recent"
          >
            <Clock className="w-4 h-4" />
            Recently Read
          </Button>

          {feedSources.map(category => (
            <div key={category.id} className="mb-4">
              <button
                onClick={() => toggleCategory(category.id)}
                className="flex items-center gap-1 w-full px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                data-testid={`sidebar-category-${category.id}`}
              >
                {expandedCategories[category.id] ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
                {category.name}
              </button>

              {expandedCategories[category.id] && (
                <div className="mt-1 space-y-0.5">
                  {category.sources.map(source => (
                    <Button
                      key={source.id}
                      variant={activeView === source.id ? "secondary" : "ghost"}
                      size="sm"
                      className="w-full justify-start gap-2 h-8 text-sm"
                      onClick={() => onViewChange(source.id)}
                      data-testid={`sidebar-source-${source.id}`}
                    >
                      {source.icon}
                      <span className="truncate">{source.name}</span>
                      {source.count !== undefined && source.count > 0 && (
                        <span className="ml-auto text-xs text-muted-foreground">{source.count}</span>
                      )}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {topics.length > 0 && (
            <div className="mb-4">
              <button
                onClick={() => toggleCategory("topics")}
                className="flex items-center gap-1 w-full px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                data-testid="sidebar-category-topics"
              >
                {expandedCategories["topics"] ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
                Your Topics
              </button>

              {expandedCategories["topics"] && (
                <div className="mt-1 space-y-0.5">
                  {topics.map(topic => (
                    <Button
                      key={topic.id}
                      variant={activeView === `topic-${topic.id}` ? "secondary" : "ghost"}
                      size="sm"
                      className="w-full justify-start gap-2 h-8 text-sm"
                      onClick={() => onViewChange(`topic-${topic.id}`)}
                      data-testid={`sidebar-topic-${topic.id}`}
                    >
                      <Target className="w-4 h-4 text-primary" />
                      <span className="truncate">{topic.name}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{topic.keywords.length}</span>
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-2 border-t">
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2" asChild>
          <a href="/training">
            <Plus className="w-4 h-4" />
            Add Topics
          </a>
        </Button>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2" asChild>
          <a href="/settings">
            <Settings className="w-4 h-4" />
            Settings
          </a>
        </Button>
      </div>
    </div>
  );
}
